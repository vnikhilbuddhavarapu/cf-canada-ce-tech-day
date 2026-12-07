import { createApp } from "./app";
import { Link } from "./objects/link";
import { LinkIndex } from "./objects/link-index";
import { selectStore } from "./store/select";
import { log } from "./telemetry/log";

// Durable Object classes must be exported from the entry module for their bindings to work.
export { Link, LinkIndex };

// Which store serves links is configuration (STORE in wrangler.jsonc), not code.
const app = createApp({ store: selectStore, now: Date.now });

export default {
	fetch: app.fetch,

	// Cron Trigger (bonus): hourly housekeeping. Expired links are already hidden on read;
	// this only frees the space. KV and Durable Objects clean up after themselves.
	async scheduled(_controller, env) {
		const removed = await selectStore(env).removeExpired(Date.now());
		log("links.cleanup", { removed });
	},
} satisfies ExportedHandler<Env>;
