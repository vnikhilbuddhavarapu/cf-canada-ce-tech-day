import { CLAIRIC_MODEL } from "../../src/agent/models/clairic";
import { CLEF_MODEL } from "../../src/agent/models/clef";
import type { GatewayConfig } from "../../src/agent/models/gateway";
import type { ModelRunner } from "../../src/agent/models/runner";

// A stubbed Workers AI binding that answers Clef and Clairic with canned outputs shaped
// like the real ones, and records every call so tests can check routing and gateway metadata.

export type FakeAnswers = {
	category?: string;
	categoryConfidence?: number;
	urgent?: number;
	escalate?: number;
	fieldConfidence?: number;
};

export type RecordedCall = {
	model: string;
	inputs: Record<string, unknown>;
	gateway: GatewayConfig;
};

export function fakeAi(answers: FakeAnswers = {}): ModelRunner & { calls: RecordedCall[] } {
	const calls: RecordedCall[] = [];
	const fieldConfidence = answers.fieldConfidence ?? 0.95;
	return {
		calls,
		async run(model, inputs, options) {
			calls.push({ model, inputs, gateway: options.gateway });
			if (model === CLEF_MODEL) {
				return {
					model: "clef",
					answers: {
						category: {
							type: "choice",
							choice: answers.category ?? "billing",
							probabilities: {},
							confidence: answers.categoryConfidence ?? 0.92,
						},
						urgent: { type: "noul", noul: answers.urgent ?? 0.2 },
						escalate: { type: "noul", noul: answers.escalate ?? 0.05 },
					},
					usage: { input_tokens: 10, output_tokens: 0 },
				};
			}
			if (model === CLAIRIC_MODEL) {
				return {
					model: "clairic-27b",
					answers: {
						customer_name: { type: "text", value: "Dana Ruiz", confidence: fieldConfidence },
						order_id: { type: "text", value: "INV-2291", confidence: fieldConfidence },
						product: { type: "text", value: null, confidence: 0.99 },
					},
				};
			}
			throw new Error(`fakeAi has no answer for ${model}`);
		},
	};
}
