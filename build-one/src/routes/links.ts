import type { Hono } from "hono";
import { generateSlug, toLinkView } from "../domain/links";
import { CreateLinkInputSchema, SlugSchema } from "../shared/contracts";
import { log } from "../telemetry/log";
import { withSpan } from "../telemetry/spans";
import { type AppEnv, type Clock, errorBody } from "./context";

export function registerLinkRoutes(app: Hono<AppEnv>, now: Clock) {
	app.post("/api/links", async (c) => {
		// Untrusted input: parse and validate before anything touches storage.
		const parsed = CreateLinkInputSchema.safeParse(await c.req.json().catch(() => null));
		if (!parsed.success) {
			const message = parsed.error.issues[0]?.message ?? "Invalid request body.";
			return c.json(errorBody("invalid_input", message), 400);
		}
		const input = parsed.data;
		const store = c.get("store");
		const createdAt = now();
		// EXERCISE BONUS: Turn expiresInDays into an expiry time.
		const expiresAt = null;
		const link = { slug: input.slug ?? generateSlug(), url: input.url, createdAt, expiresAt };

		return withSpan("link.create", { store: store.kind, custom: Boolean(input.slug) }, async () => {
			if (input.slug) {
				// EXERCISE CP3: Claim the custom slug; answer 409 if someone already owns it.
				throw new Error(
					"Custom slugs come in CP3 and are not implemented yet. Leave the slug empty for now.",
				);
			} else {
				await store.create(link);
			}
			log("link.created", { slug: link.slug, store: store.kind, custom: Boolean(input.slug) });
			return c.json(toLinkView({ ...link, clicks: 0 }, createdAt), 201);
		});
	});

	app.get("/api/links", async (c) => {
		const links = await c.get("store").list();
		return c.json({ links: links.map((link) => toLinkView(link, now())) });
	});

	app.get("/api/links/:slug/stats", async (c) => {
		const slug = SlugSchema.safeParse(c.req.param("slug"));
		const link = slug.success ? await c.get("store").stats(slug.data) : null;
		if (!link) return c.json(errorBody("not_found", "No link with that slug."), 404);
		return c.json(toLinkView(link, now()));
	});
}
