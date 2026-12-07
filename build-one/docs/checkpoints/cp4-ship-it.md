# CP4: ship it, and see it (5 min)

**Goal:** your shortener runs on Cloudflare's network, and you can see what it's doing.

## The primitive

`wrangler deploy` puts the Worker in every Cloudflare location at once. **Workers Logs** and
**Traces** show what each request did, including how long each storage call took.

## The pattern

Deploy to the edge, then observe: structured logs, distributed traces, custom spans.
`wrangler.jsonc` already turns on logs and traces for every request, and the code adds spans
named `link.resolve`, `link.create` and `store.<your store>.<operation>`.

## Your task

```sh
npx wrangler login
npm run deploy
```

On the first deploy, wrangler creates the KV namespace or D1 database your binding asks for
(D1 tables are created right after). Copy the `https://...workers.dev` URL it prints.

## Verify

```sh
E2E_BASE_URL=https://<your-worker>.workers.dev npm run test:cp4
```

This creates a link on your live Worker, follows it, and reads its stats.

## The "why" question

> If redirects got slow tomorrow, where would you look first?

## AWS / CNCF equivalent

Deploying Lambda@Edge or CloudFront Functions; CloudWatch Logs and X-Ray traces.
CNCF: OpenTelemetry with Jaeger or Tempo.

## Hints

<details><summary>Hint 1</summary>

If `npm run deploy` says you're not logged in, or picks the wrong account, run
`npx wrangler login` again and choose the account you were given for today. If your login
sees several accounts, run `export CLOUDFLARE_ACCOUNT_ID=<id>` first (`npx wrangler whoami`
lists them).
</details>

<details><summary>Hint 2</summary>

`npx wrangler tail` streams your live Worker's logs to the terminal. Open a short link and
watch the JSON lines arrive.
</details>

<details><summary>Hint 3</summary>

In the dashboard: Workers & Pages, then your Worker (`ce-day-url-shortener`), then
Observability. Traces can take a minute to appear. Open one for a `GET /<slug>` request and
expand `link.resolve`.
</details>

## Try it

1. Open your `workers.dev` URL. The UI is the same as locally, but your links start empty
   (local data stays on your laptop).
2. Create a link and open it from your phone.
3. Run `npx wrangler tail`, open the link again, and read the log line.
4. In the dashboard, find the trace for that redirect and the `link.resolve` span inside it.
