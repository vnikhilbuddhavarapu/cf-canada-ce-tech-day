import type { InboxStore } from "../agent/store/inbox";
import type { InboundMessage } from "./types";

// Every channel delivers at least once: if we answer slowly, it sends the same message
// again. Remembering the channel's own message id makes the second delivery a no-op.
// Returns true only the first time a message is seen.
export function firstDelivery(inbox: InboxStore, message: InboundMessage): boolean {
	// EXERCISE BONUS: Record the message once, keyed by channel and messageId.
	throw new Error("Bonus is not implemented yet: firstDelivery.");
}
