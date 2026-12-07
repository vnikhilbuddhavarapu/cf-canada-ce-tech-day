import { runInDurableObject } from "cloudflare:test";
import { exports } from "cloudflare:workers";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { startedAgent } from "../helpers";

// Think's built-in messenger owns this route and the secret check. We test the behaviour we
// rely on: the channel is configured only from secrets, and a request without the right
// secret is turned away. Telegram's API is stubbed (the test Worker shares this isolate),
// so nothing reaches Telegram. Full delivery is checked by hand (see the bonus doc).
const realFetch = globalThis.fetch;
beforeAll(() => {
	vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
		const url = input instanceof Request ? input.url : String(input);
		if (!url.startsWith("https://api.telegram.org/")) return realFetch(input, init);
		const result = url.endsWith("/getMe")
			? { id: 1, is_bot: true, first_name: "CE Day", username: "ce_day_agent_bot" }
			: true;
		return Response.json({ ok: true, result });
	});
});
afterAll(() => {
	vi.restoreAllMocks();
});

const post = (headers: Record<string, string>) =>
	exports.default.fetch("http://example.com/messengers/telegram/webhook", {
		method: "POST",
		headers: { "content-type": "application/json", ...headers },
		body: JSON.stringify({ update_id: 1 }),
	});

describe("bonus-telegram: the Telegram channel", () => {
	it("is configured from secrets, with webhook secret verification on", async () => {
		const stub = await startedAgent("tg");
		const messengers = await runInDurableObject(stub, (agent) => agent.getMessengers());
		expect(Object.keys(messengers)).toEqual(["telegram"]);
	});

	// The first request starts the messenger runtime, which is slow in the test pool.
	it("rejects a request with a wrong secret token", { timeout: 30_000 }, async () => {
		const res = await post({ "x-telegram-bot-api-secret-token": "wrong-not-a-real-secret" });
		expect(res.status).toBeGreaterThanOrEqual(400);
	});

	it("rejects a request without Telegram's secret token", { timeout: 30_000 }, async () => {
		expect((await post({})).status).toBeGreaterThanOrEqual(400);
	});
});
