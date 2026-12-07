# CP1: state vs memory (10 min)

**Goal:** add a "response style" setting the server owns, and give the agent a small memory
it can write to, then see how they differ.

## The primitive

- **State**: a small JSON object per agent. `setState()` saves it and pushes it to every tab.
  `validateStateChange()` runs before every save.
- **Memory**: a Think context block. The model can write to it (with the `set_context` tool),
  and it has a token budget so it can't grow forever.

## The pattern

Three different things, kept separate: **chat history** (what was said), **state** (settings
the server trusts and acts on), **memory** (facts the model chose to keep). The browser never
writes state directly: it calls one narrow server method that validates its argument.

## Your task

Tell your assistant "Let's start CP1". It fills in the `EXERCISE CP1` markers in
`src/agent/state.ts`, `src/agent/session.ts` and `setResponseStyle` in `src/agent/assistant.ts`.

## Verify

```sh
npm run test:cp1
```

## The "why" question

> What's the difference between state, chat history and memory, and why keep them separate?

## AWS / CNCF equivalent

DynamoDB for settings plus custom sync to clients, and a separate vector or KV store for
memory. CNCF: Postgres plus Redis, glued together by your own code.

## Hints

<details><summary>Hint 1</summary>

The callable runs on the server, so its `setState` arrives with source `"server"`. A browser
calling `setState` directly arrives as `"client"`. Only one of those should be allowed.
</details>

<details><summary>Hint 2</summary>

`AppStateSchema.parse(value)` throws on bad input. `ResponseStyleSchema.parse(style)` returns
`"concise"` or `"detailed"`. `setModel` in `assistant.ts` shows the whole pattern.
</details>

<details><summary>Hint 3</summary>

A memory block is `{ label: MEMORY_LABEL, description: "...", maxTokens: LIMITS.memoryTokens, whenChanged: "remind" }`.
</details>

## Try it (npm run dev)

1. Inspector, **State** tab: click **Detailed**. Open a second tab: it changed there too.
2. Ask a question in each style and compare the answers.
3. Say "Remember that I prefer metric units." Open the **Memory** tab: the fact is there.
4. Switch to a new instance. No memory, default style: each instance is separate.
