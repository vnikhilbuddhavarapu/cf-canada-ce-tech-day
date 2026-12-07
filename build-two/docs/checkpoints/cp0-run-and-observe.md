# CP0: run it and watch it (10 min)

**Goal:** get the agent running and see where a conversation lives.

## The primitive

A **Durable Object** per conversation: a tiny server with its own SQLite database, found by
name. Chat streams over a WebSocket to that one object, and it saves the transcript as it goes.

## The pattern

One stateful actor per conversation. Every tab, every refresh, every reconnect reaches the
same object, so there's no cache to keep in sync and no session affinity to configure.

## Your task

Follow [`docs/setup.md`](../setup.md): `npm ci` (the `default` AI Gateway needs no setup),
`npx wrangler login`, `npm run setup:check`, `npm run dev`.

## Verify

```sh
npm run test:cp0
```

## The "why" question

> Where does this conversation live, and why does it survive a restart?

## AWS / CNCF equivalent

API Gateway WebSockets + Lambda + DynamoDB, plus session affinity or a pub/sub layer to fan
updates out to every connected client. CNCF: a stateful service on Kubernetes with Redis.

## Hints

<details><summary>Hint 1</summary>

Look at the URL the UI connects to in the browser's network tab: `/agents/assistant/<name>`.
The last part is the instance name.
</details>

<details><summary>Hint 2</summary>

`src/server.ts` routes that request with `routeAgentRequest`. The name picks the object.
</details>

<details><summary>Hint 3</summary>

The inspector's top card shows the instance name and "Storage: SQLite". Where is that SQLite,
and who else can read it?
</details>

## Try it (npm run dev)

1. Open http://localhost:5173 and send a message.
2. Open the same page in a second tab. The conversation is already there.
3. Refresh. Still there.
4. Stop `npm run dev` (Ctrl+C), start it again, refresh. Still there.
5. Click "new instance" in the header. Empty: a different name is a different object.
