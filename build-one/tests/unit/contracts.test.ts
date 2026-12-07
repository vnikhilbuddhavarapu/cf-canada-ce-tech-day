import { describe, expect, it } from "vitest";
import { CreateLinkInputSchema } from "../../src/shared/contracts";

const valid = (input: unknown) => CreateLinkInputSchema.safeParse(input).success;

describe("CreateLinkInputSchema", () => {
	it("accepts http and https URLs", () => {
		expect(valid({ url: "https://example.com/a?b=c" })).toBe(true);
		expect(valid({ url: "http://example.com" })).toBe(true);
	});

	it("rejects URLs that could run code or read files", () => {
		for (const url of [
			"javascript:alert(1)",
			"file:///etc/passwd",
			"data:text/html,hi",
			"example.com",
		]) {
			expect(valid({ url }), url).toBe(false);
		}
	});

	it("normalises custom slugs to lowercase and enforces the rules", () => {
		expect(CreateLinkInputSchema.parse({ url: "https://a.example", slug: "CeDay" }).slug).toBe(
			"ceday",
		);
		for (const slug of ["a", "-ab", "a b", "a".repeat(33), "api", "health"]) {
			expect(valid({ url: "https://a.example", slug }), slug).toBe(false);
		}
	});

	it("bounds expiresInDays and rejects unknown fields", () => {
		expect(valid({ url: "https://a.example", expiresInDays: 1 })).toBe(true);
		expect(valid({ url: "https://a.example", expiresInDays: 0 })).toBe(false);
		expect(valid({ url: "https://a.example", expiresInDays: 366 })).toBe(false);
		expect(valid({ url: "https://a.example", clicks: 999 })).toBe(false);
	});
});
