import type { LinkStore, LinkWithClicks, StoredLink } from "./types";

// D1: SQLite as a service. One primary database with strongly consistent writes and real SQL,
// so atomic UPDATEs and UNIQUE constraints come for free. The cost: every write travels to the
// primary's location, so writes from far away are slower than KV reads. AWS: Aurora Serverless / RDS.
// Table: migrations/0001_links.sql.

type Row = {
	slug: string;
	url: string;
	created_at: number;
	expires_at: number | null;
	clicks: number;
};

export const toLink = (row: Row): LinkWithClicks => ({
	slug: row.slug,
	url: row.url,
	createdAt: row.created_at,
	expiresAt: row.expires_at,
	clicks: row.clicks,
});

export class D1LinkStore implements LinkStore {
	readonly kind = "d1";

	constructor(private readonly db: D1Database) {}

	async create(link: StoredLink): Promise<void> {
		// EXERCISE CP1: Insert the link into the links table.
		throw new Error("CP1 is not implemented yet: D1LinkStore.create.");
	}

	async resolve(slug: string): Promise<StoredLink | null> {
		// EXERCISE CP1: Select the link by slug. Return null if there's no row.
		throw new Error("CP1 is not implemented yet: D1LinkStore.resolve.");
	}

	async list(): Promise<LinkWithClicks[]> {
		// EXERCISE CP1: Select the newest links with their click counts.
		throw new Error("CP1 is not implemented yet: D1LinkStore.list.");
	}

	async recordClick(slug: string): Promise<void> {
		// EXERCISE CP2: Count one click for this slug.
		throw new Error("CP2 is not implemented yet: D1LinkStore.recordClick.");
	}

	async stats(slug: string): Promise<LinkWithClicks | null> {
		// EXERCISE CP1: Select one link with its click count, or null.
		throw new Error("CP1 is not implemented yet: D1LinkStore.stats.");
	}

	async claim(link: StoredLink): Promise<boolean> {
		// EXERCISE CP3: Save the link only if nobody owns the slug yet.
		throw new Error("CP3 is not implemented yet: D1LinkStore.claim.");
	}

	// Called hourly by the Cron Trigger. Until it runs, expired rows still exist and are
	// only hidden by the expiry check on read: D1 hides first, then deletes.
	async removeExpired(now: number): Promise<number> {
		// EXERCISE BONUS: Delete every link whose expiry has passed.
		return 0;
	}
}
