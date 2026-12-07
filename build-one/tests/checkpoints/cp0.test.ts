import { createExecutionContext } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { createApp } from "../../src/app";
import { StaticLinkStore } from "../../src/store/static";
import { linkRequest } from "../helpers";

// CP0 is given, not built: it proves the Worker runs and the three hardcoded links redirect.
// It uses the static store directly so it keeps passing after you pick a real store.
const app = createApp({ store: () => new StaticLinkStore(), now: Date.now });

describe("cp0: hardcoded links", () => {
	it("redirects /cf to cloudflare.com", async () => {
		const res = await app.fetch(linkRequest("/cf"), env, createExecutionContext());
		expect(res.status).toBe(302);
		expect(res.headers.get("location")).toBe("https://www.cloudflare.com/");
	});

	it("answers 404 for a slug that isn't in the code", async () => {
		const res = await app.fetch(linkRequest("/not-in-code"), env);
		expect(res.status).toBe(404);
	});

	it("can't create links: the code is the only place they live", async () => {
		const res = await app.fetch(linkRequest("/api/links", { url: "https://example.com" }), env);
		expect(res.status).toBe(501);
	});
});
