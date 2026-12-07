# CP4: the right model for the job (15 min)

**Goal:** a `triage` tool that reads a support request with two small models, lets a plain
policy decide what to do, and only calls the big model when a reply is needed.

## The primitive

- **Clef** (`@cf/cloudflare/clef`): a decision model. It answers typed questions with a
  probability for each option, so "how sure are you?" is a number.
- **Clairic** (`@cf/cloudflare/clairic`): an extraction model. It pulls typed fields out of
  text with a confidence for each, and says null instead of guessing.
- **AI Gateway**: every call goes through it, tagged `classify`, `extract` or `draft`, so its
  log shows which model did which step and what each cost.

## The pattern

A model cascade with confidence-gated automation. Cheap models first, code decides, the
expensive model last and only when needed. Low confidence means a human checks the reply,
using the approval you built in CP3.

## Your task

Tell your assistant "Let's start CP4". It fills in the `EXERCISE CP4` marker in
`src/agent/triage/policy.ts`: escalate, ask for approval, or auto-reply. The models, the
pipeline (`src/agent/triage/pipeline.ts`) and the tool are already built.

## Verify

```sh
npm run test:cp4
```

Deterministic: the tests use a stubbed AI binding, so no model is called.

## The "why" question

> Why not send everything to the biggest model?

## AWS / CNCF equivalent

Bedrock plus SageMaker endpoints for the small models, a custom router (Lambda), and Step
Functions to orchestrate. CNCF: KServe models behind your own gateway.

## Hints

<details><summary>Hint 1</summary>

Order matters: check for escalation first. If a person must handle it, nothing else matters.
</details>

<details><summary>Hint 2</summary>

Compare `classification.categoryConfidence` with `policy.minCategoryConfidence`, and each
extracted field's `confidence` with `policy.minFieldConfidence`. Collect a reason for each miss.
</details>

<details><summary>Hint 3</summary>

A field whose `value` is `null` wasn't in the text: that's fine, not a low-confidence guess.
Return `{ action, reasons }`.
</details>

## Try it (npm run dev)

There are three outcomes. Try one of each:

1. **Auto-reply.** "Triage this and reply to dana@example.com: I was charged twice for invoice INV-2291. Dana Ruiz." Everything is confident, so the reply goes straight to the **Outbox**.
2. **Needs approval.** "Triage and reply to sam@example.com: hey, something's off with the thing I got last week, can you check? Sam" The category is unclear, so the agent offers to send the draft with `sendMessage`, and the CP3 approval card appears.
3. **Escalate.** "Triage and reply to legal@example.com: your product leaked our customer data and our lawyers are calling." A person must handle this, so no reply is drafted at all: no draft, no approval card, no big-model call.
4. Open each tool card: classification, extracted fields, the decision and its reasons.
5. In the dashboard, open your AI Gateway's logs: the first two have `classify`, `extract` and `draft` steps; the escalation has no `draft`.
