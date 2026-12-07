import {
	api,
	ask,
	fail,
	LEADERBOARD_URL,
	pinAccount,
	saveRegistration,
	visibleAccounts,
} from "./lib/ceday.ts";

// Run once, right after cloning: npm run register
// Finds your lab account among every account your login can see, confirms your name, and
// remembers it for npm run checkpoint and for every wrangler command in both builds.

const accounts = visibleAccounts();
if (accounts.length === 0)
	fail("Your login can't see any Cloudflare accounts. Run npx wrangler login again.");

const { status, data } = await api<{
	matches?: { accountId: string; name: string }[];
	message?: string;
}>("/api/match", { accountIds: accounts.map((a) => a.id) });
if (status !== 200 || !data.matches)
	fail(`The leaderboard refused the lookup: ${data.message ?? status}`);

const matches = data.matches;
if (matches.length === 0) {
	fail(
		[
			"None of the accounts your login can see is a CE Tech Day lab account:",
			...accounts.map((a) => `  - ${a.name}`),
			"",
			'Run npx wrangler login, authorize your lab account ("<Your Name> - CE Tech Day"),',
			"then run npm run register again. Still stuck? Ask your facilitator.",
		].join("\n"),
	);
}

let chosen = matches[0];
if (matches.length === 1 && chosen) {
	const answer = await ask(
		`\nYou are ${chosen.name} (lab account ${chosen.accountId}). Is that right? [Y/n] `,
	);
	if (/^n/i.test(answer)) fail("Not you? Ask your facilitator before going further.");
} else {
	console.log("\nYour login can see more than one lab account. Which one is yours?");
	for (const [i, m] of matches.entries()) console.log(`  ${i + 1}. ${m.name}`);
	chosen = matches[Number(await ask("Number: ")) - 1];
	if (!chosen) fail("That isn't one of the numbers. Run npm run register again.");
}

const registered = await api<{ name?: string; message?: string }>("/api/register", {
	accountId: chosen.accountId,
});
if (registered.status !== 200)
	fail(`Registration failed: ${registered.data.message ?? registered.status}`);

saveRegistration({ accountId: chosen.accountId, name: chosen.name });
const pinned = pinAccount(chosen.accountId);

console.log(`\nRegistered: ${chosen.name}. You're on the board at ${LEADERBOARD_URL}`);
console.log(`Wrangler will use your lab account in this repo (${pinned.join(", ")}).`);
console.log("After each checkpoint's test passes, run: npm run checkpoint <number>\n");
