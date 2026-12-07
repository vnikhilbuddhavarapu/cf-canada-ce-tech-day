import { describe, expect, it } from "vitest";
import { runLiveContract } from "./live-contract";

const baseUrl = process.env.E2E_BASE_URL;

// Live tests need a deployed Worker, so they skip loudly instead of failing without one.
describe.skipIf(!baseUrl)("deployed shortener", () => {
	it("passes the live contract", async () => {
		const checks = await runLiveContract(baseUrl ?? "");
		expect(checks.filter((c) => !c.ok)).toEqual([]);
	});
});

if (!baseUrl) console.warn("E2E_BASE_URL is not set: skipping live tests.");
