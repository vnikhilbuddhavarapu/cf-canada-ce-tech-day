import type { InboundMessage } from "./types";

// Which agent instance handles this message. A Durable Object is addressed by name, so the
// name decides whose conversation, notes and inbox the message joins. Same sender, same
// channel -> same agent, every time, with no lookup table.
export function instanceFor(message: InboundMessage): string {
	// EXERCISE BONUS: Map a channel and sender to a valid instance name. See docs/checkpoints/bonus-triggers.md.
	throw new Error("Bonus is not implemented yet: instanceFor.");
}
