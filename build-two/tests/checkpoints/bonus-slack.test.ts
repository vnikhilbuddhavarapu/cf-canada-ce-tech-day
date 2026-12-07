import { exports } from "cloudflare:workers";
import { describe, expect, it, vi } from "vitest";
import { slackAdapter, slackSignature } from "../../src/inbound/adapters/slack";
import dm from "../fixtures/inbound/slack-dm.json";
import { TEST_SECRETS } from "../fixtures/secrets";
import { describeAdapterContract } from "../inbound/adapter.contract";

const now = () => String(Math.floor(Date.now() / 1000));

async function signedBody(body: string, secret: string = TEST_SECRETS.SLACK_SIGNING_SECRET) {
	const timestamp = now();
	return {
		"x-slack-request-timestamp": timestamp,
		"x-slack-signature": await slackSignature(secret, timestamp, body),
	};
}

async function signed(eventId: string, secret?: string) {
	const body = JSON.stringify({ ...dm, event_id: eventId });
	return {
		body,
		headers: await signedBody(body, secret),
		expected: { channel: "slack" as const, messageId: eventId, from: dm.event.user },
	};
}

describeAdapterContract("/api/inbound/slack", signed, () => signed("Ev-forged", "wrong-secret"));

describe("bonus-slack: Slack specifics", () => {
	it("answers Slack's URL verification challenge", async () => {
		const body = JSON.stringify({ type: "url_verification", challenge: "abc123" });
		const res = await exports.default.fetch("http://example.com/api/inbound/slack", {
			method: "POST",
			headers: await signedBody(body),
			body,
		});
		expect(await res.json()).toEqual({ challenge: "abc123" });
	});

	it("ignores the bot's own messages, so it never answers itself", () => {
		const body = JSON.stringify({ ...dm, event_id: "Ev1", event: { ...dm.event, bot_id: "B1" } });
		expect(slackAdapter().normalize(body, 0)).toEqual({ type: "ignore" });
	});

	it("replies in the same DM with chat.postMessage", async () => {
		const send = vi.fn(async () => Response.json({ ok: true }));
		const adapter = slackAdapter(send);
		const parsed = adapter.normalize(JSON.stringify({ ...dm, event_id: "Ev2" }), 0);
		if (parsed.type !== "message") throw new Error("expected a message");
		await adapter.reply(parsed.message, "Here you go", {
			env: { SLACK_BOT_TOKEN: TEST_SECRETS.SLACK_BOT_TOKEN } as unknown as Env,
			recordReply: async () => {},
		});
		expect(send).toHaveBeenCalledWith(
			"https://slack.com/api/chat.postMessage",
			expect.objectContaining({
				body: JSON.stringify({ channel: dm.event.channel, text: "Here you go" }),
			}),
		);
	});
});
