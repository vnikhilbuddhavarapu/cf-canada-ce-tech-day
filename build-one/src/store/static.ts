import { StoreReadOnlyError } from "./errors";
import type { LinkStore, LinkWithClicks, StoredLink } from "./types";

// CP0. Links live in the code, so every Worker copy everywhere has them with no storage at all.
// The price: adding a link means editing code and redeploying. Config is not state.
// AWS equivalent: a routing table hardcoded in a Lambda function.

const CREATED_AT = Date.UTC(2026, 11, 9);

const LINKS: readonly StoredLink[] = [
	{ slug: "cf", url: "https://www.cloudflare.com/", createdAt: CREATED_AT, expiresAt: null },
	{
		slug: "docs",
		url: "https://developers.cloudflare.com/",
		createdAt: CREATED_AT,
		expiresAt: null,
	},
	{
		slug: "workers",
		url: "https://workers.cloudflare.com/",
		createdAt: CREATED_AT,
		expiresAt: null,
	},
];

export class StaticLinkStore implements LinkStore {
	readonly kind = "static";

	async create(): Promise<void> {
		throw new StoreReadOnlyError();
	}

	async resolve(slug: string): Promise<StoredLink | null> {
		return LINKS.find((link) => link.slug === slug) ?? null;
	}

	async list(): Promise<LinkWithClicks[]> {
		return LINKS.map((link) => ({ ...link, clicks: 0 }));
	}

	// Nowhere to write, so clicks simply aren't counted. Redirects keep working.
	async recordClick(): Promise<void> {}

	async stats(slug: string): Promise<LinkWithClicks | null> {
		const link = await this.resolve(slug);
		return link && { ...link, clicks: 0 };
	}

	async claim(): Promise<boolean> {
		throw new StoreReadOnlyError();
	}

	async removeExpired(): Promise<number> {
		return 0;
	}
}
