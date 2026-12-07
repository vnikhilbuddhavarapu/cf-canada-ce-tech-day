import { cloudflareTest, type D1Migration, readD1Migrations } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig(async () => {
	const migrations = await readD1Migrations("./migrations");
	// `STORE=kv npm run test:cp2` runs the same tests against another adapter without
	// editing wrangler.jsonc.
	const store = process.env.STORE;
	const bindings: Record<string, string | D1Migration[]> = { TEST_MIGRATIONS: migrations };
	if (store) bindings.STORE = store;

	return {
		plugins: [
			cloudflareTest({
				wrangler: { configPath: "./wrangler.jsonc" },
				// Deterministic tests never touch a real Cloudflare account.
				remoteBindings: false,
				miniflare: { bindings },
			}),
		],
		test: {
			include: [
				"tests/unit/**/*.test.ts",
				"tests/integration/**/*.test.ts",
				"tests/checkpoints/**/*.test.ts",
			],
			// Live checks run in Node against a deployed URL; see vitest.e2e.config.ts.
			exclude: ["**/*.e2e.test.ts", "**/node_modules/**"],
			setupFiles: ["./tests/setup/apply-migrations.ts"],
		},
	};
});
