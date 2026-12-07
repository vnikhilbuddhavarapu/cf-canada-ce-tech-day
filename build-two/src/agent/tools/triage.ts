import { tool } from "ai";
import { z } from "zod";
import { LIMITS } from "../../shared/contracts";
import type { OutboxStore } from "../store/outbox";
import type { TriageResult } from "../triage/pipeline";

export const TriageInput = z.object({
	text: z.string().trim().min(1).max(LIMITS.ticketText),
	replyTo: z.string().trim().min(1).max(LIMITS.messageTo),
});

export function triageTools(
	run: (ticket: string) => Promise<TriageResult>,
	outbox: OutboxStore,
	onChange: () => void,
) {
	return {
		triage: tool({
			description:
				"Triage a support request: classify it, extract key details, decide whether a reply can go out automatically, and draft one.",
			inputSchema: TriageInput,
			execute: async ({ text, replyTo }, { toolCallId }) => {
				const result = await run(text);
				if (result.decision.action === "auto-reply" && result.draft) {
					// Confident enough to act without a human; the policy decided that, not the model.
					outbox.save({ to: replyTo, body: result.draft, source: "auto-triage" }, toolCallId);
					onChange();
					return { ...result, sent: true };
				}
				const next =
					result.decision.action === "needs-approval"
						? "Call sendMessage now with this draft and replyTo. Don't ask in chat first: sendMessage shows the user an approval card, and that card is where they approve or reject it. Then briefly say why it needs review."
						: "Tell the user this needs a human specialist. Don't reply to the sender.";
				return { ...result, sent: false, next };
			},
		}),
	};
}
