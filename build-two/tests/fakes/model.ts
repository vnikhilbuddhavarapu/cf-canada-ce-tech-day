import type { LanguageModelV4StreamPart } from "@ai-sdk/provider";
import { simulateReadableStream } from "ai";
import { MockLanguageModelV4 } from "ai/test";

// A scripted stand-in for the chat model: each model call plays the next step. Lets tests
// drive real Think turns (tool calls, approvals, continuations) with no live model.

export type ScriptStep = { text: string } | { toolCall: { name: string; input: unknown } };

const usage = {
	inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
	outputTokens: { total: 1, text: 1, reasoning: 0 },
};

function chunks(step: ScriptStep, call: number): LanguageModelV4StreamPart[] {
	if ("text" in step) {
		const id = `text-${call}`;
		return [
			{ type: "stream-start", warnings: [] },
			{ type: "text-start", id },
			{ type: "text-delta", id, delta: step.text },
			{ type: "text-end", id },
			{ type: "finish", usage, finishReason: { unified: "stop", raw: undefined } },
		];
	}
	return [
		{ type: "stream-start", warnings: [] },
		{
			type: "tool-call",
			toolCallId: `call-${call}`,
			toolName: step.toolCall.name,
			input: JSON.stringify(step.toolCall.input),
		},
		{ type: "finish", usage, finishReason: { unified: "tool-calls", raw: undefined } },
	];
}

export function scriptedModel(steps: ScriptStep[]) {
	let call = 0;
	return new MockLanguageModelV4({
		doStream: async () => {
			const step = steps[Math.min(call, steps.length - 1)] ?? { text: "" };
			call++;
			return { stream: simulateReadableStream({ chunks: chunks(step, call) }) };
		},
	});
}
