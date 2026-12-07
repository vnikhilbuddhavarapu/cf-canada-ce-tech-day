import { describe, expect, it } from "vitest";
import { describeCp3Contract } from "../contract/link-store.contract";
import { call, postJson, selectedStore, uniqueSlug } from "../helpers";

describeCp3Contract(selectedStore);

describe("cp3: custom slugs, and nobody can take one twice", () => {
	it("creates a link with a custom slug", async () => {
		const slug = uniqueSlug("custom");
		const res = await postJson("/api/links", { url: "https://example.com/mine", slug });
		expect(res.status).toBe(201);
		expect((await call(`/${slug}`)).headers.get("location")).toBe("https://example.com/mine");
	});

	it("answers 409 when the slug is already taken", async () => {
		const slug = uniqueSlug("dupe");
		await postJson("/api/links", { url: "https://example.com/first", slug });
		const second = await postJson("/api/links", { url: "https://example.com/second", slug });
		expect(second.status).toBe(409);
		expect((await call(`/${slug}`)).headers.get("location")).toBe("https://example.com/first");
	});

	// Three rooms racing at once, 20 people each. A race doesn't lose every time, so more
	// rounds make a broken claim show up reliably; a correct one passes every round.
	it("20 people claiming the same slug at once: one 201, nineteen 409", async () => {
		const rounds = await Promise.all(
			[1, 2, 3].map(async (round) => {
				const slug = uniqueSlug(`ceday${round}`);
				const responses = await Promise.all(
					Array.from({ length: 20 }, (_, i) =>
						postJson("/api/links", { url: `https://example.com/person-${i}`, slug }),
					),
				);
				return { slug, statuses: responses.map((res) => res.status) };
			}),
		);

		for (const { slug, statuses } of rounds) {
			expect(
				statuses.filter((s) => s === 201),
				slug,
			).toHaveLength(1);
			expect(
				statuses.filter((s) => s === 409),
				slug,
			).toHaveLength(19);
			const winner = statuses.indexOf(201);
			expect((await call(`/${slug}`)).headers.get("location")).toBe(
				`https://example.com/person-${winner}`,
			);
		}
	});

	it("rejects slugs that break the rules", async () => {
		for (const slug of ["api", "a", "Has Spaces", "-dash-first"]) {
			const res = await postJson("/api/links", { url: "https://example.com", slug });
			expect(res.status, slug).toBe(400);
		}
	});
});
