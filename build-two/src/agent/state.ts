import { type AppState, DEFAULT_MODEL, type ResponseStyle } from "../shared/contracts";

export const initialState: AppState = { model: DEFAULT_MODEL, responseStyle: "concise" };

/**
 * Server authority: clients never write state directly. They call narrow @callable
 * methods, which validate their single argument and then call setState as "server".
 * Every write, from any source, must still parse.
 */
export function assertValidStateChange(next: unknown, source: "server" | "client"): void {
	// EXERCISE CP1: Reject client writes, validate every other write. See docs/checkpoints/cp1-state-and-memory.md.
}

// Fixed, server-owned prompt text per style: client input never reaches the prompt.
export const STYLE_INSTRUCTIONS: Record<ResponseStyle, string> = {
	concise: "Answer in at most three short sentences or a short list. Skip preamble.",
	detailed: "Give a thorough, well-structured answer with headings or steps when useful.",
};

export function styleInstruction(style: ResponseStyle): string {
	// EXERCISE CP1: Return distinct, fixed instruction text for each style.
	return "";
}
