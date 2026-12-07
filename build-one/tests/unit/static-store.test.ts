import { describe, expect, it } from "vitest";
import { StoreReadOnlyError } from "../../src/store/errors";
import { StaticLinkStore } from "../../src/store/static";

describe("StaticLinkStore", () => {
	const store = new StaticLinkStore();

	it("knows the three hardcoded links", async () => {
		expect((await store.list()).map((l) => l.slug)).toEqual(["cf", "docs", "workers"]);
		expect(await store.resolve("docs")).toMatchObject({
			url: "https://developers.cloudflare.com/",
		});
		expect(await store.resolve("other")).toBeNull();
	});

	it("refuses to create links, with a message that points to CP1", async () => {
		await expect(store.create()).rejects.toThrow(StoreReadOnlyError);
		await expect(store.claim()).rejects.toThrow(/CP1/);
	});

	it("doesn't count clicks, and doesn't fail the redirect either", async () => {
		await store.recordClick();
		expect(await store.stats("cf")).toMatchObject({ clicks: 0 });
	});
});
