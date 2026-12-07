import type { Reminder } from "../../shared/contracts";
import type { RemindersStore } from "../store/reminders";

export type ReminderDuePayload = { reminderId: string };

/**
 * Runs when the durable schedule fires, with or without connected clients. Schedules are
 * delivered at least once, so completion is a pending -> completed transition that only
 * succeeds once; a duplicate or cancelled delivery returns null.
 */
export function completeDueReminder(
	reminders: RemindersStore,
	payload: ReminderDuePayload,
	now = Date.now(),
): Reminder | null {
	return reminders.complete(payload.reminderId, now);
}
