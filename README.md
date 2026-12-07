# Canada CE Day: build on Cloudflare's Developer Platform

Two hands-on builds. In both, your AI coding assistant writes the code, and **you make the
design decisions**: which Cloudflare primitive fits each new requirement, and why.

| Folder                     | What you build                                                                        | Time    |
| -------------------------- | ------------------------------------------------------------------------------------- | ------- |
| [`build-one/`](build-one/) | A team link shortener. Storage choices and their tradeoffs                            | ~30 min |
| [`build-two/`](build-two/) | A durable, stateful AI agent: memory, tools, approvals, model routing, sandboxed code | ~75 min |

Each folder is its own project with its own `README.md` (start there) and `AGENTS.md` (read
by your AI assistant).

## Before the day

- **Node.js 24 or newer**: `node --version`. On a Mac, `brew install node`. On Windows, use WSL2
  (Ubuntu) and install Node there.
- **git**: `git --version`.
- **A Cloudflare account** you can deploy to. Build 2 also needs the Workers Paid plan (for
  Dynamic Workers). Model calls use the account's `default` AI Gateway, created automatically.
- **Your lab account**: on the day you get a Cloudflare account named "<Your Name> - CE Tech Day".
  `npm run register` (below) finds it, even if your login sees many other accounts.
- **An AI coding assistant** that reads `AGENTS.md`: Devin, OpenCode, Claude Code, Cursor or similar.

## Get started

```sh
git clone https://github.com/vnikhilbuddhavarapu/cf-canada-ce-tech-day.git
cd cf-canada-ce-tech-day/build-one
npm ci
npx wrangler login     # authorize your lab account
npm run register       # once for the whole day: confirms your name, pins your lab account
npm run dev
```

Then open `build-one/` in your AI assistant and say "Let's start CP1." After each checkpoint's
test passes, `npm run checkpoint <number>` puts it on the leaderboard.

## Rules of the road

- Hints are in each checkpoint doc and are free. Use them.
- Secrets go in `.dev.vars` (local) or `npx wrangler secret put` (deployed), never in code.
- Synthetic data only. Never paste customer or personal data into these apps.
