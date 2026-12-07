import type { SandboxGrants } from "./run-in-sandbox";

// Least privilege for code nobody reviewed. The sandbox gets exactly one capability, a
// read-only view of this conversation's notes, and nothing else: no network, no secrets,
// no storage, no other bindings. A prompt can talk the model into writing anything; these
// grants decide what that code can actually do.
export function sandboxGrants(notes: Fetcher): SandboxGrants {
	// EXERCISE CP5: Grant the sandbox only what it needs. See docs/checkpoints/cp5-sandbox.md.
	throw new Error("CP5 is not implemented yet: sandboxGrants.");
}
