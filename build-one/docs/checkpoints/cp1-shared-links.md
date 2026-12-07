# CP1: shared links (8 min)

**Goal:** anyone on the team can create a link and anyone else can use it right away, and
links survive a restart.

## The primitive

Server-side storage, reached through a **binding**. A binding is a capability you grant
the Worker in `wrangler.jsonc`: without it, the Worker can't reach the storage at all.
Cloudflare offers three that fit here: **Workers KV**, **D1** and **Durable Objects**.

## The pattern

Client state vs server state. Data that one person creates and another person reads has to
live somewhere both can reach. Links are read far more often than they're written.

## Your task

Tell your assistant: "Let's start CP1." It will lay out the options from `docs/SPEC.md`, ask
you to choose, record your choice in `DECISIONS.md`, then implement `create`, `resolve`,
`list` and `stats` for your store, add the binding and set `STORE`.

## Verify

```sh
npm run test:cp1
```

## The "why" question

> Why can't localStorage work here, even though it's the simplest?

## AWS / CNCF equivalent

KV: DynamoDB global tables, or S3 behind CloudFront. D1: RDS or Aurora Serverless.
Durable Objects: no direct match; closest is an actor framework (Orleans, Akka) or DynamoDB
with conditional writes. CNCF: Redis, etcd, PostgreSQL.

## Hints

<details><summary>Hint 1</summary>

Ask yourself who needs to see a link: only the person who made it, or everyone? Where would
the data have to live for everyone to see it?
</details>

<details><summary>Hint 2</summary>

Each store's file in `src/store/` starts with a comment on what it's good at and what it
costs. The method comments in `src/store/types.ts` say what each method must do.
</details>

<details><summary>Hint 3</summary>

The binding names are fixed: `LINKS_KV` for KV, `LINKS_DB` for D1 (with
`"migrations_dir": "migrations"`), `LINK` and `LINK_INDEX` for Durable Objects (with a
`migrations` entry listing `Link` and `LinkIndex` under `new_sqlite_classes`). No ids needed.
If the app says a binding is missing, it tells you which one.
</details>

## Try it (npm run dev)

1. Restart `npm run dev` (Ctrl+C, then run it again). The store label shows your choice.
2. Shorten https://developers.cloudflare.com/ and open the short link.
3. Open the same short link in a private window or another browser. It works there too.
4. Restart `npm run dev` again and refresh. The link is still listed.
5. Notice `/cf` no longer works: those links lived in code, and your new store started empty.
