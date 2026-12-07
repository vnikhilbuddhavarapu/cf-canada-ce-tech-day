import { z } from "zod";
import type { GatewayConfig } from "./gateway";
import type { ModelRunner } from "./runner";

// Clairic is an extraction model: it pulls typed fields out of text, says how confident it
// is in each, and returns null instead of guessing when the text doesn't say. Cheaper and
// more honest about uncertainty than asking a chat model to "return JSON".
export const CLAIRIC_MODEL = "@cf/cloudflare/clairic";

export type ExtractedField = { value: string | null; confidence: number };
export type Extraction = {
	customerName: ExtractedField;
	orderId: ExtractedField;
	product: ExtractedField;
};

const FIELDS = {
	customer_name: { type: "text", instructions: "The name of the person asking for help" },
	order_id: { type: "text", instructions: "An order, invoice or ticket number" },
	product: { type: "text", instructions: "The product or service the request is about" },
} as const;

const FieldSchema = z
	.object({ value: z.unknown(), confidence: z.number().min(0).max(1).optional() })
	.transform(
		(field): ExtractedField => ({
			value: typeof field.value === "string" ? field.value : null,
			confidence: field.confidence ?? 0,
		}),
	);

const ClairicResponseSchema = z.object({
	answers: z.object({ customer_name: FieldSchema, order_id: FieldSchema, product: FieldSchema }),
});

export async function extract(
	ai: ModelRunner,
	gateway: GatewayConfig,
	text: string,
): Promise<Extraction> {
	const raw = await ai.run(
		CLAIRIC_MODEL,
		{ model: "clairic", state: text, fields: FIELDS },
		{ gateway },
	);
	const { answers } = ClairicResponseSchema.parse(raw);
	return {
		customerName: answers.customer_name,
		orderId: answers.order_id,
		product: answers.product,
	};
}
