import type { Context } from "hono";
import type { ErrorBody } from "../shared/contracts";
import type { LinkStore } from "../store/types";

// What every route can rely on: the Worker's bindings, and the store picked for this request.
export type AppEnv = { Bindings: Env; Variables: { store: LinkStore } };
export type AppContext = Context<AppEnv>;

// Injected so tests can move time forward instead of waiting days for a link to expire.
export type Clock = () => number;

export const errorBody = (error: string, message: string): ErrorBody => ({ error, message });
