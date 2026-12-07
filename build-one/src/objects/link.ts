import { DurableObject } from "cloudflare:workers";
import type { LinkWithClicks, StoredLink } from "../store/types";

// One Durable Object per slug. It owns one link and its click counter in its own SQLite
// database, and handles one request at a time. That single-threadedness is what makes
// counting and claiming safe without locks.

export type Row = {
	slug: string;
	url: string;
	created_at: number;
	expires_at: number | null;
	clicks: number;
};

export class Link extends DurableObject<Env> {
	constructor(ctx: DurableObjectState, env: Env) {
		super(ctx, env);
		ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS link (
			slug TEXT PRIMARY KEY,
			url TEXT NOT NULL,
			created_at INTEGER NOT NULL,
			expires_at INTEGER,
			clicks INTEGER NOT NULL DEFAULT 0
		)`);
	}

	async save(link: StoredLink): Promise<void> {
		// EXERCISE CP1: Store this object's link.
		throw new Error("CP1 is not implemented yet: Link.save.");
	}

	read(): StoredLink | null {
		// EXERCISE CP1: Return this object's link, or null if it has none.
		throw new Error("CP1 is not implemented yet: Link.read.");
	}

	stats(): LinkWithClicks | null {
		// EXERCISE CP1: Return this object's link with its click count, or null.
		throw new Error("CP1 is not implemented yet: Link.stats.");
	}

	recordClick(): void {
		// EXERCISE CP2: Add one to this link's click count.
		throw new Error("CP2 is not implemented yet: Link.recordClick.");
	}

	async claim(link: StoredLink): Promise<boolean> {
		// EXERCISE CP3: Save the link only if this object doesn't have one yet.
		throw new Error("CP3 is not implemented yet: Link.claim.");
	}

	// An alarm is a durable timer owned by this object: it fires even if nobody visits again.
	private async scheduleExpiry(expiresAt: number | null): Promise<void> {
		// EXERCISE BONUS: Set an alarm for when the link expires.
	}

	// The alarm deletes the link for real. Before it fires, the expiry check on read hides it.
	override async alarm(): Promise<void> {
		// EXERCISE BONUS: Delete the link and drop it from the index.
	}
}
