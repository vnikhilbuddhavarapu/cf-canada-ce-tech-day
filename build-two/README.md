# Build 2: a durable, stateful AI agent on Cloudflare

You'll take a working chat agent and give it the things a real assistant needs: settings
and memory, tools that change things safely, a human approval step, the right model for
each job, and a sandbox for code the AI writes itself. Your AI coding assistant writes the
code; **you understand the pattern** and answer one "why" question per checkpoint.

Time: about 75 minutes. Most people reach CP3; strong builders reach CP5.

## Quick start

You need Node.js 24 or newer and a Cloudflare account (Workers Paid plan for CP5). Model
calls go through the account's `default` AI Gateway, created automatically. Full steps: [`docs/setup.md`](docs/setup.md).

```sh
cd build-two
npm ci
npx wrangler login     # skip if you already did it for Build 1
npm run register       # skip if you already did it for Build 1
npm run setup:check
npm run dev
```

`npm run register` pins your lab account for both builds and signs you up for the
leaderboard. After each checkpoint's test passes, run `npm run checkpoint <number>` to score it
(`npm run checkpoint 3`; bonus channels: `npm run checkpoint webhook`, `schedule`, `telegram`,
`email`, `slack`). Running it twice never double-counts.

Open the URL `npm run dev` prints (usually http://localhost:5173), chat, and open the
inspector on the right. Then open this
folder in your AI coding assistant and say:

> Let's start CP1.

## Checkpoints

| CP    | Time   | What you add                                                   | Points       |
| ----- | ------ | -------------------------------------------------------------- | ------------ |
| CP0   | 10 min | Run it and watch it survive refreshes, tabs and restarts       | 50           |
| CP1   | 10 min | A server-owned setting, and bounded memory                     | 100          |
| CP2   | 12 min | Typed note tools that never save twice                         | 150          |
| CP3   | 15 min | A message the agent can only send after you approve it         | 200          |
| CP4   | 15 min | Triage: small models classify and extract, a policy decides    | 250          |
| CP5   | 15 min | Run AI-written code in a locked-down sandbox                   | 300          |
| Bonus | -      | Choose your trigger: webhook, schedule, Telegram, email, Slack | 200-400 each |

Each checkpoint has a doc in [`docs/checkpoints/`](docs/checkpoints/) with the pattern, the
task, three free hints and a hands-on check.

## Commands

| What                                         | Command                                               |
| -------------------------------------------- | ----------------------------------------------------- |
| Install                                      | `npm ci`                                              |
| Check your setup                             | `npm run setup:check`                                 |
| Run locally (URL printed, usually :5173)     | `npm run dev` (model calls are real and billed)       |
| Check a checkpoint                           | `npm run test:cp0` ... `npm run test:cp5`             |
| Check the bonus                              | `npm run test:bonus`                                  |
| Baseline tests (always green)                | `npm test`                                            |
| Send a signed test webhook                   | `npm run send:webhook`                                |
| Refresh types after `wrangler.jsonc` changes | `npm run types`                                       |
| Lint, typecheck, build                       | `npm run check`, `npm run typecheck`, `npm run build` |
| Deploy                                       | `npm run deploy`                                      |

## How it fits together

One conversation is one Durable Object: a small server with its own SQLite database that
holds the chat history, settings, memory, notes, approvals and outbox. See
[`docs/architecture.md`](docs/architecture.md).

## Extra ideas if you finish

- Connect the Cloudflare Docs MCP server: set `MCP_SERVER` to `"cloudflare-docs"` in `wrangler.jsonc`.
- Reminders are already built (`src/agent/tools/reminders.ts`): ask the agent to remind you in a minute, close the tab, and come back.

## Troubleshooting

| You see                                        | What it means                                                                  |
| ---------------------------------------------- | ------------------------------------------------------------------------------ |
| `AI_GATEWAY_ID is empty`                       | Set it back to `"default"` in `wrangler.jsonc`, or your own id in `.dev.vars`  |
| `CPn is not implemented yet: ...`              | That checkpoint's code is still a stub. Ask your assistant to start it         |
| The agent answers but never uses a tool        | Try another model in the picker; smaller models call tools less reliably       |
| CP4 fails with a model or entitlement error    | Clef or Clairic isn't available to your account yet. Run `npm run setup:check` |
| CP5 fails with a Worker Loader error           | Dynamic Workers need the Workers Paid plan on the account you're using         |
| Wrong Cloudflare account, or asked to pick one | Run `npm run register` (it pins your lab account), then restart `npm run dev`  |
| The agent asks "shall I send?" in chat         | Say yes; the real approval is the card in the **Approvals** tab                |
| Local model calls fail with an Access error    | See "Why local dev needs your account" in [`docs/setup.md`](docs/setup.md)     |
