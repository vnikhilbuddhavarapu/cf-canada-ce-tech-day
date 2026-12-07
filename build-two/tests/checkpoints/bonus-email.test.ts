import { runInDurableObject } from "cloudflare:test";
import { type AgentEmail, createAddressBasedEmailResolver } from "agents/email";
import { describe, expect, it, vi } from "vitest";
import { emailToInbound } from "../../src/inbound/email";
import worker from "../../src/server";
import { scriptedModel } from "../fakes/model";
import { startedAgent } from "../helpers";

const RAW = [
	"From: Dana Ruiz <dana@example.com>",
	"To: support@ce-day.example",
	"Subject: Refund",
	"Message-ID: <refund-1@mail.example>",
	"Content-Type: text/plain; charset=utf-8",
	"",
	"I was charged twice for INV-2291.",
].join("\r\n");

describe("bonus-email: the agent answers mail", () => {
	it("records the email once and replies once, even if the mail server retries", async () => {
		const stub = await startedAgent("support");
		const result = await runInDurableObject(stub, async (agent) => {
			vi.spyOn(agent, "getModel").mockReturnValue(scriptedModel([{ text: "We're on it." }]));
			const reply = vi.spyOn(agent, "replyToEmail").mockResolvedValue(undefined);
			const email = {
				from: "dana@example.com",
				to: "support@ce-day.example",
				getRaw: async () => new TextEncoder().encode(RAW),
			} as unknown as AgentEmail;
			await agent.onEmail(email);
			await agent.onEmail(email);
			return { replies: reply.mock.calls.length, inbox: agent.listInbox() };
		});
		expect(result.replies).toBe(1);
		expect(result.inbox).toEqual([
			expect.objectContaining({ key: "email:<refund-1@mail.example>", channel: "email" }),
		]);
	});
});

describe("bonus-email: email as an event source", () => {
	it("routes by recipient address: support@ goes to the 'support' agent", async () => {
		const resolve = createAddressBasedEmailResolver("Assistant");
		const target = await resolve(
			{ to: "support@ce-day.example", from: "dana@example.com", headers: new Headers() } as never,
			{} as never,
		);
		expect(target).toMatchObject({ agentName: "Assistant", agentId: "support" });
	});

	it("has an email() handler wired to the agents", () => {
		expect(typeof worker.email).toBe("function");
	});

	it("dedupes on Message-ID and replies to the sender", () => {
		const message = emailToInbound({
			from: "dana@example.com",
			to: "support@ce-day.example",
			messageId: "<abc@mail.example>",
			subject: "Refund",
			text: "Charged twice",
			receivedAt: 1,
		});
		expect(message).toMatchObject({
			channel: "email",
			messageId: "<abc@mail.example>",
			to: "dana@example.com",
		});
		expect(message.text).toContain("Refund");
	});
});
