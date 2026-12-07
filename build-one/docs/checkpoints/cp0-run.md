# CP0: run it (3 min)

**Goal:** get the shortener running locally and see three links redirect.

## The primitive

A **Worker**: your code, running on Cloudflare's network in front of every request. It
starts in milliseconds and keeps nothing between requests.

## The pattern

Stateless compute. The three links live in the code (`src/store/static.ts`), so every copy of
the Worker, everywhere, already has them. No storage needed. Config is not state, though:
there's no way to add a link without changing code.

## Your task

Nothing to build. Run it and look around:

```sh
npm ci
npm run dev
```

## Verify

```sh
npm run test:cp0
```

## The "why" question

> To add a link today, what do you have to do? What's wrong with that?

## AWS / CNCF equivalent

A Lambda function (or a container) with a hardcoded routing table or a baked-in ConfigMap.

## Hints

<details><summary>Hint 1</summary>

Open `src/store/static.ts`. Where is the `/cf` link defined?
</details>

<details><summary>Hint 2</summary>

Try creating a link in the UI. Read the error message. Which file would you have to edit?
</details>

<details><summary>Hint 3</summary>

Think about who on a team can change that file, and how long it takes for a change to reach
every visitor.
</details>

## Try it (npm run dev)

1. Open http://localhost:8787. The store label says `static`.
2. Open http://localhost:8787/cf in a new tab. You land on cloudflare.com.
3. Try http://localhost:8787/nope. You get a `404`.
4. In the form, try to shorten any URL. You get "The static store is read-only". That's CP1's problem.
