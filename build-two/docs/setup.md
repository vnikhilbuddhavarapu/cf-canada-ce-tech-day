# Setup

## Prerequisites

- Node.js 24 or newer (`node -v`)
- A Cloudflare account where you can deploy Workers and use Workers AI
- The Workers Paid plan on that account for CP5 (Dynamic Workers)
- Any editor or coding assistant

Some models in the picker (DeepSeek, GLM) need the Workers Paid plan or AI
Gateway credits. If one fails with a billing or entitlement error, choose another.

## 1. Install

```sh
git clone https://github.com/vnikhilbuddhavarapu/cf-canada-ce-tech-day.git
cd cf-canada-ce-tech-day/build-two
npm ci
```

`npm ci` installs the exact versions in `package-lock.json`.

## 2. AI Gateway: nothing to do

Every model call goes through AI Gateway, so you can see each request, its latency, and
token usage in the gateway's **Logs** tab (dashboard: **AI > AI Gateway**).
`wrangler.jsonc` uses the `default` gateway, which AI Gateway creates automatically on
the first model call. No gateway token is needed: calls through the Worker's `AI` binding
are already authenticated to your account.

Want your own? Create one (**AI > AI Gateway > Create Gateway**), then put
`AI_GATEWAY_ID=<its id>` in `.dev.vars` (step 3) and restart `npm run dev`.

## 3. Local secrets (bonus channels only)

```sh
cp .dev.vars.example .dev.vars
```

`.dev.vars` is git-ignored. It's only needed for your own gateway id or the bonus channels;
`.dev.vars.example` lists everything.

Check your setup (read-only, creates nothing):

```sh
npm run setup:check
```

## 4. Log in and run

```sh
npx wrangler login
npm run dev
```

Open the URL `npm run dev` prints (usually http://localhost:5173; the port changes if it is busy).

If your login can see more than one account, `npm run register` (in the README's quick start)
pins your lab account in `.env`, which wrangler and `npm run dev` read automatically.

### Why local dev needs your account

The Worker, Durable Object, and SQLite run locally. The model cannot. For the
`AI` binding, `npm run dev` uploads a temporary preview Worker to
`<worker-name>.<your-subdomain>.workers.dev` and forwards model calls through
it. Local model calls are real, billed, and logged in your gateway.

If a Cloudflare Access policy, or the Zero Trust setting that denies requests
not matched by any Access application, covers that hostname, local model calls
fail with one of:

- `Failed to authenticate with Cloudflare Access`
- `error code: 1050`
- `Too many redirects ... cloudflareaccess.com/cdn-cgi/access/login/...`

Fix: exclude the preview hostname from Access (a bypass rule), or use a
different Worker name for dev.

## 5. Deploy

```sh
npm run deploy
```

This builds the client and Worker and runs `wrangler deploy`. The deployed Worker uses the gateway in `wrangler.jsonc`
(`vars.AI_GATEWAY_ID`, `"default"` unless you changed it).

The app has no login of its own. Before sharing the deployed URL, put it behind
Cloudflare Access. See [security](security.md).

## 6. Clean up

```sh
npx wrangler delete
```

This deletes the deployed Worker. Confirm in the dashboard (**Workers &
Pages** and **Durable Objects**) that its Durable Object namespace and data are
gone. Delete the gateway in the dashboard if you created one for the workshop.

## Troubleshooting

| Symptom                                                   | Cause and fix                                                                    |
| --------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `AI_GATEWAY_ID is empty`                                  | Set it to `"default"` in `wrangler.jsonc`, or your own id in `.dev.vars`         |
| `wrangler whoami` seems to hang                           | Your login sees many accounts; run `npm run register`                            |
| Reply never arrives, server log shows `CloudflareAIError` | Model not available to your account, or gateway misconfigured; try another model |
| Page loads but `/agents/...` returns HTML                 | `assets.run_worker_first` must include `/agents/*` in `wrangler.jsonc`           |
| `@callable` methods missing at runtime                    | The `agents/vite` plugin must be in `vite.config.ts` and `vitest.config.ts`      |
| Types out of date after editing `wrangler.jsonc`          | `npm run types`                                                                  |
