import { writeRoutingMetric } from "../../telemetry/metrics";
import { withSpan } from "../../telemetry/spans";
import { CLAIRIC_MODEL, type Extraction, extract } from "../models/clairic";
import { CLEF_MODEL, type Classification, classify } from "../models/clef";
import type { GatewayConfig, ModelStep } from "../models/gateway";
import type { ModelRunner } from "../models/runner";
import { decideRoute, type RouteDecision } from "./policy";

export type TriageDeps = {
	ai: ModelRunner;
	gateway: (step: ModelStep) => GatewayConfig;
	/** The general model, used only when a reply is actually needed. */
	draft: (prompt: string) => Promise<string>;
	metrics?: AnalyticsEngineDataset;
	instance: string;
};

export type TriageResult = {
	classification: Classification;
	extraction: Extraction;
	decision: RouteDecision;
	draft: string | null;
};

// A cascade: two small, cheap models read the message first, plain code decides what to do,
// and the big model runs only if there's a reply to write. Most of the cost is the last
// step, so skipping it for escalations is where the savings come from.
export function runTriage(deps: TriageDeps, ticket: string): Promise<TriageResult> {
	return withSpan("agent.triage", { "agent.instance": deps.instance }, async (span) => {
		// Classification and extraction don't depend on each other, so they run side by side.
		const [classification, extraction] = await Promise.all([
			withSpan("agent.triage.classify", { "ai.model": CLEF_MODEL }, () =>
				classify(deps.ai, deps.gateway("classify"), ticket),
			),
			withSpan("agent.triage.extract", { "ai.model": CLAIRIC_MODEL }, () =>
				extract(deps.ai, deps.gateway("extract"), ticket),
			),
		]);
		const decision = decideRoute(classification, extraction);
		span.setAttribute("triage.action", decision.action);

		const draft =
			decision.action === "escalate"
				? null
				: await withSpan("agent.triage.draft", {}, () =>
						deps.draft(draftPrompt(ticket, classification, extraction)),
					);

		writeRoutingMetric(deps.metrics, {
			instance: deps.instance,
			category: classification.category,
			action: decision.action,
			categoryConfidence: classification.categoryConfidence,
		});
		return { classification, extraction, decision, draft };
	});
}

// Only fields the extractor actually found go into the prompt, so the draft can't invent them.
function draftPrompt(ticket: string, c: Classification, e: Extraction): string {
	const known = Object.entries(e)
		.filter(([, field]) => field.value !== null)
		.map(([name, field]) => `- ${name}: ${field.value}`)
		.join("\n");
	return [
		`Write a short, friendly first reply to this ${c.category} support request.`,
		"Don't promise refunds, dates or fixes. Sign off as 'The support team'.",
		known ? `Known details:\n${known}` : "No details were extracted.",
		`Request:\n${ticket}`,
	].join("\n\n");
}
