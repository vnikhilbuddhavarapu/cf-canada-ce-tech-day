import { spawnSync } from "node:child_process";
import {
	api,
	buildNumber,
	fail,
	projectRoot,
	readRegistration,
	visibleAccounts,
} from "./lib/ceday.ts";

// npm run checkpoint 3   (or cp3, bonus, webhook ...)
// Runs that checkpoint's test on this laptop and, only if it passes, puts it on the board.

const CHANNELS = ["webhook", "schedule", "telegram", "email", "slack"];
const build = buildNumber();
const raw = (process.argv[2] ?? "").toLowerCase().replace(/^cp0?(?=\d)/, "cp");

function parse(): { checkpoint: string; script: string[] } | null {
	const n = /^(?:cp)?(\d)$/.exec(raw)?.[1];
	if (n !== undefined && Number(n) <= (build === 1 ? 4 : 5))
		return { checkpoint: `cp${n}`, script: ["run", `test:cp${n}`] };
	if (build === 1 && raw === "bonus") return { checkpoint: "bonus", script: ["run", "test:bonus"] };
	const channel = raw.replace(/^bonus-?/, "");
	if (build === 2 && CHANNELS.includes(channel)) {
		// The shared bonus tests must pass too: addressing and dedupe are part of every channel.
		return {
			checkpoint: `bonus-${channel}`,
			script: [
				"exec",
				"--",
				"vitest",
				"run",
				"tests/checkpoints/bonus.test.ts",
				`tests/checkpoints/bonus-${channel}.test.ts`,
			],
		};
	}
	return null;
}

const target = parse();
if (!target) {
	fail(
		build === 1
			? "Usage: npm run checkpoint <0-4 | bonus>   e.g. npm run checkpoint 2"
			: `Usage: npm run checkpoint <0-5 | ${CHANNELS.join(" | ")}>   e.g. npm run checkpoint 3`,
	);
}

const me = readRegistration();
if (!me) fail("You haven't registered yet. Run: npm run register");
if (!visibleAccounts().some((a) => a.id === me.accountId)) {
	fail(
		`This laptop's Cloudflare login can't see your lab account (${me.name}). Run npx wrangler login with your lab account, then npm run register.`,
	);
}

const label = `B${build} · ${target.checkpoint.toUpperCase()}`;
console.log(`\nRunning the ${label} test...\n`);
const npm = process.env.npm_execpath;
const test = npm
	? spawnSync(process.execPath, [npm, ...target.script], { cwd: projectRoot, stdio: "inherit" })
	: spawnSync("npm", target.script, {
			cwd: projectRoot,
			stdio: "inherit",
			shell: process.platform === "win32",
		});
if (test.status !== 0) {
	fail(
		`Not yet: the ${label} test didn't pass. Fix it with your assistant, then run npm run checkpoint ${process.argv[2]} again.`,
	);
}

const { status, data } = await api<{
	status?: string;
	points?: number;
	firstToClear?: boolean;
	total?: number;
	rank?: number;
	message?: string;
}>("/api/checkpoint", { accountId: me.accountId, build, checkpoint: target.checkpoint });
if (status !== 200)
	fail(`The test passed, but the leaderboard refused it: ${data.message ?? status}`);

console.log(
	data.status === "duplicate"
		? `\n${label} was already on the board. Total ${data.total} · rank #${data.rank}\n`
		: `\nCleared ${label}: +${data.points}${data.firstToClear ? " (first to clear!)" : ""} · total ${data.total} · rank #${data.rank}\n`,
);
