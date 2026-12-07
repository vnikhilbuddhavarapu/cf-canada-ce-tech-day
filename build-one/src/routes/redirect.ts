import type { Hono } from "hono";
import { SlugSchema } from "../shared/contracts";
import { writeClickMetric } from "../telemetry/metrics";
import { withSpan } from "../telemetry/spans";
import { type AppEnv, type Clock, errorBody } from "./context";

export function registerRedirectRoute(app: Hono<AppEnv>, now: Clock) {
	app.get("/:slug", async (c) => {
		const slug = SlugSchema.safeParse(c.req.param("slug"));
		if (!slug.success) return c.json(errorBody("not_found", "No link with that slug."), 404);
		const store = c.get("store");

		return withSpan("link.resolve", { store: store.kind, "link.slug": slug.data }, async () => {
			const link = await store.resolve(slug.data);
			if (!link) return c.json(errorBody("not_found", "No link with that slug."), 404);
			// EXERCISE BONUS: Answer 410 Gone once the link has expired.

			// EXERCISE CP2: Count the click without making the visitor wait for the write.
			const country = c.req.raw.cf?.country;
			writeClickMetric(c.env.CLICKS, {
				slug: slug.data,
				store: store.kind,
				country: typeof country === "string" ? country : null,
			});
			return c.redirect(link.url, 302);
		});
	});
}
