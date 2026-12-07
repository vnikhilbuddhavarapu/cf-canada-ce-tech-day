import { runInDurableObject } from "cloudflare:test";
import { describe, expect, it, vi } from "vitest";
import type { Assistant } from "../../src/agent/assistant";
import { scriptedModel } from "../fakes/model";
import { restart, startedAgent } from "../helpers";

const userMessage = (text: string) => ({
	id: crypto.randomUUID(),
	role: "user" as const,
	parts: [{ type: "text" as const, text }],
});

// The model asks to send a message, then (after the human decides) says something.
const sendScript = () =>
	scriptedModel([
		{
			toolCall: {
				name: "sendMessage",
				input: { to: "dana@example.com", body: "Your refund is on its way." },
			},
		},
		{ text: "Done." },
	]);

async function askToSend(stub: DurableObjectStub<Assistant>) {
	await runInDurableObject(stub, async (agent) => {
		vi.spyOn(agent, "getModel").mockReturnValue(sendScript());
		await agent.saveMessages([userMessage("Tell Dana her refund is on its way.")]);
	});
}

describe("cp3: a human approves before anything is sent", () => {
	it("parks the send instead of running it, and shows the real arguments", async () => {
		const stub = await startedAgent("approve");
		await askToSend(stub);
		const [pending, outbox] = await runInDurableObject(stub, async (agent) => [
			await agent.pendingApprovals(),
			agent.listOutbox(),
		]);
		expect(outbox).toEqual([]);
		expect(pending).toHaveLength(1);
		expect(pending[0]?.descriptor).toMatchObject({
			action: "sendMessage",
			input: { to: "dana@example.com", body: "Your refund is on its way." },
		});
	});

	it("survives a restart, then sends exactly once when approved", async () => {
		const stub = await startedAgent("approve");
		await askToSend(stub);
		await restart(stub);

		const outbox = await runInDurableObject(stub, async (agent) => {
			vi.spyOn(agent, "getModel").mockReturnValue(scriptedModel([{ text: "Sent." }]));
			const [approval] = await agent.pendingApprovals();
			if (!approval) throw new Error("the approval did not survive the restart");
			await agent.approveExecution(approval.executionId);
			// A second click, another tab, a retry: none of them may send again.
			await agent.approveExecution(approval.executionId);
			return agent.listOutbox();
		});
		expect(outbox).toHaveLength(1);
		expect(outbox[0]).toMatchObject({ to: "dana@example.com", source: "approved" });
		expect(await runInDurableObject(stub, (agent) => agent.pendingApprovals())).toEqual([]);
	});

	it("never sends when rejected, and tells the model why", async () => {
		const stub = await startedAgent("approve");
		await askToSend(stub);
		const result = await runInDurableObject(stub, async (agent) => {
			vi.spyOn(agent, "getModel").mockReturnValue(scriptedModel([{ text: "Understood." }]));
			const [approval] = await agent.pendingApprovals();
			if (!approval) throw new Error("nothing pending");
			await agent.rejectExecution(approval.executionId, "Wrong customer");
			return { outbox: agent.listOutbox(), transcript: JSON.stringify(await agent.getMessages()) };
		});
		expect(result.outbox).toEqual([]);
		expect(result.transcript).toContain("Wrong customer");
	});
});
