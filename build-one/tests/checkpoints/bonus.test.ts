import { createExecutionContext, runDurableObjectAlarm } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { createApp } from "../../src/app";
import { LinkViewSchema } from "../../src/shared/contracts";
import { selectStore } from "../../src/store/select";
import { describeBonusContract } from "../contract/link-store.contract";
import { linkRequest, newLink, selectedStore, storeBindings, uniqueSlug } from "../helpers";

const DAY_MS = 24 * 60 * 60 * 1000;
const kind = selectedStore().kind;

describeBonusContract(selectedStore);

describe("bonus: links can expire", () => {
	it("answers 410 Gone once a link has expired", async () => {
		// A fake clock: tests move time forward instead of waiting a day.
		let now = Date.now();
		const app = createApp({ store: selectStore, now: () => now });
		const ctx = createExecutionContext();

		const created = await app.fetch(
			linkRequest("/api/links", { url: "https://example.com/soon", expiresInDays: 1 }),
			env,
			ctx,
		);
		expect(created.status).toBe(201);
		const link = LinkViewSchema.parse(await created.json());
		expect(link.expiresAt).not.toBeNull();

		expect((await app.fetch(linkRequest(`/${link.slug}`), env, ctx)).status).toBe(302);
		now += 2 * DAY_MS;
		expect((await app.fetch(linkRequest(`/${link.slug}`), env, ctx)).status).toBe(410);
	});
});

// How each store actually gets rid of expired data. Only the selected store's test runs.
describe(`bonus: ${kind} cleans up expired links`, () => {
	it.runIf(kind === "kv")("kv: asks KV to delete the key at expiry", async () => {
		const expiresAt = Date.now() + DAY_MS;
		const link = newLink(uniqueSlug("kvttl"), { expiresAt });
		await selectedStore().create(link);
		const kv = storeBindings().LINKS_KV;
		const { keys } = (await kv?.list({ prefix: `link:${link.slug}` })) ?? { keys: [] };
		expect(keys[0]?.expiration).toBe(Math.ceil(expiresAt / 1000));
	});

	it.runIf(kind === "d1")("d1: the cron cleanup deletes expired rows", async () => {
		const link = newLink(uniqueSlug("d1old"), { expiresAt: Date.now() - 1_000 });
		const store = selectedStore();
		await store.create(link);
		expect(await store.removeExpired(Date.now())).toBeGreaterThanOrEqual(1);
		expect(await store.resolve(link.slug)).toBeNull();
	});

	it.runIf(kind === "do")("do: the link's alarm deletes it", async () => {
		const link = newLink(uniqueSlug("doalarm"), { expiresAt: Date.now() + 60_000 });
		const store = selectedStore();
		await store.create(link);
		const links = storeBindings().LINK;
		if (!links) throw new Error("STORE is do but there is no LINK binding.");
		expect(await runDurableObjectAlarm(links.get(links.idFromName(link.slug)))).toBe(true);
		expect(await store.resolve(link.slug)).toBeNull();
		expect((await store.list()).map((l) => l.slug)).not.toContain(link.slug);
	});
});
