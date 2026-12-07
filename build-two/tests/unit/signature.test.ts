import { describe, expect, it } from "vitest";
import { hmacSha256Hex, isFresh, timingSafeEqual } from "../../src/inbound/signature";

describe("webhook signatures", () => {
	it("computes the standard HMAC-SHA256 test vector", async () => {
		// RFC 4231 test case 2.
		expect(await hmacSha256Hex("Jefe", "what do ya want for nothing?")).toBe(
			"5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843",
		);
	});

	it("compares signatures without short-circuiting on length or content", () => {
		expect(timingSafeEqual("abc", "abc")).toBe(true);
		expect(timingSafeEqual("abc", "abd")).toBe(false);
		expect(timingSafeEqual("abc", "abcd")).toBe(false);
	});

	it("accepts timestamps within five minutes and rejects the rest", () => {
		const now = 1_800_000_000_000;
		expect(isFresh(String(now / 1000 - 60), now)).toBe(true);
		expect(isFresh(String(now / 1000 - 600), now)).toBe(false);
		expect(isFresh("not-a-number", now)).toBe(false);
		expect(isFresh(null, now)).toBe(false);
	});
});
