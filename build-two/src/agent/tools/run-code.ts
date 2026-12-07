import { tool } from "ai";
import { z } from "zod";
import { LIMITS } from "../../shared/contracts";
import { sandboxGrants } from "../sandbox/grants";
import { runInSandbox } from "../sandbox/run-in-sandbox";

export const RunCodeInput = z.object({ code: z.string().min(1).max(LIMITS.codeChars) });

// "Code mode": instead of one tool per question ("count notes", "notes per day", ...), the
// model writes a few lines of JavaScript and we run them in a sandbox.
export function runCodeTools(loader: WorkerLoader, notesCapability: () => Fetcher) {
	return {
		runCode: tool({
			description:
				"Run JavaScript in an isolated sandbox to compute something about the user's notes. The code is the body of an async function: use `const notes = await env.NOTES.list()` (each note has id, title, body, createdAt) and `return` a JSON value. The sandbox has no network access.",
			inputSchema: RunCodeInput,
			execute: ({ code }) => runInSandbox(loader, code, sandboxGrants(notesCapability())),
		}),
	};
}
