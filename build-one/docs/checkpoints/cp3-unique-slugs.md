# CP3: custom slugs, one owner each (7 min)

**Goal:** people can pick their own slug, like `/ceday`. If two people claim it at the same
moment, exactly one wins and the other is told it's taken.

## The primitive

Something that can decide "first one wins" atomically: a database constraint, or a single
object that handles one request at a time.

## The pattern

Strong vs eventual consistency, race conditions, atomicity. "Check if it's free, then save
it" is two steps. Between them, someone else can do the same check and also see "free".

## Your task

Tell your assistant: "Let's start CP3." It lays out the options, you choose, it records the
decision, then implements `claim` in your store and the custom-slug branch in
`src/routes/links.ts` (answer `409` when the slug is taken).

## Verify

```sh
npm run test:cp3
```

The test has 20 people claim the same slug at once and expects exactly one `201` and
nineteen `409`, three times over.

## The "why" question

> Why does get-then-put fail even if each step is correct?

## AWS / CNCF equivalent

DynamoDB `PutItem` with `attribute_not_exists(slug)`, or a unique index in RDS / Aurora.
CNCF: etcd compare-and-swap, PostgreSQL `UNIQUE`.

## Hints

<details><summary>Hint 1</summary>

Who decides the winner in your design: your code, after looking, or the storage itself, in
one step?
</details>

<details><summary>Hint 2</summary>

D1: `slug` is already the primary key. `INSERT ... ON CONFLICT (slug) DO NOTHING` never
throws on a duplicate, and `meta.changes` tells you whether your row was the one written.
</details>

<details><summary>Hint 3</summary>

Durable Objects: every claim for `/ceday` reaches the same `Link` object, which handles one
request at a time, so "check, then save" inside it is safe. KV can't do this: there is no
compare-and-set.
</details>

## Try it (npm run dev)

1. Restart `npm run dev` and open http://localhost:8787 in two tabs.
2. In tab one, shorten any URL with the custom slug `ceday`.
3. In tab two, try `ceday` again with a different URL. You get "already taken".
4. Open http://localhost:8787/ceday. It goes to the first URL.
