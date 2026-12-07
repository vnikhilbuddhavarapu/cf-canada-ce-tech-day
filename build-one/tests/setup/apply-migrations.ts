import { applyD1Migrations } from "cloudflare:test";
import { env } from "cloudflare:workers";
import type { StoreBindings } from "../../src/store/select";

// Only when a D1 binding exists: a starter without one must still run its baseline tests.
const bindings: StoreBindings = env;
if (bindings.LINKS_DB) await applyD1Migrations(bindings.LINKS_DB, env.TEST_MIGRATIONS);
