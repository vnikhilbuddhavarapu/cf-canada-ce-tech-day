import { Hono } from "hono";
import { type AppEnv, type Clock, errorBody } from "./routes/context";
import { registerLinkRoutes } from "./routes/links";
import { registerRedirectRoute } from "./routes/redirect";
import { UserFacingError } from "./store/errors";
import type { LinkStore } from "./store/types";
import { logError } from "./telemetry/log";

export type AppDeps = {
	store: (env: Env) => LinkStore;
	now: Clock;
};

// Stub messages from unfinished exercises are meant for the attendee, so they're shown.
const NOT_IMPLEMENTED = /not implemented yet/;

// Hono gives us an Express-style route table. It's optional: underneath, a Worker is
// one fetch(request, env, ctx) function, and any router (or none) would do.
export function createApp(deps: AppDeps) {
	const app = new Hono<AppEnv>();

	app.use(async (c, next) => {
		c.set("store", deps.store(c.env));
		await next();
	});

	app.get("/api/health", (c) => c.json({ ok: true as const, store: c.get("store").kind }));
	registerLinkRoutes(app, deps.now);
	registerRedirectRoute(app, deps.now);

	app.notFound((c) => c.json(errorBody("not_found", "No such route."), 404));

	app.onError((error, c) => {
		logError("request.failed", error, { path: c.req.path });
		if (error instanceof UserFacingError) {
			return c.json(errorBody(error.code, error.message), error.status);
		}
		if (NOT_IMPLEMENTED.test(error.message)) {
			return c.json(errorBody("not_implemented", error.message), 501);
		}
		return c.json(errorBody("internal_error", "Something went wrong. Check the Worker logs."), 500);
	});

	return app;
}
