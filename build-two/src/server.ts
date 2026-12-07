import { ThinkMessengerStateAgent } from "@cloudflare/think/messengers";
import { getAgentByName, routeAgentRequest } from "agents";
import { Assistant } from "./agent/assistant";
import { NotesReader } from "./agent/sandbox/notes-reader";
import { slackAdapter } from "./inbound/adapters/slack";
import { webhookAdapter } from "./inbound/adapters/webhook";
import { handleInbound } from "./inbound/pipeline";
import { InstanceNameSchema } from "./shared/contracts";

// The Durable Object class, the sandbox's notes capability, and Think's messenger state
// must all be exports of the entry module for the runtime to find them.
export { Assistant, NotesReader, ThinkMessengerStateAgent };

const AGENT_PATH = /^\/agents\/([^/]+)\/([^/]+)/;

// The Telegram messenger runs on one root agent; each Telegram chat then gets its own sub-agent.
const MESSENGER_INSTANCE = "messengers";

// Authentication belongs at the edge (Cloudflare Access). This boundary only rejects
// malformed instance names before they reach a Durable Object. A valid name is not a grant.
export function validateAgentPath(url: URL): Response | null {
	const match = AGENT_PATH.exec(url.pathname);
	if (!match) return null;
	const parsed = InstanceNameSchema.safeParse(decodeURIComponent(match[2] ?? ""));
	return parsed.success
		? null
		: Response.json(
				{ error: "invalid_instance", message: parsed.error.issues[0]?.message },
				{ status: 400 },
			);
}

export default {
	async fetch(request, env, ctx) {
		const url = new URL(request.url);
		const rejected = validateAgentPath(url);
		if (rejected) return rejected;

		if (request.method === "POST" && url.pathname === "/api/inbound/webhook") {
			return handleInbound(request, env, ctx, webhookAdapter);
		}
		if (request.method === "POST" && url.pathname === "/api/inbound/slack") {
			return handleInbound(request, env, ctx, slackAdapter());
		}
		if (url.pathname.startsWith("/messengers/")) {
			return (await getAgentByName(env.Assistant, MESSENGER_INSTANCE)).fetch(request);
		}
		return (await routeAgentRequest(request, env)) ?? new Response("Not found", { status: 404 });
	},

	async email(message, env) {
		// EXERCISE BONUS-EMAIL: Route inbound mail to the agent named by the recipient.
	},
} satisfies ExportedHandler<Env>;
