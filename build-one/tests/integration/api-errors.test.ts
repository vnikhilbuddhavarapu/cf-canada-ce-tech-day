import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { createApp } from "../../src/app";
import { ErrorBodySchema } from "../../src/shared/contracts";
import { selectStore } from "../../src/store/select";
import { StaticLinkStore } from "../../src/store/static";
import { linkRequest, withOverrides } from "../helpers";

// Uses the static store so these pass whatever store is configured, including in the starter.
const staticApp = createApp({ store: () => new StaticLinkStore(), now: Date.now });
const errorOf = async (res: Response) => ErrorBodySchema.parse(await res.json());

describe("API boundary", () => {
	it("rejects a body that isn't JSON", async () => {
		const res = await staticApp.fetch(
			new Request("http://example.com/api/links", { method: "POST", body: "not json" }),
			env,
		);
		expect(res.status).toBe(400);
		expect((await errorOf(res)).error).toBe("invalid_input");
	});

	it("rejects a URL that isn't http(s) before touching storage", async () => {
		const res = await staticApp.fetch(
			linkRequest("/api/links", { url: "javascript:alert(1)" }),
			env,
		);
		expect(res.status).toBe(400);
	});

	it("answers 404 for reserved, invalid and unknown slugs", async () => {
		for (const path of ["/api", "/x", "/nope-not-here", "/api/links/nope-not-here/stats"]) {
			expect((await staticApp.fetch(linkRequest(path), env)).status, path).toBe(404);
		}
	});

	it("shows unfinished-exercise messages, so attendees know what's missing", async () => {
		const unfinished = withOverrides(new StaticLinkStore(), {
			list: () => Promise.reject(new Error("CP1 is not implemented yet: KvLinkStore.list.")),
		});
		const app = createApp({ store: () => unfinished, now: Date.now });
		const res = await app.fetch(linkRequest("/api/links"), env);
		expect(res.status).toBe(501);
		expect((await errorOf(res)).message).toContain("KvLinkStore.list");
	});

	it("explains a missing binding instead of crashing", async () => {
		const app = createApp({ store: () => selectStore({ STORE: "kv" }), now: Date.now });
		const res = await app.fetch(linkRequest("/api/health"), env);
		expect(res.status).toBe(500);
		expect((await errorOf(res)).message).toMatch(/LINKS_KV/);
	});

	it("hides unexpected errors behind a generic message", async () => {
		const broken = withOverrides(new StaticLinkStore(), {
			list: () => Promise.reject(new Error("connection string postgres://secret")),
		});
		const app = createApp({ store: () => broken, now: Date.now });
		const res = await app.fetch(linkRequest("/api/links"), env);
		expect(res.status).toBe(500);
		expect((await errorOf(res)).message).not.toContain("secret");
	});
});
