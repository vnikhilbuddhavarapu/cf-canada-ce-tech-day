import { runInDurableObject } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { startedAgent } from "../helpers";

describe("bonus-schedule: the agent wakes itself", () => {
	it("declares a weekday morning task with a timezone", async () => {
		const stub = await startedAgent("digest");
		const tasks = await runInDurableObject(stub, (agent) => agent.getScheduledTasks());
		const [task] = Object.values(tasks);
		expect(task).toMatchObject({ schedule: expect.stringMatching(/weekday/) });
		expect(task && "timezone" in task && task.timezone).toBeTruthy();
	});

	it("arms a durable schedule for it when the agent starts", async () => {
		const stub = await startedAgent("digest");
		const schedules = await runInDurableObject(stub, (agent) => agent.listSchedules());
		expect(schedules.length).toBeGreaterThan(0);
	});

	it("posts one digest per occurrence, even if the occurrence runs twice", async () => {
		const stub = await startedAgent("digest");
		const outbox = await runInDurableObject(stub, async (agent) => {
			const task = Object.values(await agent.getScheduledTasks())[0];
			if (!task || !("handler" in task) || !task.handler)
				throw new Error("no handler task declared");
			const run = {
				taskId: "weekdayDigest",
				idempotencyKey: "weekdayDigest:2026-12-09T14:00:00Z",
				occurrenceKey: "2026-12-09T14:00:00Z",
			};
			await task.handler(run as Parameters<typeof task.handler>[0]);
			await task.handler(run as Parameters<typeof task.handler>[0]);
			return agent.listOutbox();
		});
		expect(outbox).toHaveLength(1);
		expect(outbox[0]).toMatchObject({ source: "schedule" });
	});
});
