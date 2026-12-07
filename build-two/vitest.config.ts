import { cloudflareTest } from "@cloudflare/vitest-plugin";
import agents from "agents/vite";
import { defineConfig } from "vitest/config";
import { TEST_SECRETS } from "./tests/fixtures/secrets";

export default defineConfig({
	plugins: [
		agents(),
		cloudflareTest({
			wrangler: { configPath: "./wrangler.jsonc" },
			// Deterministic tests never call a live model, so no remote session is opened.
			remoteBindings: false,
			miniflare: { bindings: { AI_GATEWAY_ID: "test-gateway", ...TEST_SECRETS } },
		}),
	],
	test: {
		include: [
			"tests/unit/**/*.test.ts",
			"tests/integration/**/*.test.ts",
			"tests/checkpoints/**/*.test.ts",
		],
		// CP0 and live tests run in Node against a running app; see vitest.e2e.config.ts.
		exclude: ["**/*.e2e.test.ts", "**/node_modules/**"],
	},
});
