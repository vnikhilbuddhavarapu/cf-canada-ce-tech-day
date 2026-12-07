import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// Node scripts instead of shell one-liners, so every command works the same on macOS and WSL.

export const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

const bins = {
	wrangler: join(root, "node_modules", "wrangler", "bin", "wrangler.js"),
	vitest: join(root, "node_modules", "vitest", "vitest.mjs"),
};

/** Runs a project tool with this Node binary and returns its exit code. */
export function run(tool: keyof typeof bins, args: string[], env: NodeJS.ProcessEnv = {}): number {
	const result = spawnSync(process.execPath, [bins[tool], ...args], {
		cwd: root,
		stdio: "inherit",
		env: { ...process.env, ...env },
	});
	if (result.error) throw result.error;
	return result.status ?? 1;
}

/** True when wrangler.jsonc grants a D1 database (ignoring commented-out lines). */
export function usesD1(): boolean {
	return readFileSync(join(root, "wrangler.jsonc"), "utf8")
		.split("\n")
		.some((line) => !line.trim().startsWith("//") && line.includes('"d1_databases"'));
}
