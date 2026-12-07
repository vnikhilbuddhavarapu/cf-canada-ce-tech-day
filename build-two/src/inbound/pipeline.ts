import { getAgentByName } from "agents";
import { logError } from "../telemetry/log";
import { withSpan } from "../telemetry/spans";
import { instanceFor } from "./address";
import type { ChannelAdapter } from "./types";

const MAX_BODY_BYTES = 64 * 1024;

const json = (status: number, body: unknown) => Response.json(body, { status });

// One function for every channel: verify -> normalize -> address -> dedupe -> acknowledge,
// then do the slow work (a model turn, the reply) after the response has gone.
export function handleInbound(
	request: Request,
	env: Env,
	ctx: ExecutionContext,
	adapter: ChannelAdapter,
): Promise<Response> {
	return withSpan(`inbound.${adapter.channel}`, {}, async () => {
		const rawBody = await request.text();
		if (rawBody.length > MAX_BODY_BYTES) return json(413, { error: "too_large" });

		// Verify before parsing: an unverified request is rejected without reading its contents.
		const now = Date.now();
		if (!(await adapter.verify(request, rawBody, env, now))) {
			return json(401, { error: "invalid_signature" });
		}

		const normalized = adapter.normalize(rawBody, now);
		if (normalized.type === "respond") return Response.json(normalized.body);
		if (normalized.type === "ignore") return json(200, { ignored: true });

		const { message } = normalized;
		const agent = await getAgentByName(env.Assistant, instanceFor(message));
		const { duplicate } = await agent.acceptInbound(message);

		if (!duplicate) {
			// Channels retry slow responses, so acknowledge now and answer in the background.
			ctx.waitUntil(
				agent
					.respondToInbound(message)
					.then((text) =>
						adapter.reply(message, text, {
							env,
							recordReply: (to, body) => agent.recordOutbound(to, body, adapter.channel),
						}),
					)
					.catch((error) => logError("inbound.reply_failed", error, { channel: adapter.channel })),
			);
		}
		return json(200, { accepted: true, duplicate });
	});
}
