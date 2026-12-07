# Architecture

```mermaid
flowchart LR
    Browser["Browser (React UI)"] -->|"WebSocket: chat, state, RPC"| Worker["Worker: src/server.ts"]
    Channels["Webhook / Slack"] -->|"signed POST /api/inbound/*"| Worker
    Telegram["Telegram"] -->|"/messengers/telegram/webhook"| Worker
    Mail["Email Routing"] -->|"email()"| Worker
    Worker -->|"by instance name"| DO["Assistant Durable Object<br/>(Think) + SQLite"]
    DO -->|"chat, draft"| Gateway["AI Gateway"]
    DO -->|"classify: Clef, extract: Clairic"| Gateway
    Gateway --> WAI["Workers AI"]
    DO -->|"runCode"| Sandbox["Dynamic Worker<br/>no network, NOTES only"]
    DO -.-> AE["Analytics Engine: routing decisions"]
```

## One conversation, one Durable Object

The instance name in the URL (`/agents/assistant/<name>`) picks a Durable Object. That
object is the conversation: it runs one request at a time and keeps everything in its own
SQLite database. Refresh, open a second tab, or restart the server, and you reach the same
object with the same data.

| Primitive        | Where it lives                      | Who writes it                            |
| ---------------- | ----------------------------------- | ---------------------------------------- |
| Chat history     | Think's persisted transcript        | Think, every turn                        |
| State (settings) | `this.state`, synced to every tab   | The server only, via `@callable` methods |
| Memory           | A context block with a token budget | The model, via `set_context`             |
| Notes, reminders | SQLite tables in `src/agent/store/` | Tools, keyed by tool call id             |
| Approvals        | Think's durable-pause action store  | Think, until a human decides             |
| Outbox, inbox    | SQLite tables in `src/agent/store/` | Actions, triage, inbound channels        |

## A turn, step by step

1. The browser sends a message over the WebSocket to the conversation's Durable Object.
2. Think builds the prompt: identity, memory, recent history, the response style.
3. The general model (`src/agent/models/chat.ts`) answers or calls a tool. Every model call
   goes through AI Gateway, tagged with the step (`chat`, `classify`, `extract`, `draft`).
4. Tools run in the Durable Object. `sendMessage` is an action that parks until approved.
5. The reply streams back to every connected tab.

## Layers

| Folder                         | Job                                                                |
| ------------------------------ | ------------------------------------------------------------------ |
| `src/server.ts`                | Worker entry: routes chat, inbound channels, Telegram, email       |
| `src/agent/assistant.ts`       | Thin `Think` subclass: wires models, tools, actions, state         |
| `src/agent/models/`            | The only place models are called; always through AI Gateway        |
| `src/agent/triage/`            | CP4: the cascade and the routing policy                            |
| `src/agent/sandbox/`           | CP5: Dynamic Worker runner, grants, the notes capability           |
| `src/agent/tools/`, `actions/` | One file per capability                                            |
| `src/agent/store/`             | SQLite records                                                     |
| `src/inbound/`                 | Bonus: verify, normalize, address, dedupe; one adapter per channel |
| `src/telemetry/`               | Logs, spans, metrics                                               |
| `src/shared/`                  | Browser-safe schemas                                               |
| `src/client/`                  | The UI and the inspector                                           |

The inbound channels use the same ports-and-adapters pattern as Build 1's storage: every
channel becomes one `InboundMessage`, and the agent only knows that shape.

## Observability

Logs and traces are on for every request. Custom spans: `agent.tool.<name>`,
`agent.triage` with `classify`, `extract` and `draft` children, and `inbound.<channel>`.
Each routing decision writes one Analytics Engine row (category, action, confidence).
