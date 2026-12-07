# Bonus: links that expire

**Goal:** a link created with `expiresInDays` stops working after that many days and answers
`410 Gone`.

## The primitive

Each store has its own way to forget data on a schedule:

- **KV `expiration`**: KV deletes the key itself. It won't accept an expiry less than 60
  seconds away.
- **D1 + Cron Trigger**: an `expires_at` column, and a scheduled job that deletes old rows.
- **Durable Object alarm**: a durable timer owned by the object; it fires even if nobody visits.

## The pattern

TTLs, scheduled work, alarms. The app already checks expiry on every read
(`src/domain/links.ts`), so a link stops working on time no matter which cleanup you choose.
Cleanup is housekeeping, not correctness.

## Your task

Tell your assistant: "Let's do the bonus." It lays out the options, you choose, it records the
decision, then implements the `bonus` exercises: the expiry step in `src/routes/links.ts`, the
`410` in `src/routes/redirect.ts`, and your store's cleanup (`expiryOptions` in `kv.ts`,
`removeExpired` in `d1.ts` plus the `triggers` entry in `wrangler.jsonc`, or the alarm in
`src/objects/link.ts`).

## Verify

```sh
npm run test:bonus
```

The test moves a fake clock forward two days instead of waiting, then expects `410`.

## The "why" question

> Which option deletes data, and which just hides it?

## AWS / CNCF equivalent

DynamoDB TTL (deletes in the background, sometimes days later), an EventBridge schedule
running a Lambda against RDS, or a Step Functions wait state. CNCF: Redis `EXPIRE`, a Kubernetes CronJob.

## Hints

<details><summary>Hint 1</summary>

The route turns `expiresInDays` into a timestamp with `expiryFrom` from `src/domain/links.ts`,
and the redirect uses `isExpired` from the same file.
</details>

<details><summary>Hint 2</summary>

Between "expired" and "cleaned up", what does each store still hold? Who could still read it?
</details>

<details><summary>Hint 3</summary>

KV: `put(key, value, { expiration: <seconds since 1970> })`. D1: `DELETE FROM links WHERE
expires_at <= ?`, run from the `scheduled` handler in `src/index.ts`. Durable Object:
`this.ctx.storage.setAlarm(expiresAt)` and an `alarm()` method that deletes the row.
</details>

## Try it (npm run dev)

1. Restart `npm run dev` and create a link with "Expires in days" set to 1.
2. The table shows its expiry time. The link still redirects.
3. D1 only: run `curl http://localhost:8787/cdn-cgi/local/scheduled` and look for a
   `links.cleanup` log line in the dev server's terminal.
4. Run `npm run test:bonus` to see the `410` without waiting a day.
