import { z } from "zod";
import { channelSecrets } from "../secrets";
import { hmacSha256Hex } from "../signature";
import type { ChannelAdapter } from "../types";

// Slack Events API, direct messages only. Slack isn't built into Think yet, so this is a
// hand-written adapter on the same pipeline as the webhook. Slack's rules: verify
// X-Slack-Signature, answer within 3 seconds (the pipeline acknowledges first), and expect
// retries carrying the same event_id.

const SlackEnvelopeSchema = z.discriminatedUnion("type", [
	z.object({ type: z.literal("url_verification"), challenge: z.string() }),
	z.object({
		type: z.literal("event_callback"),
		event_id: z.string(),
		event: z.object({
			type: z.string(),
			channel_type: z.string().optional(),
			user: z.string().optional(),
			bot_id: z.string().optional(),
			channel: z.string().optional(),
			text: z.string().optional(),
		}),
	}),
]);

export const slackSignature = async (secret: string, timestamp: string, body: string) =>
	`v0=${await hmacSha256Hex(secret, `v0:${timestamp}:${body}`)}`;

export function slackAdapter(send: typeof fetch = fetch): ChannelAdapter {
	return {
		channel: "slack",

		async verify(request, rawBody, env, now) {
			// EXERCISE BONUS-SLACK: Verify Slack's v0 signature and timestamp. See docs/checkpoints/bonus-triggers.md.
			throw new Error("Bonus is not implemented yet: Slack verify.");
		},

		normalize(rawBody, now) {
			const envelope = SlackEnvelopeSchema.parse(JSON.parse(rawBody));
			if (envelope.type === "url_verification") {
				return { type: "respond", body: { challenge: envelope.challenge } };
			}
			const { event } = envelope;
			// Ignore our own bot's messages, or the agent would answer itself forever.
			const isDirectMessage = event.type === "message" && event.channel_type === "im";
			if (!isDirectMessage || event.bot_id || !event.user || !event.channel || !event.text) {
				return { type: "ignore" };
			}
			return {
				type: "message",
				message: {
					channel: "slack",
					messageId: envelope.event_id,
					from: event.user,
					to: event.channel,
					text: event.text,
					receivedAt: now,
				},
			};
		},

		async reply(message, text, { env }) {
			const token = channelSecrets(env).SLACK_BOT_TOKEN;
			if (!token) throw new Error("SLACK_BOT_TOKEN is not set.");
			const res = await send("https://slack.com/api/chat.postMessage", {
				method: "POST",
				headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
				body: JSON.stringify({ channel: message.to, text }),
			});
			const body = z
				.object({ ok: z.boolean(), error: z.string().optional() })
				.parse(await res.json());
			if (!body.ok) throw new Error(`Slack chat.postMessage failed: ${body.error ?? res.status}`);
		},
	};
}
