# Spec: team link shortener

Requirements arrive one checkpoint at a time. Each one can change which storage fits.
Your AI assistant reads the requirement from here, lays out the options, and you decide.

## The API (fixed for every checkpoint)

| Method and path               | Does                                                                                                                    |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `GET /<slug>`                 | `302` to the link's URL; `404` if unknown; `410` if expired (bonus)                                                     |
| `POST /api/links`             | Body `{ "url": "...", "slug"?: "...", "expiresInDays"?: 1-365 }` -> `201` link, `400` bad input, `409` slug taken (CP3) |
| `GET /api/links`              | `{ "links": [...] }`, newest first, each with `clicks`                                                                  |
| `GET /api/links/<slug>/stats` | One link with `clicks`, or `404`                                                                                        |
| `GET /api/health`             | `{ "ok": true, "store": "<STORE>" }`                                                                                    |

Slugs are 2-32 lowercase letters, digits or dashes. Only `http://` and `https://` URLs are
accepted. All input is validated in `src/shared/contracts.ts` before any storage is touched.

## Where the code goes

Every store implements one interface, `LinkStore` in `src/store/types.ts`. You implement
**one** store: the one you choose. `STORE` in `wrangler.jsonc` selects it.

| Store option    | File                                                                              | Binding to add in `wrangler.jsonc`                                                                                              |
| --------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Workers KV      | `src/store/kv.ts`                                                                 | `kv_namespaces`: `LINKS_KV`                                                                                                     |
| D1              | `src/store/d1.ts` (table: `migrations/0001_links.sql`)                            | `d1_databases`: `LINKS_DB`, `migrations_dir: "migrations"`                                                                      |
| Durable Objects | `src/store/durable-object.ts`, `src/objects/link.ts`, `src/objects/link-index.ts` | `durable_objects`: `LINK` (class `Link`), `LINK_INDEX` (class `LinkIndex`), plus a `migrations` entry with `new_sqlite_classes` |

Bindings need no ids: `npm run deploy` creates the KV namespace or D1 database on first deploy.

## CP0: three hardcoded links (given)

**Requirement:** `/cf`, `/docs` and `/workers` redirect.
**Already done:** `src/store/static.ts`. Run it and look at it.
**Test:** `npm run test:cp0`.

## CP1: shared links

**Requirement:** anyone on the team can create a link, and anyone else can use it right away,
from any device. Links survive a restart.

**Decision: where do links live?** Options to weigh: browser `localStorage`, Workers KV, D1,
Durable Objects.

**Implement:** `create`, `resolve`, `list`, `stats` for your store. Set `STORE`, add the binding.
**Test:** `npm run test:cp1`. Creates a link, resolves it, restarts, resolves it again, lists it.

## CP2: exact click counts, fast redirects

**Requirement:** marketing wants exact click counts, live. Redirects must stay fast: counting
must never make the visitor wait.

**Decisions:** where do counts live, and does counting block the redirect? Options to weigh:
read-modify-write in KV, an atomic `UPDATE ... SET clicks = clicks + 1` in D1, a counter in a
Durable Object, Workers Analytics Engine events.

**Implement:** `recordClick` (and `stats` if your store needs it) in your store, and the
counting step in `src/routes/redirect.ts`.
**Test:** `npm run test:cp2`. 100 redirects at the same moment must count exactly 100, and a
slow counter must not delay the redirect.

## CP3: custom slugs, one owner each

**Requirement:** people can pick their own slug (`/ceday`). If two people claim the same slug
at the same moment, exactly one gets it; the other is told it's taken.

**Decision: how do you guarantee uniqueness?** Options to weigh: KV get-then-put, a D1
`UNIQUE` / primary key constraint, a Durable Object per slug.

**Implement:** `claim` in your store, and the custom-slug branch in `src/routes/links.ts`.
**Test:** `npm run test:cp3`. 20 people claim one slug at once: exactly one `201`, nineteen `409`.

## CP4: ship it, and see it

**Requirement:** it runs on Cloudflare's network, and you can see what it does.
**Do:** `npx wrangler login`, `npm run deploy`, then check the live URL.
**Test:** `E2E_BASE_URL=https://<your-worker>.workers.dev npm run test:cp4`. Then find a
`link.resolve` span in your Worker's traces in the dashboard.

## Bonus: expiring links

**Requirement:** a link can be created with `expiresInDays`. After that it answers `410 Gone`.

**Decision: how do you expire data?** Options to weigh: KV `expiration` / `expirationTtl`, a
D1 `expires_at` column plus a Cron Trigger cleanup, a Durable Object alarm.

Expiry is always checked on read (already in `src/domain/links.ts`), so the link stops
working on time whatever cleanup you choose. Cleanup is housekeeping, not correctness.

**Implement:** the `bonus` exercises: `src/routes/links.ts`, `src/routes/redirect.ts`, and your store's expiry code.
**Test:** `npm run test:bonus`.
