declare namespace Cloudflare {
	interface Env {
		// Injected by vitest.config.ts so tests can create the D1 tables.
		TEST_MIGRATIONS: import("cloudflare:test").D1Migration[];
	}
}
