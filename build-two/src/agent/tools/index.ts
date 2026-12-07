import type { ToolSet } from "ai";
import { withSpan } from "../../telemetry/spans";
import type { NotesStore } from "../store/notes";
import type { OutboxStore } from "../store/outbox";
import type { RemindersStore } from "../store/reminders";
import type { TriageResult } from "../triage/pipeline";
import { noteTools } from "./notes";
import { type ReminderScheduler, reminderTools } from "./reminders";
import { runCodeTools } from "./run-code";
import { triageTools } from "./triage";

type Deps = {
	notes: NotesStore;
	reminders: RemindersStore;
	outbox: OutboxStore;
	schedule: ReminderScheduler;
	triage: (ticket: string) => Promise<TriageResult>;
	loader: WorkerLoader;
	notesCapability: () => Fetcher;
	onRecordsChanged: () => void;
};

// Explicit composition: adding a capability means adding one line here.
export function createTools(deps: Deps) {
	return traced({
		...noteTools(deps.notes, deps.onRecordsChanged),
		...reminderTools(deps.reminders, deps.schedule, deps.onRecordsChanged),
		...triageTools(deps.triage, deps.outbox, deps.onRecordsChanged),
		...runCodeTools(deps.loader, deps.notesCapability),
	});
}

// Every tool call shows up in traces as agent.tool.<name>, without tracing code in each tool.
function traced<T extends ToolSet>(tools: T): T {
	for (const [name, tool] of Object.entries(tools)) {
		const execute = tool.execute;
		if (!execute) continue;
		tool.execute = (input, options) =>
			withSpan(`agent.tool.${name}`, { "tool.call_id": options.toolCallId }, () =>
				execute(input, options),
			);
	}
	return tools;
}

// Tools Think adds itself: set_context exists once a writable memory block does.
export const SESSION_TOOLS = ["set_context"] as const;
