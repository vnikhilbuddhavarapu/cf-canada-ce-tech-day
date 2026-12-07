import { env, exports } from "cloudflare:workers";
import { type StoreBindings, selectStore } from "../src/store/select";
import type { LinkStore, StoredLink } from "../src/store/types";

let counter = 0;

/** A slug no other test uses, so tests never share data. */
export const uniqueSlug = (prefix: string) =>
	`${prefix}-${Date.now().toString(36)}-${(counter++).toString(36)}`;

export const newLink = (slug: string, overrides: Partial<StoredLink> = {}): StoredLink => ({
	slug,
	url: `https://example.com/${slug}`,
	createdAt: Date.now(),
	expiresAt: null,
	...overrides,
});

/** The store this Worker is configured to use (STORE in wrangler.jsonc, or the STORE env override). */
export const selectedStore = (): LinkStore => selectStore(env);

/** Bindings typed as optional, so tests compile whichever bindings the attendee added. */
export const storeBindings = (): StoreBindings => env;

/** Calls the Worker the way a browser would. Redirects are returned, not followed. */
export function call(path: string, init: RequestInit = {}) {
	return exports.default.fetch(`http://example.com${path}`, { redirect: "manual", ...init });
}

export function postJson(path: string, body: unknown) {
	return call(path, {
		method: "POST",
		headers: { "content-type": "application/json" },
		body: JSON.stringify(body),
	});
}

export const linkRequest = (path: string, body?: unknown) =>
	body === undefined
		? new Request(`http://example.com${path}`)
		: new Request(`http://example.com${path}`, {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify(body),
			});

/** Delegates to `inner`, replacing only the methods in `overrides`. */
export function withOverrides(inner: LinkStore, overrides: Partial<LinkStore>): LinkStore {
	return {
		kind: inner.kind,
		create: (link) => inner.create(link),
		resolve: (slug) => inner.resolve(slug),
		list: () => inner.list(),
		recordClick: (slug) => inner.recordClick(slug),
		stats: (slug) => inner.stats(slug),
		claim: (link) => inner.claim(link),
		removeExpired: (now) => inner.removeExpired(now),
		...overrides,
	};
}

export function deferred() {
	let release = () => {};
	const promise = new Promise<void>((resolve) => {
		release = resolve;
	});
	return { promise, release };
}

export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
