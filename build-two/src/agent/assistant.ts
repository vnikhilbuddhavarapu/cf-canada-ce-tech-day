import {
	Think,
	type ThinkScheduledTasks,
	type TurnConfig,
	type TurnContext,
} from "@cloudflare/think";
import type { ThinkMessengers } from "@cloudflare/think/messengers";
import { callable } from "agents";
import type { AgentEmail } from "agents/email";
import { generateText, type UIMessage } from "ai";
import { firstDelivery } from "../inbound/dedupe";
import { channelSecrets } from "../inbound/secrets";
import type { InboundMessage } from "../inbound/types";
import {
	type AppState,
	type Channel,
	LIMITS,
	type MemoryView,
	ModelIdSchema,
	type OutboxMessage,
	RECORDS_CHANGED,
} from "../shared/contracts";
import { sendMessageAction } from "./actions/send-message";
import { allowedMcpTools, connectMcp, type McpStatus } from "./extensions/mcp";
import { chatModel } from "./models/chat";
import { gatewayFor } from "./models/gateway";
import type { ModelRunner } from "./models/runner";
import { contextBlocks, MEMORY_LABEL } from "./session";
import { assertValidStateChange, initialState, styleInstruction } from "./state";
import { InboxStore } from "./store/inbox";
import { NotesStore } from "./store/notes";
import { OutboxStore } from "./store/outbox";
import { RemindersStore } from "./store/reminders";
import { completeDueReminder, type ReminderDuePayload } from "./tasks/reminders";
import { createTools, SESSION_TOOLS } from "./tools";
import { runTriage } from "./triage/pipeline";

export type CapabilitiesView = {
	mcp: McpStatus;
	channels: Record<Exclude<Channel, "schedule">, boolean>;
};

// One instance = one Durable Object = one conversation, with its own SQLite database for
// history, state, memory, notes, reminders, outbox and inbox. This class only wires things
// together; each capability lives in its own module.
export class Assistant extends Think<Env, AppState> {
	initialState = initialState;
	maxSteps = LIMITS.maxSteps;

	readonly notes = new NotesStore(this.sql.bind(this));
	readonly reminders = new RemindersStore(this.sql.bind(this));
	readonly outbox = new OutboxStore(this.sql.bind(this));
	readonly inbox = new InboxStore(this.sql.bind(this));

	// Think assembles the turn's tools before beforeTurn runs, so it waits for MCP itself.
	// Bounded so an unreachable server can't stall chat.
	waitForMcpConnections = this.env.MCP_SERVER ? { timeout: 8_000 } : false;

	async onStart() {
		if (this.env.MCP_SERVER) await this.ensureMcp();
	}

	getModel() {
		return chatModel(this.env, this.state.model, this.name);
	}

	configureContext() {
		return contextBlocks();
	}

	getTools() {
		return createTools({
			notes: this.notes,
			reminders: this.reminders,
			outbox: this.outbox,
			schedule: async (delaySeconds, reminderId) =>
				(await this.schedule(delaySeconds, "onReminderDue", { reminderId })).id,
			triage: (ticket) => this.triage(ticket),
			loader: this.env.LOADER,
			notesCapability: () => this.ctx.exports.NotesReader({ props: { notes: this.notes.list() } }),
			onRecordsChanged: () => this.broadcastRecordsChanged(),
		});
	}

	getActions() {
		return { sendMessage: sendMessageAction(this.outbox, () => this.broadcastRecordsChanged()) };
	}

	/** The Workers AI binding as the triage models see it. Tests replace this with a fake. */
	modelRunner(): ModelRunner {
		return { run: (model, inputs, options) => this.env.AI.run(model, inputs, options) };
	}

	/** The general model writing one reply. Tests replace this too. */
	async draftReply(prompt: string): Promise<string> {
		const { text } = await generateText({
			model: chatModel(this.env, this.state.model, this.name, "draft"),
			prompt,
		});
		return text;
	}

	triage(ticket: string) {
		return runTriage(
			{
				ai: this.modelRunner(),
				gateway: (step) => gatewayFor(this.env, this.name, step),
				draft: (prompt) => this.draftReply(prompt),
				metrics: this.env.ROUTING,
				instance: this.name,
			},
			ticket,
		);
	}

	async beforeTurn(ctx: TurnContext): Promise<TurnConfig> {
		await this.ensureMcp();
		// Think always merges its workspace file tools; keep the surface to what we teach.
		const allowed = new Set<string>([
			...Object.keys(this.getTools()),
			...Object.keys(this.getActions()),
			...SESSION_TOOLS,
			...allowedMcpTools(this.env.MCP_SERVER),
		]);
		return {
			instructions: `${ctx.system}\n\n${styleInstruction(this.state.responseStyle)}`,
			activeTools: Object.keys(ctx.tools).filter((name) => allowed.has(name)),
		};
	}

	validateStateChange(next: AppState, source: unknown) {
		assertValidStateChange(next, source === "server" ? "server" : "client");
	}

	@callable()
	setResponseStyle(style: unknown) {
		// EXERCISE CP1: Validate the argument and save it. setModel below shows the pattern.
		throw new Error("CP1 is not implemented yet: setResponseStyle.");
	}

	@callable()
	setModel(model: unknown) {
		this.setState({ ...this.state, model: ModelIdSchema.parse(model) });
	}

