# CP2: typed tools with durable records (12 min)

**Goal:** give the agent `saveNote` and `listNotes` tools that store notes durably and never
save the same note twice.

## The primitive

An AI SDK **tool**: a description, a Zod input schema, and an `execute` function. The model
decides when to call it and with what; your code decides what actually happens.

## The pattern

Schema-validated input, the model decides and code executes, and idempotency by
`toolCallId`: a retried call with the same id returns the note already saved.

## Your task

Tell your assistant "Let's start CP2". It fills in the `EXERCISE CP2` markers in
`src/agent/tools/notes.ts`. The storage (`src/agent/store/notes.ts`) is already built.

## Verify

```sh
npm run test:cp2
```

## The "why" question

> Why would the same tool call ever run twice, and what stops it from doing damage?

## AWS / CNCF equivalent

Bedrock Agents action groups calling Lambda, with an idempotency table in DynamoDB.

## Hints

<details><summary>Hint 1</summary>

Bound the input: titles and bodies need a minimum and a maximum length from `LIMITS`.
Anything the model sends that doesn't fit is rejected before your code runs.
</details>

<details><summary>Hint 2</summary>

`execute(input, { toolCallId })` gets the call's id. `notes.save(input, toolCallId)` already
returns `{ note, duplicate }`.
</details>

<details><summary>Hint 3</summary>

Return `{ saveNote: tool({...}), listNotes: tool({...}) }` from `noteTools`, and call
`onChange()` after saving so the inspector refreshes.
</details>

## Try it (npm run dev)

1. Say "Save a note: buy milk." The tool card shows the input and the result.
2. Inspector, **Notes** tab: the note is there.
3. Restart `npm run dev` and refresh: still there.
4. Switch instance: no notes. Records belong to one conversation.
