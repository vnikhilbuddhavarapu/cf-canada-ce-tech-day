# CP2: exact click counts, fast redirects (7 min)

**Goal:** count every click exactly, live, without slowing the redirect down.

## The primitive

Two of them:

- **Where the count lives.** Your store from CP1 may or may not be good at many writes to
  the same item at the same time.
- **`ctx.waitUntil()`**: lets the Worker keep working after it has sent the response, so the
  visitor gets their redirect immediately and the count is written afterwards.

## The pattern

Lost updates and async side effects. A counter is "read the number, add one, write it back".
If two clicks do that at the same moment, they can both read 7 and both write 8. Some stores
can add one in a single step; some can't. And the visitor shouldn't wait for any of it.

## Your task

Tell your assistant: "Let's start CP2." It lays out the options, you choose, it records the
decision, then implements `recordClick` in your store and the counting step in
`src/routes/redirect.ts`.

## Verify

```sh
npm run test:cp2
```

The test sends 100 redirects at the same moment and expects exactly 100 clicks. It also uses a
deliberately slow counter and checks the redirect doesn't wait for it.

## The "why" question

> Why does KV lose clicks under load? When would Analytics Engine be the right answer anyway?

## AWS / CNCF equivalent

DynamoDB `UpdateItem` with `ADD` (atomic counter), an RDS `UPDATE ... + 1`, or Kinesis +
Timestream for analytics events. CNCF: Redis `INCR`, or Prometheus counters for metrics.

## Hints

<details><summary>Hint 1</summary>

Does your store have a way to add one in a single step, or only "read, then write"? What
happens between those two steps when 100 people click at once?
</details>

<details><summary>Hint 2</summary>

In a Hono route, the execution context is `c.executionCtx`. Anything passed to
`c.executionCtx.waitUntil(promise)` keeps running after the response is returned. Catch its
errors and log them, so a failed count never turns into a failed redirect.
</details>

<details><summary>Hint 3</summary>

D1: `UPDATE links SET clicks = clicks + 1 WHERE slug = ?`. Durable Object: the `Link` object
for that slug runs one request at a time, so its own SQL update can't be interleaved. KV has
no atomic increment.
</details>

## Try it (npm run dev)

1. Restart `npm run dev` and open http://localhost:8787.
2. Create a link, then open the short link five times.
3. Watch the click count in the table go up (it refreshes every 2 seconds).
4. Open http://localhost:8787/api/links/<your-slug>/stats to see the raw count.
