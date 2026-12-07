import { z } from "zod";
import type { GatewayConfig } from "./gateway";
import type { ModelRunner } from "./runner";

// Clef is a decision model: instead of writing text, it answers typed questions with a
// probability for every option. Cheap (input tokens only), fast, and its confidence is a
// number we can put a threshold on, which a chat model's prose can't give us.
export const CLEF_MODEL = "@cf/cloudflare/clef";

export const CATEGORIES = ["billing", "technical", "account", "other"] as const;
export type Category = (typeof CATEGORIES)[number];

export type Classification = {
	category: Category;
	categoryConfidence: number;
	urgentProbability: number;
	escalateProbability: number;
};

const QUESTIONS = {
	category: {
		type: "choice",
		instructions: "Which team should handle this support request?",
		criteria: {
			billing: "Payments, invoices, refunds, plans",
			technical: "Outages, errors, configuration, performance",
			account: "Login, access, users, settings",
			other: "Anything else",
		},
	},
	urgent: { type: "noul", instructions: "Is this request urgent?" },
	escalate: {
		type: "noul",
		instructions:
			"Does this need a human specialist right away: a security incident, a legal threat, or a very angry customer?",
	},
} as const;

// Model output is untrusted input too: parse it before any decision depends on it.
const ClefResponseSchema = z.object({
	answers: z.object({
		category: z.object({ choice: z.enum(CATEGORIES), confidence: z.number().min(0).max(1) }),
		urgent: z.object({ noul: z.number().min(0).max(1) }),
		escalate: z.object({ noul: z.number().min(0).max(1) }),
	}),
});

export async function classify(
	ai: ModelRunner,
	gateway: GatewayConfig,
	text: string,
): Promise<Classification> {
	const raw = await ai.run(
		CLEF_MODEL,
		{ model: "clef", state: text, questions: QUESTIONS },
		{ gateway },
	);
	const { answers } = ClefResponseSchema.parse(raw);
	return {
		category: answers.category.choice,
		categoryConfidence: answers.category.confidence,
		urgentProbability: answers.urgent.noul,
		escalateProbability: answers.escalate.noul,
	};
}
