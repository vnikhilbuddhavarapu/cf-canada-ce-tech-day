import { describe, expect, it } from "vitest";
import { MissingBindingError, UnknownStoreError } from "../../src/store/errors";
import { selectStore } from "../../src/store/select";

describe("selectStore", () => {
	it("defaults to the static store", () => {
		expect(selectStore({}).kind).toBe("static");
	});

	it("names the missing binding and where to add it", () => {
		expect(() => selectStore({ STORE: "kv" })).toThrow(MissingBindingError);
		expect(() => selectStore({ STORE: "d1" })).toThrow(/LINKS_DB.*d1_databases/);
		expect(() => selectStore({ STORE: "do" })).toThrow(/LINK.*durable_objects/);
	});

	it("rejects a store it doesn't know", () => {
		expect(() => selectStore({ STORE: "localStorage" })).toThrow(UnknownStoreError);
	});
});
