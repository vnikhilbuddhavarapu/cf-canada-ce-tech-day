import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";

// Shared by npm run register and npm run checkpoint, in both builds.

export const projectRoot = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const repoRoot = join(projectRoot, "..");

export const LEADERBOARD_URL = (
	process.env.CEDAY_LEADERBOARD_URL ?? "https://ce-tech-day-leaderboard.cf.prompt2prod.dev"
).replace(/\/+$/, "");

// In the home folder, not the repo: both builds share it, and it can never be committed.
const CONFIG_PATH = join(homedir(), ".ceday.json");

export type Registration = { accountId: string; name: string };
export type Account = { id: string; name: string };

export function fail(message: string): never {
	console.error(`\n${message}\n`);
	process.exit(1);
}

export function readRegistration(): Registration | null {
	if (!existsSync(CONFIG_PATH)) return null;
	const data = JSON.parse(readFileSync(CONFIG_PATH, "utf8")) as Partial<Registration>;
	return data.accountId && data.name ? { accountId: data.accountId, name: data.name } : null;
}

export function saveRegistration(registration: Registration): void {
	writeFileSync(CONFIG_PATH, `${JSON.stringify(registration, null, 2)}\n`);
}

// Every account this login can see. A login can see many; the roster decides which is the lab.
export function visibleAccounts(): Account[] {
	const wrangler = join(projectRoot, "node_modules", "wrangler", "bin", "wrangler.js");
	if (!existsSync(wrangler)) fail("Run npm ci first.");
	const result = spawnSync(process.execPath, [wrangler, "whoami", "--json"], {
		cwd: projectRoot,
		encoding: "utf8",
	});
	if (result.status !== 0) {
		fail(
			"You're not logged in to Cloudflare. Run: npx wrangler login\nThen authorize your lab account and try again.",
		);
	}
	const { accounts = [] } = JSON.parse(result.stdout) as { accounts?: Account[] };
	return accounts;
}

export async function api<T>(path: string, body: unknown): Promise<{ status: number; data: T }> {
	try {
		const res = await fetch(`${LEADERBOARD_URL}${path}`, {
			method: "POST",
			headers: { "content-type": "application/json" },
			body: JSON.stringify(body),
			signal: AbortSignal.timeout(15_000),
		});
		return { status: res.status, data: (await res.json()) as T };
	} catch (error) {
		return fail(
			`Can't reach the leaderboard at ${LEADERBOARD_URL} (${(error as Error).message}). Check your internet connection and try again.`,
		);
	}
}

export async function ask(question: string): Promise<string> {
	const rl = createInterface({ input: process.stdin, output: process.stdout });
	try {
		return (await rl.question(question)).trim();
	} finally {
		rl.close();
	}
}

// Wrangler reads CLOUDFLARE_ACCOUNT_ID from .env in the project folder, so dev, deploy and
// model calls all use the lab account without anyone picking from a list again.
export function pinAccount(accountId: string): string[] {
	const pinned: string[] = [];
	for (const build of ["build-one", "build-two"]) {
		const dir = join(repoRoot, build);
		if (!existsSync(join(dir, "package.json"))) continue;
		const file = join(dir, ".env");
		const lines = existsSync(file)
			? readFileSync(file, "utf8")
					.split("\n")
					.filter((l) => l.trim() && !l.startsWith("CLOUDFLARE_ACCOUNT_ID="))
			: [];
		writeFileSync(file, `${[...lines, `CLOUDFLARE_ACCOUNT_ID=${accountId}`].join("\n")}\n`);
		pinned.push(`${build}/.env`);
	}
	return pinned;
}

export function buildNumber(): 1 | 2 {
	const { name } = JSON.parse(readFileSync(join(projectRoot, "package.json"), "utf8")) as {
		name: string;
	};
	return name === "ce-day-agent" ? 2 : 1;
}
