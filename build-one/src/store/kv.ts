import type { LinkStore, LinkWithClicks, StoredLink } from "./types";

// Workers KV: a global key-value store tuned for reads. Reads are served from cache near the
// visitor, but a write can take up to 60 seconds to show up everywhere, there is no atomic
// increment or compare-and-set, and one key accepts about one write per second.
// Great for redirects; wrong for counters and for "first one wins". AWS: DynamoDB global tables
// or S3 behind CloudFront.

export const linkKey = (slug: string) => `link:${slug}`;
export const clicksKey = (slug: string) => `clicks:${slug}`;

export class KvLinkStore implements LinkStore {
	readonly kind = "kv";

	constructor(private readonly kv: KVNamespace) {}

	async create(link: StoredLink): Promise<void> {
		// EXERCISE CP1: Save the link in KV under a key made from its slug.
		throw new Error("CP1 is not implemented yet: KvLinkStore.create.");
	}

	async resolve(slug: string): Promise<StoredLink | null> {
		// EXERCISE CP1: Read the link back by its key. Return null if it isn't there.
		throw new Error("CP1 is not implemented yet: KvLinkStore.resolve.");
	}

	async list(): Promise<LinkWithClicks[]> {
		// EXERCISE CP1: List the link keys, then read each link and its click count.
		throw new Error("CP1 is not implemented yet: KvLinkStore.list.");
	}

	async recordClick(slug: string): Promise<void> {
		// EXERCISE CP2: Count one click for this slug.
		throw new Error("CP2 is not implemented yet: KvLinkStore.recordClick.");
	}

	async stats(slug: string): Promise<LinkWithClicks | null> {
		// EXERCISE CP1: Return the link with its click count (0 if never clicked).
		throw new Error("CP1 is not implemented yet: KvLinkStore.stats.");
	}

	async claim(link: StoredLink): Promise<boolean> {
		// EXERCISE CP3: Save the link only if nobody owns the slug yet.
		throw new Error("CP3 is not implemented yet: KvLinkStore.claim.");
	}

	async removeExpired(): Promise<number> {
		// KV deletes expired keys by itself, so there is nothing to sweep.
		return 0;
	}
}

// KV forgets the key entirely once it expires: the data is deleted, not hidden.
// KV refuses expiries less than 60 seconds away, which is fine for links that live for days.
export function expiryOptions(expiresAt: number | null): KVNamespacePutOptions {
	// EXERCISE BONUS: Ask KV to delete the key when the link expires.
	return {};
}
