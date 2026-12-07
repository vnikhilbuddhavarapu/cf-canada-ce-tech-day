# Bonus: choose your trigger

**Goal:** the agent does its job with nobody in the chat window. Pick one or more channels.

## The pattern

Every trigger is untrusted input, so verify first. Then normalize it to one shape
(`InboundMessage`), pick the agent instance by name, ignore repeats (every channel delivers
at least once), acknowledge fast, and do the slow work after. It's Build 1's ports and
adapters again: one interface, one adapter per channel.

Webhook and Slack go through our pipeline (`src/inbound/pipeline.ts`). Telegram and email
use built-in paths in Think and the Agents SDK, which do the same steps for you.

## Shared first: addressing and dedupe

The `EXERCISE BONUS` markers in `src/inbound/address.ts` (`instanceFor`) and
`src/inbound/dedupe.ts` (`firstDelivery`). Needed by webhook and Slack.

## The menu

| Channel  | Effort  | You need                                               | Markers                                                     | Points |
| -------- | ------- | ------------------------------------------------------ | ----------------------------------------------------------- | ------ |
| Webhook  | ~10 min | Nothing                                                | `BONUS-WEBHOOK` in `src/inbound/adapters/webhook.ts`        | 200    |
| Schedule | ~10 min | Nothing                                                | `BONUS-SCHEDULE` in `assistant.ts` (`getScheduledTasks`)    | 200    |
| Telegram | ~20 min | A Telegram account, a bot from BotFather, a public URL | `BONUS-TELEGRAM` in `assistant.ts` (`getMessengers`)        | 300    |
| Email    | ~25 min | A domain on your account with Email Routing            | `BONUS-EMAIL` in `server.ts` and `assistant.ts` (`onEmail`) | 400    |
| Slack    | ~25 min | A personal Slack workspace you admin, a Slack app      | `BONUS-SLACK` in `src/inbound/adapters/slack.ts`            | 400    |

Secrets go in `.dev.vars` (see `.dev.vars.example`) and `npx wrangler secret put` when
deployed. Never in code.

## Verify

```sh
npm run test:bonus
```

Recorded, signed fixtures only: no real Telegram, Slack or email service is called.

## The "why" question

> Nobody had the app open. How did the agent still do its job, and how did it know the message was real?

## AWS / CNCF equivalent

API Gateway + Lambda per channel, SES for email, SNS/SQS for fan-out, EventBridge Scheduler,
and your own Slack or Telegram bot hosting.

## Hints

<details><summary>Hint 1</summary>

Webhook: the signature is `sha256=` + HMAC-SHA256 of `"<timestamp>.<body>"` with
`WEBHOOK_SECRET`. Reject old timestamps too, or someone can replay a captured request.
</details>

<details><summary>Hint 2</summary>

Dedupe key: `"<channel>:<messageId>"`. `inbox.recordOnce(key, message)` is true only the
first time. Instance name: channel plus a cleaned-up sender, valid for `InstanceNameSchema`.
</details>

<details><summary>Hint 3</summary>

Schedule: `{ weekdayDigest: { schedule: "every weekday at 09:00", timezone: "America/Toronto", handler: async ({ idempotencyKey }) => this.writeDigest(idempotencyKey) } }`.
Telegram: `telegramMessenger({ token, userName, secretToken })` from secrets, or `{}` if unset.
</details>

## Try it

- **Webhook:** set `WEBHOOK_SECRET` in `.dev.vars`, restart `npm run dev`, run
  `npm run send:webhook`. Switch to instance `webhook-dana-example-com`: Inbox and Outbox.
- **Schedule:** the **Reminders** tab shows nothing new, but `listSchedules` has the digest;
  the facilitator can show it firing on a deployed Worker.
- **Telegram:** deploy (or `cloudflared tunnel --url http://localhost:5173`), call Telegram's
  `setWebhook` with `https://<your-url>/messengers/telegram/webhook` and your secret token,
  then message your bot.
- **Email:** deploy, add an Email Routing rule sending `support@<your-domain>` to the Worker,
  and email it from your own address. The reply arrives in the same thread.
- **Slack:** deploy, set the app's Event Subscriptions URL to
  `https://<your-worker>/api/inbound/slack`, subscribe to `message.im`, and DM the bot.
