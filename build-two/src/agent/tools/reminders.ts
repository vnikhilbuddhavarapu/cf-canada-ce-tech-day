import { tool } from "ai";
import { z } from "zod";
import { LIMITS } from "../../shared/contracts";
import type { RemindersStore } from "../store/reminders";

// delaySeconds is in seconds, not milliseconds: models confuse the two often enough
// that the bounds catch it.
export const ScheduleReminderInput = z.object({
	message: z.string().trim().min(1).max(LIMITS.reminderMessage),
	delaySeconds: z.number().int().min(LIMITS.reminderMinSeconds).max(LIMITS.reminderMaxSeconds),
});

export type ReminderScheduler = (delaySeconds: number, reminderId: string) => Promise<string>;

export function reminderTools(
	reminders: RemindersStore,
	schedule: ReminderScheduler,
	onChange: () => void,
	now: () => number = Date.now,
) {
	return {
		scheduleReminder: tool({
			description: "Schedule a reminder that fires after a delay, even if nobody has the app open.",
			inputSchema: ScheduleReminderInput,
			execute: async ({ message, delaySeconds }, { toolCallId }) => {
				const existing = reminders.findByOperation(toolCallId);
				if (existing) return { reminder: existing, duplicate: true };
				const id = crypto.randomUUID();
				// The durable timer lives in this agent's storage; the record says what it's for.
				const scheduleId = await schedule(delaySeconds, id);
				const reminder = reminders.insert(
					{ id, message, dueAt: now() + delaySeconds * 1000, scheduleId },
					toolCallId,
				);
				onChange();
				return { reminder, duplicate: false };
			},
		}),
		listReminders: tool({
			description: "List the user's reminders.",
			inputSchema: z.object({}),
			execute: async () => ({ reminders: reminders.list() }),
		}),
	};
}
