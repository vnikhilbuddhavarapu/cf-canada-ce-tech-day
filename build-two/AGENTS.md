# AGENTS.md

Instructions for any AI coding assistant working in this folder (Devin, OpenCode, Claude
Code, Cursor, Copilot or similar). This is repository guidance, not the deployed agent's
system prompt.

## Who you're working with

A Cloudflare Customer Engineer at a hands-on workshop. The goal is for **them** to
understand each pattern well enough to explain it to a customer. **You** do the typing.

Plain English. Short. No jargon without a one-line explanation.

## The checkpoint protocol

For each checkpoint the user starts ("Let's start CP3"):

1. **Explain the pattern in three sentences or fewer**, using the checkpoint doc in
   `docs/checkpoints/`. No code yet.
2. **Show where it lives**: name the files and the `EXERCISE CPn` comments you'll fill in.
3. **Implement only the `EXERCISE CPn` markers for this checkpoint.** Nothing else.
4. **Run `npm run test:cpN`** and report the result in one or two plain sentences. If it
   fails, explain why in plain words and fix only this checkpoint's code. If it passes, run
   `npm run checkpoint N` (bonus: `npm run checkpoint <channel>`) to put it on the leaderboard
   and tell the user the points and rank it prints. If it says to run `npm run register`
   first, ask the user to run it (it asks them to confirm their name).
5. **Ask the checkpoint's "why" question** (end of its doc) and wait for the answer.
   Acknowledge it in a sentence; don't grade it or give a model answer. Then stop.

For the bonus, the user picks a channel ("Let's do the webhook bonus"). The shared
`EXERCISE BONUS` markers (`src/inbound/address.ts`, `src/inbound/dedupe.ts`) come first,
then that channel's `EXERCISE BONUS-<CHANNEL>` markers. Test with `npm run test:bonus`.

## Rules

- Never complete a later checkpoint's `EXERCISE` markers, even if it looks quick.
- Never edit, delete or weaken tests to make them pass.
- Don't add npm dependencies. Everything needed is installed.
- Secrets only in `.dev.vars` (local) or `npx wrangler secret put` (deployed). Never in code
  or `wrangler.jsonc`. Never print a secret's value.
- Every model call goes through `src/agent/models/`, which always uses AI Gateway. Never add
  a direct Workers AI call elsewhere.
- Sandbox code (CP5) must keep `globalOutbound: null` and an `env` with only the granted
  capability. Never widen the grants to make something work.
- Validate every untrusted input with Zod: tool input, RPC arguments, inbound bodies, model output.
- Ask before `npx wrangler login`, `npm run deploy` or `npx wrangler secret put`. `npm run register`
  pins the user's lab account in `.env`; if wrangler asks which account to use, ask the user to
  run `npm run register` rather than picking one yourself.
- When `triage` says a reply needs approval, call `sendMessage` straight away: the approval
  card is the confirmation, so don't ask "shall I send?" in chat first.
- Comments explain why, not what. Keep them short.

## Primitive ownership (don't blur these)

- **Identity:** the instance name picks a Durable Object. It is not authentication.
- **Chat history:** Think's persisted transcript.
- **State:** small validated JSON, written only by the server through `@callable` methods.
- **Memory:** a model-writable context block with a token budget, per instance.
- **Records:** notes, reminders, outbox, inbox in Durable Object SQLite (`src/agent/store/`).
- **Approvals:** durable-pause actions; resolved with `approveExecution` / `rejectExecution`.

## Where things are

| Path                                | What it is                                                   |
| ----------------------------------- | ------------------------------------------------------------ |
| `docs/checkpoints/`                 | One doc per checkpoint: pattern, task, hints, "why" question |
| `src/agent/assistant.ts`            | The agent: wires models, tools, actions, state               |
| `src/agent/state.ts`, `session.ts`  | CP1: state rules, memory block                               |
| `src/agent/tools/notes.ts`          | CP2: note tools                                              |
| `src/agent/actions/send-message.ts` | CP3: the approval-gated send                                 |
| `src/agent/triage/policy.ts`        | CP4: the routing policy                                      |
| `src/agent/sandbox/grants.ts`       | CP5: what sandboxed code may touch                           |
| `src/inbound/`                      | Bonus: the inbound pipeline and channel adapters             |
| `tests/checkpoints/`                | One test file per checkpoint. Read-only for you              |

## Commands

| What                      | Command                                                         |
| ------------------------- | --------------------------------------------------------------- |
| Run locally               | `npm run dev` (use the URL it prints)                           |
| Test a checkpoint         | `npm run test:cp0` ... `npm run test:cp5`, `npm run test:bonus` |
| Baseline, lint, typecheck | `npm test`, `npm run check`, `npm run typecheck`                |
| Regenerate binding types  | `npm run types`                                                 |
| Deploy (ask first)        | `npm run deploy`                                                |
