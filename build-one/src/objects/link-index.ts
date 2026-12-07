import { DurableObject } from "cloudflare:workers";
import type { StoredLink } from "../store/types";

// Listing needs every slug in one place, and per-slug objects can't be enumerated cheaply.
// This index is written once when a link is created and read only by the list endpoint,
// never by a redirect, so it can't slow redirects down. All listing still goes through
// this one object, which is fine for a team's links and not for millions.

export class LinkIndex extends DurableObject<Env> {
	constructor(ctx: DurableObjectState, env: Env) {
		super(ctx, env);
		ctx.storage.sql.exec(
			"CREATE TABLE IF NOT EXISTS entries (slug TEXT PRIMARY KEY, created_at INTEGER NOT NULL)",
		);
	}

	add(link: StoredLink): void {
		// EXERCISE CP1: Remember this slug for listing.
		throw new Error("CP1 is not implemented yet: LinkIndex.add.");
	}

	slugs(limit = 100): string[] {
		// EXERCISE CP1: Return the newest slugs.
		throw new Error("CP1 is not implemented yet: LinkIndex.slugs.");
	}

	remove(slug: string): void {
		// EXERCISE BONUS: Forget a slug whose link has expired.
	}
}
