import { afterEach, describe, expect, it, vi } from "vitest";
import { log, logError } from "../../src/telemetry/log";

describe("log", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("writes one JSON line with the event name and fields", () => {
		const spy = vi.spyOn(console, "log").mockImplementation(() => {});
		log("link.created", { slug: "cf", store: "d1" });
		expect(spy).toHaveBeenCalledOnce();
		expect(JSON.parse(String(spy.mock.calls[0]?.[0]))).toEqual({
			level: "info",
			event: "link.created",
			slug: "cf",
			store: "d1",
		});
	});

	it("logs only the error message, not the stack", () => {
		const spy = vi.spyOn(console, "error").mockImplementation(() => {});
		logError("store.failed", new Error("boom"), { store: "kv" });
		const line = JSON.parse(String(spy.mock.calls[0]?.[0]));
		expect(line).toEqual({ level: "error", event: "store.failed", error: "boom", store: "kv" });
	});
});
