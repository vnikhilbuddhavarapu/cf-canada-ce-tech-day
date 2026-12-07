import { describe, expect, it } from "vitest";
import { expiryFrom, generateSlug, isExpired, toLinkView } from "../../src/domain/links";
import { RESERVED_SLUGS, SLUG_PATTERN } from "../../src/shared/contracts";

describe("generateSlug", () => {
	it("makes valid, unreserved slugs without look-alike characters", () => {
		for (let i = 0; i < 500; i++) {
			const slug = generateSlug();
			expect(slug).toMatch(SLUG_PATTERN);
			expect(slug).not.toMatch(/[01oil]/);
			expect(RESERVED_SLUGS.has(slug)).toBe(false);
		}
	});

	it("rarely repeats", () => {
		const slugs = new Set(Array.from({ length: 1_000 }, generateSlug));
		expect(slugs.size).toBe(1_000);
	});
});

describe("expiry", () => {
	it("has no expiry unless days are given", () => {
		expect(expiryFrom(1_000, undefined)).toBeNull();
		expect(expiryFrom(1_000, 2)).toBe(1_000 + 2 * 24 * 60 * 60 * 1000);
	});

	it("treats the exact expiry moment as expired", () => {
		expect(isExpired({ expiresAt: null }, Date.now())).toBe(false);
		expect(isExpired({ expiresAt: 100 }, 99)).toBe(false);
		expect(isExpired({ expiresAt: 100 }, 100)).toBe(true);
	});
});

describe("toLinkView", () => {
	it("formats times as ISO strings and flags expiry", () => {
		const view = toLinkView(
			{ slug: "cf", url: "https://a.example/", createdAt: 0, expiresAt: 10, clicks: 3 },
			20,
		);
		expect(view).toEqual({
			slug: "cf",
			url: "https://a.example/",
			clicks: 3,
			createdAt: "1970-01-01T00:00:00.000Z",
			expiresAt: "1970-01-01T00:00:00.010Z",
			expired: true,
		});
	});
});
