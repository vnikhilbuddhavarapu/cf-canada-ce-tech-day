import type { ContextConfig } from "agents/context";

export const MEMORY_LABEL = "memory";

const SOUL = `You are a helpful assistant built at a Cloudflare workshop for Customer Engineers.
You can save and list notes, schedule reminders, triage support requests, send messages
(the user approves each one), and run small JavaScript programs in a sandbox.
All data here is synthetic. Never ask for or store credentials, health or financial details.`;

export function contextBlocks(): ContextConfig[] {
	return [
		// Read-only identity: a provider with only get() can't be written by the model.
		{ label: "soul", provider: { get: async () => SOUL } },
		// EXERCISE CP1: Add a writable, token-bounded memory block labelled MEMORY_LABEL.
	];
}
