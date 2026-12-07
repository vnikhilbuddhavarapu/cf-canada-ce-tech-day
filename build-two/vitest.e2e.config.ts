import { defineConfig } from "vitest/config";

// Runs in Node, separate from `npm test`: CP0's setup checks, and live tests against a
// running app (E2E_BASE_URL, default http://localhost:5173) that consume model credits.
export default defineConfig({
	test: {
		include: ["tests/e2e/**/*.e2e.test.ts", "tests/checkpoints/**/*.e2e.test.ts"],
		environment: "node",
		testTimeout: 120_000,
		fileParallelism: false,
		sequence: { concurrent: false },
	},
});
