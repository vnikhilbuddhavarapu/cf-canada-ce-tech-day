import { createExecutionContext, waitOnExecutionContext } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { createApp } from "../../src/app";
import worker from "../../src/index";
import { LinkViewSchema } from "../../src/shared/contracts";
import { describeCp2Contract } from "../contract/link-store.contract";
import {
	deferred,
	linkRequest,
	newLink,
	selectedStore,
	sleep,
	uniqueSlug,
	withOverrides,
} from "../helpers";

describeCp2Contract(selectedStore);

describe("cp2: exact live click counts, fast redirects", () => {
	it("counts 100 concurrent redirects as exactly 100 clicks", async () => {
		const slug = uniqueSlug("burst");
		await selectedStore().create(newLink(slug));

		const ctx = createExecutionContext();
		const responses = await Promise.all(
			Array.from({ length: 100 }, () => worker.fetch(linkRequest(`/${slug}`), env, ctx)),
		);
		expect(responses.every((res) => res.status === 302)).toBe(true);
		// Counting happens after the redirects; wait for that background work to finish.
		await waitOnExecutionContext(ctx);

		const stats = await worker.fetch(linkRequest(`/api/links/${slug}/stats`), env, ctx);
		expect(LinkViewSchema.parse(await stats.json()).clicks).toBe(100);
	});

	it("sends the redirect before the click is counted", async () => {
		const slug = uniqueSlug("slow");
		const real = selectedStore();
		await real.create(newLink(slug));

		// A store whose click write is stuck until we release it: like a slow database.
		const gate = deferred();
		let countingStarted = false;
		const slowStore = withOverrides(real, {
			recordClick: async (s) => {
				countingStarted = true;
				await gate.promise;
				await real.recordClick(s);
			},
		});
		const app = createApp({ store: () => slowStore, now: Date.now });

		const ctx = createExecutionContext();
		const outcome = await Promise.race([
			app.fetch(linkRequest(`/${slug}`), env, ctx),
			sleep(2_000).then(() => "redirect waited for the click write" as const),
		]);
		expect(outcome).not.toBe("redirect waited for the click write");
		expect(outcome instanceof Response && outcome.status).toBe(302);
		expect(countingStarted).toBe(true);

		gate.release();
		await waitOnExecutionContext(ctx);
		expect(await real.stats(slug)).toMatchObject({ clicks: 1 });
	});
});
