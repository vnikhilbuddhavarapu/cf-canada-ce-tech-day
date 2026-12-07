import { runInDurableObject } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { instanceFor } from "../../src/inbound/address";
import { firstDelivery } from "../../src/inbound/dedupe";
import type { InboundMessage } from "../../src/inbound/types";
import { InstanceNameSchema } from "../../src/shared/contracts";
import { uniqueName } from "../helpers";

// The two pieces every pipeline channel shares: who gets the message, and "seen it already?".

const message = (overrides: Partial<InboundMessage> = {}): InboundMessage => ({
	channel: "webhook",
	messageId: "m-1",
	from: "Dana.Ruiz@Example.com",
	to: "dana@example.com",
	text: "hello",
	receivedAt: 0,
	...overrides,
});

describe("bonus: addressing", () => {
	it("gives the same sender on the same channel the same agent, with a valid name", () => {
		const a = instanceFor(message());
		expect(InstanceNameSchema.safeParse(a).success).toBe(true);
		expect(instanceFor(message({ messageId: "m-2", text: "again" }))).toBe(a);
	});

	it("keeps channels and senders apart", () => {
		expect(instanceFor(message({ channel: "slack" }))).not.toBe(instanceFor(message()));
		expect(instanceFor(message({ from: "someone-else@example.com" }))).not.toBe(
			instanceFor(message()),
		);
	});

	it("never produces an invalid name, whatever the sender looks like", () => {
		for (const from of ["!!!", "a".repeat(200), "Ünïcödé@x.y", " "]) {
			expect(InstanceNameSchema.safeParse(instanceFor(message({ from }))).success, from).toBe(true);
		}
	});
});

describe("bonus: dedupe", () => {
	it("accepts the first delivery and ignores repeats of the same channel message id", async () => {
		const stub = env.Assistant.getByName(uniqueName("dedupe"));
		const results = await runInDurableObject(stub, (agent) => [
			firstDelivery(agent.inbox, message()),
			firstDelivery(agent.inbox, message()),
			firstDelivery(agent.inbox, message({ channel: "slack" })),
		]);
		expect(results).toEqual([true, false, true]);
	});
});
