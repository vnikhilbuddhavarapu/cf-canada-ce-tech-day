import { describe, expect, it } from "vitest";
import { runLiveContract } from "../e2e/live-contract";

const baseUrl = process.env.E2E_BASE_URL;

// CP4 is only done when the shortener works on the internet, so this fails (not skips)
// until you deploy and say where.
describe("cp4: shipped to the edge", () => {
	it("has a deployed URL to check", () => {
		expect(
			baseUrl,
			"Run npm run deploy, then: E2E_BASE_URL=https://<your-worker>.workers.dev npm run test:cp4",
		).toMatch(/^https:\/\//);
	});

	it.runIf(baseUrl)("passes the live contract on the deployed Worker", async () => {
		const checks = await runLiveContract(baseUrl ?? "");
		for (const check of checks) expect(check.ok, `${check.name}: ${check.detail}`).toBe(true);
	});
});
