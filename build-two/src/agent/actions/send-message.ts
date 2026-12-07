import { action } from "@cloudflare/think";
import { z } from "zod";
import { LIMITS } from "../../shared/contracts";
import { withSpan } from "../../telemetry/spans";
import type { OutboxStore } from "../store/outbox";

export const SendMessageInput = z.object({
	to: z.string().trim().min(1).max(LIMITS.messageTo),
	body: z.string().trim().min(1).max(LIMITS.messageBody),
});

// An action, not a plain tool: Think gives it a durable ledger (a retried call replays the
// stored result instead of sending twice) and, once gated, a durable approval.
export function sendMessageAction(outbox: OutboxStore, onChange: () => void) {
	return action({
		description:
			"Send a message to a person or team. The user must approve it first, so tell them what you are about to send.",
		inputSchema: SendMessageInput,
		// EXERCISE CP3: Make every send wait for a human. See docs/checkpoints/cp3-approvals.md.
		execute: (input, ctx) =>
			withSpan("agent.tool.sendMessage", {}, () => {
				const { message, duplicate } = outbox.save(
					{ ...input, source: "approved" },
					ctx.toolCallId,
				);
				onChange();
				return { sent: true, duplicate, id: message.id };
			}),
	});
}
