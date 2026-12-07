import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { gatewayId, root } from "./lib/project.ts";

// Before the workshop: is this laptop and account ready? Read-only: it creates nothing.

const wrangler = join(root, "node_modules", "wrangler", "bin", "wrangler.js");
const run = (args: string[]) =>
	spawnSync(process.execPath, [wrangler, ...args], { cwd: root, encoding: "utf8" });

const checks: { name: string; ok: boolean; fix: string }[] = [];

const major = Number(process.versions.node.split(".")[0]);
checks.push({
	name: `Node.js ${process.versions.node}`,
	ok: major >= 24,
	fix: "Install Node.js 24 or newer.",
});

checks.push({
	name: "AI Gateway id set",
	ok: gatewayId().length > 0,
	fix: 'Set AI_GATEWAY_ID to "default" in wrangler.jsonc, or to your own gateway id in .dev.vars.',
});

const whoami = run(["whoami"]);
const loggedIn = whoami.status === 0 && !/not authenticated/i.test(whoami.stdout + whoami.stderr);
checks.push({ name: "Logged in to Cloudflare", ok: loggedIn, fix: "Run npx wrangler login." });

if (loggedIn) {
	const models = run(["ai", "models", "list", "--json"]);
	const list = models.stdout;
	for (const model of ["@cf/cloudflare/clef", "@cf/cloudflare/clairic"]) {
		checks.push({
			name: `Workers AI model ${model} available`,
			ok: models.status === 0 && list.includes(model),
			fix: "Ask your facilitator: this account may not have access to the model yet (CP4).",
		});
	}
}

for (const check of checks)
	console.log(
		`${check.ok ? "ok  " : "FAIL"}  ${check.name}${check.ok ? "" : `\n      ${check.fix}`}`,
	);
console.log(
	"\nNot checkable from here: Dynamic Workers (CP5) need the Workers Paid plan on the account you deploy to.",
);
if (checks.some((c) => !c.ok)) process.exit(1);
