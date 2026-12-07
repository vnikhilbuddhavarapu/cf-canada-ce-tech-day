import type { Link } from "../objects/link";
import type { LinkIndex } from "../objects/link-index";
import type { LinkStore, LinkWithClicks, StoredLink } from "./types";

// Durable Objects, one per slug. Each link and its counter live in their own single-threaded
// object, so claims and clicks on one link are serialized while different links never wait on
// each other: throughput grows with the number of links. Limits: one hot link is still capped at
// roughly 1,000 requests a second, and listing goes through one LinkIndex object.
// AWS: no direct match; closest is a DynamoDB item with conditional writes, or an actor framework.

export class DurableObjectLinkStore implements LinkStore {
	readonly kind = "do";

	constructor(
		private readonly links: DurableObjectNamespace<Link>,
		private readonly index: DurableObjectNamespace<LinkIndex>,
	) {}

	// The slug is the object's name, so every request for "ceday" reaches the same object.
	private link(slug: string) {
		return this.links.get(this.links.idFromName(slug));
	}

	private listing() {
		return this.index.get(this.index.idFromName("all"));
	}

	async create(link: StoredLink): Promise<void> {
		// EXERCISE CP1: Save the link in its own object, then add it to the index.
		throw new Error("CP1 is not implemented yet: DurableObjectLinkStore.create.");
	}

	async resolve(slug: string): Promise<StoredLink | null> {
		// EXERCISE CP1: Ask the slug's object for its link.
		throw new Error("CP1 is not implemented yet: DurableObjectLinkStore.resolve.");
	}

	async list(): Promise<LinkWithClicks[]> {
		// EXERCISE CP1: Read the slugs from the index, then ask each link object for its stats.
		throw new Error("CP1 is not implemented yet: DurableObjectLinkStore.list.");
	}

	async recordClick(slug: string): Promise<void> {
		// EXERCISE CP2: Ask the slug's object to count one click.
		throw new Error("CP2 is not implemented yet: DurableObjectLinkStore.recordClick.");
	}

	async stats(slug: string): Promise<LinkWithClicks | null> {
		// EXERCISE CP1: Ask the slug's object for its link and click count.
		throw new Error("CP1 is not implemented yet: DurableObjectLinkStore.stats.");
	}

	async claim(link: StoredLink): Promise<boolean> {
		// EXERCISE CP3: Let the slug's object decide; index the link only if we won.
		throw new Error("CP3 is not implemented yet: DurableObjectLinkStore.claim.");
	}

	async removeExpired(): Promise<number> {
		// Each link object deletes itself with an alarm, so there is nothing to sweep.
		return 0;
	}
}
