import { runInDurableObject } from "cloudflare:test";
import { env, exports } from "cloudflare:workers";
import { getAgentByName } from "agents";
import { describe, expect, it } from "vitest";
import { instanceFor } from "../../src/inbound/address";
import type { InboundMessage } from "../../src/inbound/types";

// The same three promises for every channel on our pipeline, checked with recorded
// payloads signed by test-only secrets. No live Slack or webhook service is called.

export type SignedFixture = {
	body: string;
	headers: Record<string, string>;
	expected: Partial<InboundMessage> & {
		channel: InboundMessage["channel"];
		messageId: string;
		from: string;
	};
};

export function describeAdapterContract(
	path: string,
	sign: (body: string) => Promise<SignedFixture>,
	unsigned: () => Promise<SignedFixture>,
) {
	const post = (fixture: { body: string; headers: Record<string, string> }) =>
		exports.default.fetch(`http://example.com${path}`, {
			method: "POST",
			headers: { "content-type": "application/json", ...fixture.headers },
			body: fixture.body,
		});

	describe(`adapter contract: ${path}`, () => {
		it("rejects a bad signature with 401 before the agent sees anything", async () => {
			const fixture = await unsigned();
			expect((await post(fixture)).status).toBe(401);
		});

		it("accepts a signed message, normalizes it, and records it in the right agent's inbox", async () => {
			const fixture = await sign(crypto.randomUUID());
			const res = await post(fixture);
			expect(res.status).toBe(200);
			expect(await res.json()).toMatchObject({ accepted: true, duplicate: false });

			const instance = instanceFor({ ...fixture.expected, to: "", text: "", receivedAt: 0 });
			const agent = await getAgentByName(env.Assistant, instance);
			const inbox = await runInDurableObject(agent, (a) => a.listInbox());
			expect(inbox).toContainEqual(
				expect.objectContaining({
					key: `${fixture.expected.channel}:${fixture.expected.messageId}`,
					from: fixture.expected.from,
				}),
			);
		});

		it("ignores a duplicate delivery of the same message", async () => {
			const fixture = await sign(crypto.randomUUID());
			await post(fixture);
			expect(await (await post(fixture)).json()).toMatchObject({ duplicate: true });
		});
	});
}
