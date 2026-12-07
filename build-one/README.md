# Build 1: a link shortener on Cloudflare

You'll build a team link shortener (like `go/ceday`) and deploy it to Cloudflare's network.
The point isn't the code. Your AI coding assistant writes the code. **You make the design
decisions**: at each checkpoint a new requirement arrives, and you pick the storage that
fits it. Tests then show whether your choice holds up.

Time: about 30 minutes. You finish with a deployed shortener and a `DECISIONS.md` that
explains your choices.

## Quick start

You need Node.js 24 or newer (`node --version`) and your CE Tech Day lab account.

```sh
cd build-one
npm ci
npx wrangler login     # authorize your lab account: "<Your Name> - CE Tech Day"
npm run register       # once for the whole day: confirms your name, pins your lab account
npm run dev
```

`npm run register` finds your lab account among every account your login can see and
remembers it, so `npm run dev`, `npm run deploy` and the leaderboard all use it. You don't
run it again for Build 2.

Open http://localhost:8787 and try http://localhost:8787/cf. That's CP0.

Then open this folder in your AI coding assistant (Devin, OpenCode, or similar) and say:

> Let's start CP1.

The assistant follows `AGENTS.md`: it explains the options, asks you to choose, records
your decision, and only then writes code.

## Checkpoints

| CP    | Time  | Requirement                                                 | Decision you make                                       | Points |
| ----- | ----- | ----------------------------------------------------------- | ------------------------------------------------------- | ------ |
| CP0   | 3 min | Three hardcoded links redirect                              | none                                                    | 50     |
| CP1   | 8 min | Anyone on the team can create a link, and anyone can use it | Where do links live?                                    | 100    |
| CP2   | 7 min | Exact live click counts, and redirects must stay fast       | Where do counts live? Does counting block the redirect? | 150    |
| CP3   | 7 min | Custom slugs, and two people can never claim the same one   | How do you guarantee uniqueness?                        | 200    |
| CP4   | 5 min | Ship it, and prove you can see it                           | none                                                    | 150    |
| Bonus | -     | Links can expire after N days                               | How do you expire data?                                 | 150    |

Each checkpoint has a doc in [`docs/checkpoints/`](docs/checkpoints/) with the goal, three hints
and a hands-on check. Hints are free.

## Commands

| What                                                 | Command                                                               |
| ---------------------------------------------------- | --------------------------------------------------------------------- |
| Install                                              | `npm ci`                                                              |
| Run locally (http://localhost:8787)                  | `npm run dev`                                                         |
| Check one checkpoint                                 | `npm run test:cp1` (also `cp0`, `cp2`, `cp3`, `bonus`)                |
| Score a passed checkpoint on the leaderboard         | `npm run checkpoint 1` (also `0`-`4`, `bonus`)                        |
| Register for the leaderboard (once, at the start)    | `npm run register`                                                    |
| Check all checkpoints                                | `npm run test:checkpoints`                                            |
| Baseline tests (always green)                        | `npm test`                                                            |
| Refresh binding types after editing `wrangler.jsonc` | `npm run types`                                                       |
| Lint and format                                      | `npm run check` (fix with `npm run check:fix`)                        |
| Typecheck                                            | `npm run typecheck`                                                   |
| Deploy (CP4)                                         | `npx wrangler login`, then `npm run deploy`                           |
| Check the deployed URL (CP4)                         | `E2E_BASE_URL=https://<your-worker>.workers.dev npm run test:cp4`     |
| Score CP4                                            | `E2E_BASE_URL=https://<your-worker>.workers.dev npm run checkpoint 4` |

After a checkpoint's test passes, run `npm run checkpoint <number>`. It runs the test again on
your laptop and, only if it passes, puts it on the leaderboard (https://ce-tech-day-leaderboard.cf.prompt2prod.dev).
Running it twice never double-counts.

## How it fits together

See [`docs/architecture.md`](docs/architecture.md). In short: one Worker answers every
request; the route code never knows which storage you picked, because every store sits
behind one interface (`src/store/types.ts`), and `STORE` in `wrangler.jsonc` chooses which one.

## Troubleshooting

| You see                                                     | What it means                                                                                        |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `The "static" store is read-only`                           | You haven't picked a store yet. That's CP1.                                                          |
| `STORE is "kv" but the Worker has no LINKS_KV binding`      | Add the binding to `wrangler.jsonc` (your assistant does this), then `npm run types`.                |
| `CP2 is not implemented yet: ...`                           | That checkpoint's code is still a stub. Ask your assistant to start that checkpoint.                 |
| `/cf` stopped working after CP1                             | Expected: those three links lived in code. Your new store starts empty. Create links in the UI.      |
| `no such table: links`                                      | D1 tables weren't created. Stop and rerun `npm run dev`; it applies them for you.                    |
| Typecheck errors about `Env` after editing `wrangler.jsonc` | Run `npm run types`.                                                                                 |
| `npm run dev` says port 8787 is in use                      | Another dev server is running. Stop it (Ctrl+C in its terminal) or run `npm run dev -- --port 8788`. |
| Deploy says you're not logged in                            | Run `npx wrangler login` and pick the right account.                                                 |
| Deploy picks the wrong account, or asks which one           | Run `npm run register` (it pins your lab account), then deploy again.                                |
