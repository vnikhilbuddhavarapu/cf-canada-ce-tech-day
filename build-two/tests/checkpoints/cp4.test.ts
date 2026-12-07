import { runInDurableObject } from "cloudflare:test";
import { describe, expect, it, vi } from "vitest";
import type { Extraction } from "../../src/agent/models/clairic";
import { CLAIRIC_MODEL } from "../../src/agent/models/clairic";
import { CLEF_MODEL, type Classification } from "../../src/agent/models/clef";
import { gatewayFor } from "../../src/agent/models/gateway";
import { runTriage } from "../../src/agent/triage/pipeline";
import { decideRoute, POLICY } from "../../src/agent/triage/policy";
import { fakeAi } from "../fakes/ai";
import { runTool, startedAgent } from "../helpers";

const confident: Classification = {
	category: "billing",
	categoryConfidence: 0.92,
	urgentProbability: 0.2,
	escalateProbability: 0.05,
};
const clearFields: Extraction = {
	customerName: { value: "Dana", confidence: 0.95 },
	orderId: { value: "INV-1", confidence: 0.9 },
	product: { value: null, confidence: 0.99 },
};

describe("cp4: the routing policy", () => {
	it("auto-replies when every confidence clears the bar", () => {
		expect(decideRoute(confident, clearFields).action).toBe("auto-reply");
	});

	it("asks a human when the category is uncertain, and says why", () => {
		const decision = decideRoute({ ...confident, categoryConfidence: 0.5 }, clearFields);
		expect(decision.action).toBe("needs-approval");
		expect(decision.reasons.join(" ")).toMatch(/category/);
	});

	it("asks a human when an extracted field is a shaky guess", () => {
		const shaky = { ...clearFields, orderId: { value: "INV-?", confidence: 0.3 } };
		expect(decideRoute(confident, shaky).action).toBe("needs-approval");
	});

	it("doesn't count a field the text simply doesn't mention", () => {
		const missing = { ...clearFields, orderId: { value: null, confidence: 0.1 } };
		expect(decideRoute(confident, missing).action).toBe("auto-reply");
	});

	it("escalates first, whatever the other confidences say", () => {
		const decision = decideRoute(
			{ ...confident, escalateProbability: POLICY.escalateAbove },
			clearFields,
		);
		expect(decision.action).toBe("escalate");
	});
});

const env = { AI_GATEWAY_ID: "test-gateway" } as Env;
const deps = (
	ai: ReturnType<typeof fakeAi>,
	draft = vi.fn(async () => "Hi Dana, thanks for reaching out."),
) => ({
	ai,
	draft,
	gateway: (step: "chat" | "classify" | "extract" | "draft") => gatewayFor(env, "t", step),
	instance: "t",
});

describe("cp4: the right model for each step", () => {
	it("sends classify to Clef and extract to Clairic, through the gateway, tagged by step", async () => {
		const ai = fakeAi();
		await runTriage(deps(ai), "Invoice INV-2291 charged twice. Dana");
		expect(ai.calls.map((c) => [c.model, c.gateway.id, c.gateway.metadata.step]).sort()).toEqual(
			[
				[CLAIRIC_MODEL, "test-gateway", "extract"],
				[CLEF_MODEL, "test-gateway", "classify"],
			].sort(),
		);
	});

	it("only calls the big model when there's a reply to write", async () => {
		const draft = vi.fn(async () => "draft");
		const escalated = await runTriage(
			deps(fakeAi({ escalate: 0.9 }), draft),
			"Lawyers are involved.",
		);
		expect(escalated.decision.action).toBe("escalate");
		expect(escalated.draft).toBeNull();
		expect(draft).not.toHaveBeenCalled();
	});

	it("auto-sends a confident reply and holds an uncertain one", async () => {
		const stub = await startedAgent("triage");
		const [sure, unsure, outbox] = await runInDurableObject(stub, async (agent) => {
			vi.spyOn(agent, "draftReply").mockResolvedValue("Hi Dana, we're on it.");
			vi.spyOn(agent, "modelRunner")
				.mockReturnValueOnce(fakeAi())
				.mockReturnValueOnce(fakeAi({ categoryConfidence: 0.4 }));
			const input = { text: "Charged twice for INV-2291", replyTo: "dana@example.com" };
			return [
				await runTool<{ sent: boolean }>(agent, "triage", input, "t1"),
				await runTool<{ sent: boolean; decision: { action: string } }>(
					agent,
					"triage",
					input,
					"t2",
				),
				agent.listOutbox(),
			];
		});
		expect(sure.sent).toBe(true);
		expect(unsure).toMatchObject({ sent: false, decision: { action: "needs-approval" } });
		expect(outbox).toEqual([
			expect.objectContaining({ source: "auto-triage", to: "dana@example.com" }),
		]);
	});
});
