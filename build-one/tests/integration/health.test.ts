import { describe, expect, it } from "vitest";
import { HealthSchema } from "../../src/shared/contracts";
import { call } from "../helpers";

describe("worker", () => {
	it("answers the health check with the configured store", async () => {
		const res = await call("/api/health");
		expect(res.status).toBe(200);
		expect(HealthSchema.parse(await res.json()).ok).toBe(true);
	});
});
