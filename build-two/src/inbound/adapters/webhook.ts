import { z } from "zod";
import { LIMITS } from "../../shared/contracts";
import { hmacSha256Hex } from "../signature";
import type { ChannelAdapter } from "../types";

// The reference adapter. Any system that can sign an HTTP request (a ticketing tool, a
// form, a CI job) can reach the agent this way. Every other channel follows this pattern.
//
//   POST /api/inbound/webhook
//   x-ceday-timestamp: <unix seconds>
//   x-ceday-signature: sha256=<hex HMAC-SHA256(secret, "<timestamp>.<body>")>
//   { "id": "ticket-42", "from": "dana@example.com", "text": "..." }

export const WebhookPayloadSchema = z.object({
	id: z.string().min(1).max(200),
	from: z.string().min(1).max(LIMITS.messageTo),
	text: z.string().min(1).max(LIMITS.inboundText),
});

export const webhookSignature = async (secret: string, timestamp: string, body: string) =>
	`sha256=${await hmacSha256Hex(secret, `${timestamp}.${body}`)}`;

export const webhookAdapter: ChannelAdapter = {
	channel: "webhook",

	async verify(request, rawBody, env, now) {
		// EXERCISE BONUS-WEBHOOK: Check the timestamp and HMAC signature. See docs/checkpoints/bonus-triggers.md.
		throw new Error("Bonus is not implemented yet: webhook verify.");
	},

	normalize(rawBody, now) {
		const payload = WebhookPayloadSchema.parse(JSON.parse(rawBody));
		return {
			type: "message",
			message: {
				channel: "webhook",
				messageId: payload.id,
				from: payload.from,
				to: payload.from,
				text: payload.text,
				receivedAt: now,
			},
		};
	},

	// A webhook has no conversation to reply into, so the reply lands in the outbox.
	async reply(message, text, ctx) {
		await ctx.recordReply(message.to, text);
	},
};
