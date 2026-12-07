import { z } from "zod";

// Runs JavaScript written by the model in a Dynamic Worker: a brand-new isolate created at
// runtime, separate from this agent's memory, storage and bindings. What it may touch is
// decided by the grants (grants.ts), never by the code or the prompt.

export const SANDBOX_LIMITS = {
	cpuMs: 50,
	outputBytes: 8 * 1024,
	// The host stops waiting after this. It doesn't kill the isolate; cpuMs does.
	responseMs: 5_000,
} as const;

// Matches the host's compatibility_date so the sandbox behaves like the Worker that runs it.
const COMPATIBILITY_DATE = "2026-11-19";

export type SandboxGrants = Pick<WorkerLoaderWorkerCode, "globalOutbound" | "env" | "limits">;

export type SandboxResult = { ok: true; result: unknown } | { ok: false; error: string };

// The model's code is the body of an async function with `env` in scope. Breaking out of
// this wrapper gains nothing: the whole module runs inside the sandbox anyway.
const wrap = (code: string) => `
export default {
	async fetch(request, env) {
		try {
			const result = await (async () => {
${code}
			})();
			return Response.json({ ok: true, result: result === undefined ? null : result });
		} catch (error) {
			return Response.json({ ok: false, error: String((error && error.message) || error) });
		}
	},
};`;

const OutputSchema = z.union([
	z.object({ ok: z.literal(true), result: z.json() }),
	z.object({ ok: z.literal(false), error: z.string() }),
]);

export async function runInSandbox(
	loader: WorkerLoader,
	code: string,
	grants: SandboxGrants,
): Promise<SandboxResult> {
	// load() rather than get(): every run gets a fresh isolate, so one conversation's notes
	// capability can never be reused by another. The cost is a cold start per run.
	const worker = loader.load({
		compatibilityDate: COMPATIBILITY_DATE,
		mainModule: "sandbox.js",
		modules: { "sandbox.js": wrap(code) },
		...grants,
	});
	try {
		const response = await worker.getEntrypoint().fetch("http://sandbox/run", {
			method: "POST",
			signal: AbortSignal.timeout(SANDBOX_LIMITS.responseMs),
		});
		const text = await readBounded(response, SANDBOX_LIMITS.outputBytes);
		const parsed = OutputSchema.safeParse(JSON.parse(text));
		if (!parsed.success) return { ok: false, error: "The sandbox returned an unexpected shape." };
		return parsed.data.ok
			? { ok: true, result: parsed.data.result }
			: { ok: false, error: firstLine(parsed.data.error) };
	} catch (error) {
		// Errors go back to the model as data, one line, no stack: it can fix its code and retry.
		return { ok: false, error: firstLine(error instanceof Error ? error.message : String(error)) };
	}
}

const firstLine = (message: string) => message.split("\n")[0]?.slice(0, 200) ?? "unknown error";

async function readBounded(response: Response, maxBytes: number): Promise<string> {
	const reader = response.body?.getReader();
	if (!reader) return "";
	const chunks: Uint8Array[] = [];
	let total = 0;
	for (;;) {
		const { done, value } = await reader.read();
		if (done) break;
		total += value.byteLength;
		if (total > maxBytes) {
			await reader.cancel();
			throw new Error("Sandbox output exceeded the size limit.");
		}
		chunks.push(value);
	}
	const out = new Uint8Array(total);
	let offset = 0;
	for (const chunk of chunks) {
		out.set(chunk, offset);
		offset += chunk.byteLength;
	}
	return new TextDecoder().decode(out);
}
