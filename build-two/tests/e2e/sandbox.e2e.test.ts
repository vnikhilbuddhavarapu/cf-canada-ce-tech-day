import { describe, expect, it } from "vitest";
import { chat, connect, toolParts } from "./client";

// Live and deployed only: local workerd doesn't enforce the sandbox CPU limit, so this is
// the one CP5 promise the deterministic tests can't check. Needs E2E_BASE_URL pointing at a
// deployed Worker (Workers Paid plan) and spends model credits.
const deployed = process.env.E2E_BASE_URL?.startsWith("https://");

describe.runIf(deployed)("sandbox CPU limit (deployed)", () => {
	it("stops a runaway loop instead of hanging the agent", async () => {
		const a = await connect(`sandbox-${Date.now()}`);
		const { assistant } = await chat(
			a.client,
			"Use runCode to run exactly this code and tell me the result: while (true) {}",
		);
		const part = toolParts(assistant).find((p) => p.type === "tool-runCode");
		expect(part?.output).toMatchObject({ ok: false });
		a.client.close();
	});
});
