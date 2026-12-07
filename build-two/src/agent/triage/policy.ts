import type { Extraction } from "../models/clairic";
import type { Classification } from "../models/clef";

// The routing policy: plain code, not a prompt. It turns model confidence into an action,
// so "when does a human need to look?" is a rule you can read, test and change.

export const POLICY = {
	// Below this, we're not sure which team it's for, so a human checks the draft.
	minCategoryConfidence: 0.75,
	// Below this, an extracted field (name, order id) might be wrong in the reply.
	minFieldConfidence: 0.6,
	// At or above this, a person handles it and the agent doesn't reply at all.
	escalateAbove: 0.5,
} as const;

export type RouteAction = "auto-reply" | "needs-approval" | "escalate";
export type RouteDecision = { action: RouteAction; reasons: string[] };

export const pct = (n: number) => `${Math.round(n * 100)}%`;

export function decideRoute(
	classification: Classification,
	extraction: Extraction,
	policy: typeof POLICY = POLICY,
): RouteDecision {
	// EXERCISE CP4: Escalate, ask for approval, or auto-reply. See docs/checkpoints/cp4-model-routing.md.
	throw new Error("CP4 is not implemented yet: decideRoute.");
}
