import { createAI } from "agents/models/ai-sdk";
import type { LanguageModel } from "ai";
import { type ModelId, ModelIdSchema } from "../../shared/contracts";
import { gatewayFor, type ModelStep } from "./gateway";

// The general-purpose model: holds the conversation, decides which tool to call, and
// drafts replies. The most capable and the most expensive per token, so it isn't used
// for steps a smaller, specialised model can do (see clef.ts and clairic.ts).
export function chatModel(
	env: Env,
	modelId: ModelId,
	instance: string,
	step: ModelStep = "chat",
): LanguageModel {
	const { id, metadata } = gatewayFor(env, instance, step);
	return createAI({ binding: env.AI, id, metadata })(ModelIdSchema.parse(modelId));
}
