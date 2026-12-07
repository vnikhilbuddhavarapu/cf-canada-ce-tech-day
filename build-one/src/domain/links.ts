import { type LinkView, RESERVED_SLUGS } from "../shared/contracts";
import type { LinkWithClicks } from "../store/types";

// No 0/o, 1/l/i: people retype short links from slides and chat.
const SLUG_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
const GENERATED_SLUG_LENGTH = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

// 31^7 is about 27 billion slugs, so a collision is not a realistic concern at workshop scale.
// Custom slugs (CP3) are different: people pick the same word on purpose.
export function generateSlug(): string {
	for (;;) {
		const bytes = crypto.getRandomValues(new Uint8Array(GENERATED_SLUG_LENGTH));
		const slug = Array.from(bytes, (b) => SLUG_ALPHABET[b % SLUG_ALPHABET.length]).join("");
		if (!RESERVED_SLUGS.has(slug)) return slug;
	}
}

export function expiryFrom(now: number, days: number | undefined): number | null {
	return days === undefined ? null : now + days * DAY_MS;
}

// Judged on every read, so an expired link stops working on time no matter how
// (or whether) the store cleans up. Cleanup is housekeeping, not correctness.
export function isExpired(link: { expiresAt: number | null }, now: number): boolean {
	return link.expiresAt !== null && link.expiresAt <= now;
}

export function toLinkView(link: LinkWithClicks, now: number): LinkView {
	return {
		slug: link.slug,
		url: link.url,
		clicks: link.clicks,
		createdAt: new Date(link.createdAt).toISOString(),
		expiresAt: link.expiresAt === null ? null : new Date(link.expiresAt).toISOString(),
		expired: isExpired(link, now),
	};
}
