import { evictAllDurableObjects } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { LinkListSchema, LinkViewSchema } from "../../src/shared/contracts";
import { describeCp1Contract } from "../contract/link-store.contract";
import { call, postJson, selectedStore } from "../helpers";

describeCp1Contract(selectedStore);

describe("cp1: anyone can create a link and anyone can use it", () => {
	it("creates a link over the API and redirects to it", async () => {
		const created = await postJson("/api/links", { url: "https://example.com/team" });
		expect(created.status).toBe(201);
		const link = LinkViewSchema.parse(await created.json());

		const redirect = await call(`/${link.slug}`);
		expect(redirect.status).toBe(302);
		expect(redirect.headers.get("location")).toBe("https://example.com/team");
	});

	it("still redirects after a restart", async () => {
		const link = LinkViewSchema.parse(
			await (await postJson("/api/links", { url: "https://example.com/durable" })).json(),
		);
		await evictAllDurableObjects();
		expect((await call(`/${link.slug}`)).headers.get("location")).toBe(
			"https://example.com/durable",
		);
	});

	it("lists the new link", async () => {
		const link = LinkViewSchema.parse(
			await (await postJson("/api/links", { url: "https://example.com/listed" })).json(),
		);
		const { links } = LinkListSchema.parse(await (await call("/api/links")).json());
		expect(links.map((l) => l.slug)).toContain(link.slug);
	});
});
