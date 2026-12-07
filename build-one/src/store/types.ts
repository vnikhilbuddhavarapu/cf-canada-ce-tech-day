// The port in "ports and adapters": routes only ever see this interface, so swapping KV for
// D1 or a Durable Object is a config change, and the same contract tests judge every choice.

export const STORE_KINDS = ["static", "kv", "d1", "do"] as const;
export type StoreKind = (typeof STORE_KINDS)[number];

export type StoredLink = {
	slug: string;
	url: string;
	createdAt: number;
	expiresAt: number | null;
};

export type LinkWithClicks = StoredLink & { clicks: number };

export interface LinkStore {
	readonly kind: StoreKind;
	/** CP1: save a link under a freshly generated slug. */
	create(link: StoredLink): Promise<void>;
	/** CP1: the link for a slug, or null. Expiry is judged by the caller. */
	resolve(slug: string): Promise<StoredLink | null>;
	/** CP1: recent links with their click counts, newest first. */
	list(): Promise<LinkWithClicks[]>;
	/** CP2: count one click. Runs after the redirect has been sent. */
	recordClick(slug: string): Promise<void>;
	/** CP2: one link with its click count, or null. */
	stats(slug: string): Promise<LinkWithClicks | null>;
	/** CP3: save the link only if nobody owns the slug yet. True means we won. */
	claim(link: StoredLink): Promise<boolean>;
	/** Bonus: delete expired links. Returns how many were removed. */
	removeExpired(now: number): Promise<number>;
}
