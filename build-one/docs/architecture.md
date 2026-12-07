# Architecture

```mermaid
flowchart LR
    Browser["Browser or curl"] -->|"GET /ceday"| Edge["Cloudflare edge"]
    Edge -->|"file exists? (/, /app.js)"| Assets["Static assets: public/"]
    Edge -->|"everything else"| Worker["Worker: src/index.ts"]
    Worker --> Routes["routes/: links.ts, redirect.ts"]
    Routes --> Domain["domain/links.ts: slugs, expiry"]
    Routes --> Port["store/types.ts: LinkStore"]
    Port --> Static["static.ts (CP0)"]
    Port --> KV["kv.ts -> Workers KV"]
    Port --> D1["d1.ts -> D1 (SQLite)"]
    Port --> DO["durable-object.ts -> one Link object per slug + LinkIndex"]
    Routes -.->|"waitUntil, after the 302"| Port
    Routes -.-> AE["Analytics Engine: click events"]
```

## A redirect, step by step

1. `GET /ceday` reaches the nearest Cloudflare location. No file called `ceday` exists in
   `public/`, so the Worker runs.
2. `src/app.ts` picks the store named by `STORE` in `wrangler.jsonc` (`src/store/select.ts`).
3. `src/routes/redirect.ts` validates the slug, asks the store for the link, checks expiry,
   and answers `302`.
4. Counting the click is handed to `ctx.waitUntil`: the Worker keeps running after the
   response has gone, so the visitor never waits for the write.
5. A click event goes to Analytics Engine. It's fire-and-forget.

## Layers

Each layer imports only from the layers below it:

| Layer     | Folder                       | Knows about                                               |
| --------- | ---------------------------- | --------------------------------------------------------- |
| Entry     | `src/index.ts`, `src/app.ts` | wiring: which store, which routes                         |
| Routes    | `src/routes/`                | HTTP: parse input, call domain and store, shape responses |
| Domain    | `src/domain/`                | rules: slug generation, expiry. No storage, no HTTP       |
| Storage   | `src/store/`, `src/objects/` | one interface, one adapter per Cloudflare product         |
| Telemetry | `src/telemetry/`             | logs, spans, metrics                                      |
| Shared    | `src/shared/`                | input/output schemas, safe for a browser                  |

This is "ports and adapters": routes talk to the `LinkStore` port; KV, D1 and Durable
Objects are adapters. Swapping one for another is a config change, and the same contract
tests judge each one.

## Hono is optional

Routes use [Hono](https://hono.dev), an Express-style router. It's a convenience: underneath,
a Worker is one `fetch(request, env, ctx)` function, and any router, or none, would do.

## Observability

- **Logs:** one JSON line per event (`src/telemetry/log.ts`), e.g. `link.created`, `click.failed`.
- **Traces:** automatic spans for every KV, D1 and Durable Object call, plus custom spans
  `link.create`, `link.resolve` and `store.<store>.<operation>` (`src/telemetry/spans.ts`).
- **Metrics:** a click event per redirect in Analytics Engine (`src/telemetry/metrics.ts`).

All three are switched on in `wrangler.jsonc` under `observability`, with every request sampled.
