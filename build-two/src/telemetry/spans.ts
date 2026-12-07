import { tracing } from "cloudflare:workers";

export type SpanAttributes = Record<string, string | number | boolean | undefined>;

// The only file that knows the tracing API, so call sites read as "this step is traced".
// enterSpan ends the span when fn returns or its promise settles, including on errors.
export function withSpan<T>(
	name: string,
	attributes: SpanAttributes,
	fn: (span: { setAttribute(key: string, value: string | number | boolean): void }) => T,
): T {
	return tracing.enterSpan(name, (span) => {
		span.setAttributes(attributes);
		return fn(span);
	});
}
