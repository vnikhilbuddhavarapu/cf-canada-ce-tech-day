import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// Node scripts instead of shell one-liners, so every command works the same on macOS and WSL.

export const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

/** Reads .dev.vars (KEY=VALUE lines). Values are never printed by the scripts. */
export function readDevVars(): Record<string, string> {
	const path = join(root, ".dev.vars");
	if (!existsSync(path)) return {};
	const vars: Record<string, string> = {};
	for (const line of readFileSync(path, "utf8").split("\n")) {
		const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line);
		if (match?.[1]) vars[match[1]] = (match[2] ?? "").replace(/^["']|["']$/g, "");
	}
	return vars;
}

/** The AI Gateway id from .dev.vars, or from wrangler.jsonc vars if set there. */
export function gatewayId(): string {
	const fromDevVars = readDevVars().AI_GATEWAY_ID?.trim();
	if (fromDevVars) return fromDevVars;
	const wrangler = readFileSync(join(root, "wrangler.jsonc"), "utf8");
	return /"AI_GATEWAY_ID"\s*:\s*"([^"]*)"/.exec(wrangler)?.[1]?.trim() ?? "";
}
