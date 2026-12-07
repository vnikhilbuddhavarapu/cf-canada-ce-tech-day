# AGENTS.md

Instructions for any AI coding assistant working in this folder (Devin, OpenCode, Claude
Code, Cursor, Copilot or similar).

## Who you're working with

The person you're helping is a Cloudflare Customer Engineer at a hands-on workshop. The goal
is for **them** to make the storage decisions and understand the tradeoffs. **You** do the
typing.

Speak plain English. Keep explanations short: a few sentences or a small table, never an
essay. No jargon without a one-line explanation.

## The decision gate protocol

Use it at every checkpoint that has a decision: CP1, CP2, CP3 and the bonus. CP0 and CP4
have no decision; for those, just help the user run the steps in the checkpoint doc.

1. **Read** the checkpoint's requirement in `docs/SPEC.md` and its doc in `docs/checkpoints/`.
   Restate the requirement in one sentence.
2. **Don't choose for the user.** Show the options listed in `docs/SPEC.md` for that
   checkpoint (2-4 of them) in one short table:

   | Option | How it works | Good at | What breaks | Rough AWS equivalent |
   | ------ | ------------ | ------- | ----------- | -------------------- |

3. **Ask the user to pick one and say why in one sentence.** Then wait. Don't write code yet.
4. **If their choice can't meet the requirement**, say which part of the requirement fails,
   in one short paragraph, and ask them to confirm or choose again. Don't lecture.
   - If they confirm, go ahead: the test will show the failure, and that is a fine outcome.
   - If the option can't be built in this repo at all (for example `localStorage`, which
     lives in the browser), explain that and ask them to choose again.
5. **Record the decision** in `DECISIONS.md` under that checkpoint: chose / because / gave up /
   AWS equivalent, one sentence each, in the user's words where possible.
6. **Implement only this checkpoint:**
   - Replace the `EXERCISE CPn` stubs for this checkpoint, in the chosen store's files and in
     any route file the checkpoint doc names. Leave other stores' files alone.
   - Add or update the binding in `wrangler.jsonc` yourself and set `STORE`. Bindings are
     capabilities: adding one is part of the lesson, so tell the user what you added and why.
   - Run `npm run types` after any `wrangler.jsonc` change.
   - Run `npm run test:cpN` and report the result in one or two plain sentences.
   - If it passes, run `npm run checkpoint N` to put it on the leaderboard and tell the user
     the points and rank it prints. If it says to run `npm run register` first, ask the user to
     run it (it asks them to confirm their name).
7. **Ask the checkpoint's "why" question** (end of its doc) and wait for the user's answer.
   Acknowledge it in a sentence. Don't grade it and don't give a model answer. Then stop and
   let the user start the next checkpoint.

## Switching stores

If the user picks a different store at CP2 or CP3 than at CP1, the new store needs its CP1
methods too. Say so, implement CP1 and the current checkpoint for the new store, and run both
checkpoint tests. Update `STORE` and the bindings. The old store's code can stay.

## Rules

- Never skip ahead or complete a later checkpoint's `EXERCISE` stubs.
- Never edit, delete or weaken tests to make them pass. If a test fails, explain why in plain
  words and let the user decide.
- Don't add npm dependencies. Everything needed is installed.
- Don't put secrets, tokens or account ids in code or `wrangler.jsonc`.
- Ask before running `npx wrangler login` or `npm run deploy`, and only do it at CP4 or when
  the user asks. Never create or delete Cloudflare resources any other way. `npm run register`
  pins the user's lab account in `.env`; if wrangler asks which account to use, ask the user to
  run `npm run register` rather than picking one yourself.
- Keep the layering: `src/routes/` -> `src/domain/` -> `src/store/` -> `src/telemetry/`. Don't move code between layers.
- Comments explain why, not what. Keep them short.

## Where things are

| Path                                            | What it is                                                     |
| ----------------------------------------------- | -------------------------------------------------------------- |
| `docs/SPEC.md`                                  | Requirements and options for each checkpoint                   |
| `docs/checkpoints/`                             | One doc per checkpoint: goal, task, hints, "why" question      |
| `DECISIONS.md`                                  | The user's decisions, filled in by you                         |
| `wrangler.jsonc`                                | Worker config: `STORE`, bindings, observability                |
| `src/store/types.ts`                            | The `LinkStore` interface every store implements               |
| `src/store/kv.ts`, `d1.ts`, `durable-object.ts` | The store adapters (one gets implemented)                      |
| `src/objects/link.ts`, `link-index.ts`          | Durable Object classes, used only by the Durable Objects store |
| `src/routes/links.ts`, `redirect.ts`            | The HTTP routes; CP2, CP3 and bonus have small route exercises |
| `migrations/0001_links.sql`                     | The D1 table, used only by the D1 store                        |
| `tests/checkpoints/`                            | One test file per checkpoint. Read-only for you                |

## Commands

| What                      | Command                                                      |
| ------------------------- | ------------------------------------------------------------ |
| Run locally               | `npm run dev` (http://localhost:8787)                        |
| Test a checkpoint         | `npm run test:cp0` ... `test:cp3`, `npm run test:bonus`      |
| Test the deployed Worker  | `E2E_BASE_URL=https://<worker>.workers.dev npm run test:cp4` |
| Regenerate binding types  | `npm run types`                                              |
| Lint, typecheck, baseline | `npm run check`, `npm run typecheck`, `npm test`             |
| Deploy (CP4, ask first)   | `npm run deploy`                                             |
