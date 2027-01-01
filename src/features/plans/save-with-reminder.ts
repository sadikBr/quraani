import type { ReadingPlan } from './types';
import { hasReminder } from './reminder';
import { ReminderSetupError, type ReminderIssue } from './reminder-errors';

/** Reminder setup is optional; storage failures must still reject the save. */
export async function saveWithReminder<T extends ReadingPlan>(
  plan: T,
  persist: (saved: T) => Promise<void>,
  request?: () => Promise<void>,
): Promise<ReminderIssue | undefined> {
  let issue: ReminderIssue | undefined;
  if (hasReminder(plan) && request) {
    try { await request(); }
    catch (error) {
      issue = error instanceof ReminderSetupError ? error.issue : 'unavailable';
      plan = { ...plan, reminder: { ...plan.reminder, enabled: false, beforeEnd: undefined } };
    }
  }
  await persist(plan);
  return issue;
}
