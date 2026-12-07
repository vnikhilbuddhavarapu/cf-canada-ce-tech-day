# CP3: a human in the loop (15 min)

**Goal:** the agent can send messages, but only after you approve each one, even if you
approve an hour later after a restart.

## The primitive

A Think **action** with `kind: "durable-pause"`. When the model calls it, the call is parked
in the agent's storage and the turn ends. Nothing runs and no connection is held open.
`approveExecution()` runs it exactly once; `rejectExecution()` tells the model it was refused.

## The pattern

Durable pause and resume, with approval as a security control. The approval card shows the
arguments the server will actually run, read from the parked action, not from the chat.

## Your task

Tell your assistant "Let's start CP3". It fills in the `EXERCISE CP3` marker in
`src/agent/actions/send-message.ts`. The outbox, the approval card and the approve/reject
buttons are already built. Sending is simulated: nothing leaves the Worker.

## Verify

```sh
npm run test:cp3
```

The test parks a send, restarts the agent, approves twice and checks one message went out.

## The "why" question

> The agent waited for you for an hour. What did that cost, and why?

## AWS / CNCF equivalent

Step Functions with a callback task token, DynamoDB for state, and SNS to notify the approver.

## Hints

<details><summary>Hint 1</summary>

Without the exercise, `sendMessage` runs immediately. What two settings make it wait for a human?
</details>

<details><summary>Hint 2</summary>

`approval: true` gates every call. `kind: "durable-pause"` makes the wait survive restarts.
Add `approvalSummary` and `approvalRisk` so the card says what it's asking.
</details>

<details><summary>Hint 3</summary>

`approval` can also be a function `({ input }) => boolean`, for example to require approval
only for some recipients. Keep it `true` for this checkpoint.
</details>

## Try it (npm run dev)

1. Say "Send Dana a message saying her refund is on its way."
2. Inspector, **Approvals** tab: a card with the exact recipient and text.
3. Close the tab. Restart `npm run dev`. Open the app again: the card is still there.
4. Click **Approve**. The **Outbox** tab shows the message, and the agent confirms it in chat.
5. Try again and click **Reject**. Nothing is sent; the agent explains.
