import { defineConfig } from "vitest/config";

// Runs in Node against a deployed Worker, so it needs no Cloudflare pool.
export default defineConfig({
	test: {
		include: ["tests/e2e/**/*.e2e.test.ts", "tests/checkpoints/**/*.e2e.test.ts"],
		testTimeout: 15_000,
	},
});
