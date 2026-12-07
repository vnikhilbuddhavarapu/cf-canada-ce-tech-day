import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { gatewayId, root } from "../../scripts/lib/project.ts";

// CP0 is about running the app, not writing code: these checks pass once your laptop and
// config are ready. Seeing it work in the browser is the hands-on part (see the CP0 doc).
describe("cp0: ready to run", () => {
	it("runs on Node.js 24 or newer", () => {
		expect(Number(process.versions.node.split(".")[0])).toBeGreaterThanOrEqual(24);
	});

	it("has dependencies installed", () => {
		expect(existsSync(join(root, "node_modules", "@cloudflare", "think")), "Run npm ci").toBe(true);
	});

	it("has an AI Gateway id, so every model call goes through the gateway", () => {
		expect(
			gatewayId(),
			'Set AI_GATEWAY_ID to "default" in wrangler.jsonc, or your own id in .dev.vars',
		).not.toBe("");
	});

	it("declares the bindings the agent needs", () => {
		const config = readFileSync(join(root, "wrangler.jsonc"), "utf8");
		for (const binding of ['"ai"', '"durable_objects"', '"worker_loaders"']) {
			expect(config, `wrangler.jsonc should contain ${binding}`).toContain(binding);
		}
	});
});
