import { run, usesD1 } from "./lib/tools.ts";

// Deploy first: on the first deploy wrangler creates the KV namespace and D1 database the
// bindings ask for. Only then can the D1 tables be created in the new database.
const deployed = run("wrangler", ["deploy"]);
if (deployed !== 0) process.exit(deployed);

if (usesD1()) {
	const migrated = run("wrangler", ["d1", "migrations", "apply", "LINKS_DB", "--remote"]);
	if (migrated !== 0) process.exit(migrated);
}

console.log(
	"\nDeployed. Copy the https://...workers.dev URL above, then run:\n" +
		"  E2E_BASE_URL=https://<your-worker>.workers.dev npm run test:cp4\n",
);
