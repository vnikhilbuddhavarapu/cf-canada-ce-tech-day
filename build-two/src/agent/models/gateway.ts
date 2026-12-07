export class ModelConfigError extends Error {
	override name = "ModelConfigError";
}

// Which step of the work a model call is for. It lands on the AI Gateway log entry, so the
// gateway shows exactly which model handled which step, and what each step cost.
export type ModelStep = "chat" | "classify" | "extract" | "draft";

export type GatewayConfig = {
	id: string;
	metadata: { app: string; instance: string; step: ModelStep };
};

// Every model call goes through AI Gateway: one place for logs, caching, rate limits and
// spend. There is deliberately no direct fallback, so a missing id fails loudly instead of
// silently bypassing the gateway.
export function gatewayFor(env: Env, instance: string, step: ModelStep): GatewayConfig {
	const id = env.AI_GATEWAY_ID?.trim();
	if (!id) {
		throw new ModelConfigError(
			'AI_GATEWAY_ID is empty. Set it to "default" in wrangler.jsonc, or to your own gateway id in .dev.vars.',
		);
	}
	return { id, metadata: { app: "ce-day-agent", instance, step } };
}
