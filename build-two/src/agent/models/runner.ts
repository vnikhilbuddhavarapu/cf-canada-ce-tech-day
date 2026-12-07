import type { GatewayConfig } from "./gateway";

// The one method of the Workers AI binding the triage models need. Tests pass a fake with
// the same shape, so routing logic is tested without calling (or paying for) a real model.
export type ModelRunner = {
	run(
		model: string,
		inputs: Record<string, unknown>,
		options: { gateway: GatewayConfig },
	): Promise<unknown>;
};