	@callable()
	getMemory(): MemoryView {
		const block = this.context.getBlock(MEMORY_LABEL);
		return {
			content: block?.content ?? "",
			tokens: block?.tokens ?? 0,
			maxTokens: block?.maxTokens ?? null,
		};
	}

	@callable()
	async clearMemory() {
		if (!this.context.getBlock(MEMORY_LABEL)) {
			throw new Error("No writable memory block is configured for this agent.");
		}
		await this.context.setBlock(MEMORY_LABEL, "");
		this.broadcastRecordsChanged();
	}

	@callable()
	listNotes() {
		return this.notes.list();
	}

	@callable()
	listReminders() {
		return this.reminders.list();
	}

	@callable()
	listOutbox() {
		return this.outbox.list();
	}

	@callable()
	listInbox() {
		return this.inbox.list();
	}

	@callable()
	async cancelReminder(id: unknown) {
		const scheduleId = this.reminders.cancel(String(id));
		if (!scheduleId) return false;
		await this.cancelSchedule(scheduleId);
		this.broadcastRecordsChanged();
		return true;
	}

	@callable()
	async getCapabilities(): Promise<CapabilitiesView> {
		const secrets = channelSecrets(this.env);
		return {
			mcp: await this.ensureMcp(),
			channels: {
				webhook: Boolean(secrets.WEBHOOK_SECRET),
				slack: Boolean(secrets.SLACK_SIGNING_SECRET && secrets.SLACK_BOT_TOKEN),
				telegram: Boolean(secrets.TELEGRAM_BOT_TOKEN && secrets.TELEGRAM_WEBHOOK_SECRET_TOKEN),
				email: true,
			},
		};
	}

	// SDK schedule callback: a thin adapter over tasks/reminders.
	async onReminderDue(payload: ReminderDuePayload) {
		// Persist completion before notifying clients so reconnecting users can recover it.
		const reminder = completeDueReminder(this.reminders, payload);
		if (!reminder) return;
		this.broadcastRecordsChanged();
		await this.deliverNotice(`Reminder: ${reminder.message}`);
	}

	// Bonus, schedule: the trigger is time. Nobody has to have the app open.
	getScheduledTasks(): ThinkScheduledTasks {
		// EXERCISE BONUS-SCHEDULE: Declare a weekday 09:00 digest. See docs/checkpoints/bonus-triggers.md.
		return {};
	}

	// Schedules fire at least once, so the occurrence's idempotency key is the outbox
	// operation key: a repeated run of the same 09:00 can't post a second digest.
	writeDigest(idempotencyKey: string): OutboxMessage {
		const body = `Good morning. You have ${this.notes.list().length} notes and ${this.reminders.list().filter((r) => r.status === "pending").length} pending reminders.`;
		const { message } = this.outbox.save({ to: "you", body, source: "schedule" }, idempotencyKey);
		this.broadcastRecordsChanged();
		return message;
	}

	// Bonus, Telegram: Think's built-in messenger owns the webhook route, verifies Telegram's
	// secret token, and gives each Telegram chat its own sub-agent.
	getMessengers(): ThinkMessengers {
		// EXERCISE BONUS-TELEGRAM: Configure the Telegram messenger from secrets. See docs/checkpoints/bonus-triggers.md.
		return {};
	}

	// Bonus, email: routeAgentEmail (src/server.ts) picked this instance from the recipient
	// address and calls this.
	async onEmail(email: AgentEmail) {
		// EXERCISE BONUS-EMAIL: Parse, dedupe, answer, and reply on the same thread.
	}

	// Called by the inbound pipeline over RPC. Fast on purpose: it only records the message.
	async acceptInbound(message: InboundMessage) {
		const fresh = firstDelivery(this.inbox, message);
		if (fresh) this.broadcastRecordsChanged();
		return { duplicate: !fresh };
	}

	// The slow part, run after the channel has been acknowledged: one normal model turn.
	async respondToInbound(message: InboundMessage): Promise<string> {
		await this.saveMessages([
			{
				id: crypto.randomUUID(),
				role: "user",
				parts: [
					{
						type: "text",
						text: `[${message.channel} message from ${message.from}]\n${message.text}`,
					},
				],
			},
		]);
		return lastAssistantText(await this.getMessages());
	}

	async recordOutbound(to: string, body: string, source: "webhook" | "slack") {
		this.outbox.save({ to, body, source }, crypto.randomUUID());
		this.broadcastRecordsChanged();
	}

	// Per isolate: the SDK persists MCP connections, this only avoids reconnecting every turn.
	private mcpStatus?: Promise<McpStatus>;
	private ensureMcp() {
		this.mcpStatus ??= connectMcp(this, this.env.MCP_SERVER);
		return this.mcpStatus;
	}

	afterToolCall() {
		// set_context edits memory outside our tools; refresh inspectors after any tool.
		this.broadcastRecordsChanged();
	}

	private broadcastRecordsChanged() {
		this.broadcast(JSON.stringify({ type: RECORDS_CHANGED }));
	}
}

function lastAssistantText(messages: UIMessage[]): string {
	const last = [...messages].reverse().find((m) => m.role === "assistant");
	const text = last?.parts.flatMap((p) => (p.type === "text" ? [p.text] : [])).join("\n") ?? "";
	return text.trim() || "Thanks, we got your message.";
}
