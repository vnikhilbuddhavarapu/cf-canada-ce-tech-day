import { withSpan } from "../telemetry/spans";
import type { LinkStore, LinkWithClicks, StoredLink } from "./types";

// Wraps whichever store was chosen so every storage call shows up in traces as
// store.<kind>.<operation>, without tracing code inside the adapters themselves.
export class TracedLinkStore implements LinkStore {
	constructor(private readonly inner: LinkStore) {}

	get kind() {
		return this.inner.kind;
	}

	private span<T>(operation: string, slug: string | undefined, fn: () => Promise<T>) {
		return withSpan(`store.${this.inner.kind}.${operation}`, { "link.slug": slug }, fn);
	}

	create(link: StoredLink): Promise<void> {
		return this.span("create", link.slug, () => this.inner.create(link));
	}

	resolve(slug: string): Promise<StoredLink | null> {
		return this.span("resolve", slug, () => this.inner.resolve(slug));
	}

	list(): Promise<LinkWithClicks[]> {
		return this.span("list", undefined, () => this.inner.list());
	}

	recordClick(slug: string): Promise<void> {
		return this.span("recordClick", slug, () => this.inner.recordClick(slug));
	}

	stats(slug: string): Promise<LinkWithClicks | null> {
		return this.span("stats", slug, () => this.inner.stats(slug));
	}

	claim(link: StoredLink): Promise<boolean> {
		return this.span("claim", link.slug, () => this.inner.claim(link));
	}

	removeExpired(now: number): Promise<number> {
		return this.span("removeExpired", undefined, () => this.inner.removeExpired(now));
	}
}
