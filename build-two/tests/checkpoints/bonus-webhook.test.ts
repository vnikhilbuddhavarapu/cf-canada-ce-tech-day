import { describe, expect, it } from "vitest";
import { webhookAdapter, webhookSignature } from "../../src/inbound/adapters/webhook";
import ticket from "../fixtures/inbound/webhook-ticket.json";
import { TEST_SECRETS } from "../fixtures/secrets";
import { describeAdapterContract } from "../inbound/adapter.contract";

const now = () => String(Math.floor(Date.now() / 1000));

async function signed(id: string, secret: string = TEST_SECRETS.WEBHOOK_SECRET, timestamp = now()) {
	const body = JSON.stringify({ id, ...ticket });
	return {
		body,
		headers: {
			"x-ceday-timestamp": timestamp,
			"x-ceday-signature": await webhookSignature(secret, timestamp, body),
		},
		expected: { channel: "webhook" as const, messageId: id, from: ticket.from },
	};
}

describeAdapterContract("/api/inbound/webhook", signed, () => signed("forged", "wrong-secret"));

describe("bonus-webhook: signature rules", () => {
	const verify = async (fixture: Awaited<ReturnType<typeof signed>>, nowMs = Date.now()) =>
		webhookAdapter.verify(
			new Request("http://x", { method: "POST", headers: fixture.headers }),
			fixture.body,
			{ WEBHOOK_SECRET: TEST_SECRETS.WEBHOOK_SECRET } as unknown as Env,
			nowMs,
		);

	it("accepts a fresh, correct signature", async () => {
		expect(await verify(await signed("a"))).toBe(true);
	});

	it("rejects a replay of an old request", async () => {
		const old = await signed(
			"a",
			TEST_SECRETS.WEBHOOK_SECRET,
			String(Math.floor(Date.now() / 1000) - 3600),
		);
		expect(await verify(old)).toBe(false);
	});

	it("rejects a body changed after signing", async () => {
		const fixture = await signed("a");
		expect(await verify({ ...fixture, body: fixture.body.replace("twice", "never") })).toBe(false);
	});

	it("is closed, not open, when no secret is configured", async () => {
		const fixture = await signed("a");
		const request = new Request("http://x", { method: "POST", headers: fixture.headers });
		expect(await webhookAdapter.verify(request, fixture.body, {} as Env, Date.now())).toBe(false);
	});
});
