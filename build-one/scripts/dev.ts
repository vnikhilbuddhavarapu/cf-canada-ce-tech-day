import { run, usesD1 } from "./lib/tools.ts";

// D1 needs its tables before the first request. Locally that means applying the migrations
// to the local database; it's idempotent, so running it every time is safe.
if (usesD1()) {
	const code = run("wrangler", ["d1", "migrations", "apply", "LINKS_DB", "--local"]);
	if (code !== 0) process.exit(code);
}

process.exit(run("wrangler", ["dev", ...process.argv.slice(2)]));
