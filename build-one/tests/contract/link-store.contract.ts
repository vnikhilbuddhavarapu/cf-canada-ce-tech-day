import { evictAllDurableObjects } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import type { LinkStore } from "../../src/store/types";
import { newLink, uniqueSlug } from "../helpers";

// The same promises, checked against whichever store is plugged in. A store passes a
// checkpoint by behaving correctly, not by being written a particular way.

export type MakeStore = () => LinkStore;

export function describeCp1Contract(makeStore: MakeStore) {
	describe("contract cp1: links are shared and durable", () => {
		it("resolves a link after it is created", async () => {
			const link = newLink(uniqueSlug("cp1"));
			await makeStore().create(link);
			expect(await makeStore().resolve(link.slug)).toMatchObject({
				slug: link.slug,
				url: link.url,
			});
		});

		it("returns null for a slug nobody created", async () => {
			expect(await makeStore().resolve(uniqueSlug("nobody"))).toBeNull();
		});

		it("still has the link after the Worker and its objects restart", async () => {
			const link = newLink(uniqueSlug("restart"));
			await makeStore().create(link);
			await evictAllDurableObjects();
			expect(await makeStore().resolve(link.slug)).toMatchObject({ url: link.url });
		});

		it("lists created links with a click count", async () => {
			const link = newLink(uniqueSlug("list"));
			await makeStore().create(link);
			const listed = await makeStore().list();
			expect(listed.find((l) => l.slug === link.slug)).toMatchObject({ url: link.url, clicks: 0 });
		});
	});
}

export function describeCp2Contract(makeStore: MakeStore) {
	describe("contract cp2: exact click counts", () => {
		it("starts a new link at zero clicks", async () => {
			const link = newLink(uniqueSlug("zero"));
			await makeStore().create(link);
			expect(await makeStore().stats(link.slug)).toMatchObject({ clicks: 0 });
		});

		it("counts 100 concurrent clicks as exactly 100", async () => {
			const link = newLink(uniqueSlug("clicks"));
			const store = makeStore();
			await store.create(link);
			await Promise.all(Array.from({ length: 100 }, () => store.recordClick(link.slug)));
			expect(await makeStore().stats(link.slug)).toMatchObject({ clicks: 100 });
		});
	});
}

export function describeCp3Contract(makeStore: MakeStore) {
	describe("contract cp3: a slug has exactly one owner", () => {
		it("claims a free slug", async () => {
			const link = newLink(uniqueSlug("free"));
			expect(await makeStore().claim(link)).toBe(true);
			expect(await makeStore().resolve(link.slug)).toMatchObject({ url: link.url });
		});

		it("refuses a slug that is already taken and keeps the original", async () => {
			const slug = uniqueSlug("taken");
			await makeStore().claim(newLink(slug, { url: "https://example.com/first" }));
			expect(await makeStore().claim(newLink(slug, { url: "https://example.com/second" }))).toBe(
				false,
			);
			expect(await makeStore().resolve(slug)).toMatchObject({ url: "https://example.com/first" });
		});

		it("lets exactly one of 20 concurrent claims win, and keeps the winner's URL", async () => {
			const slug = uniqueSlug("race");
			const store = makeStore();
			const claims = Array.from({ length: 20 }, (_, i) =>
				newLink(slug, { url: `https://example.com/claimant-${i}` }),
			);
			const results = await Promise.all(claims.map((link) => store.claim(link)));
			expect(results.filter(Boolean)).toHaveLength(1);
			const winner = claims[results.indexOf(true)];
			expect(await makeStore().resolve(slug)).toMatchObject({ url: winner?.url });
		});
	});
}

export function describeBonusContract(makeStore: MakeStore) {
	describe("contract bonus: links can expire", () => {
		it("stores the expiry time with the link", async () => {
			const expiresAt = Date.now() + 24 * 60 * 60 * 1000;
			const link = newLink(uniqueSlug("expiry"), { expiresAt });
			await makeStore().create(link);
			expect(await makeStore().resolve(link.slug)).toMatchObject({ expiresAt });
		});
	});
}
