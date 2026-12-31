import type { TajweedReminder } from './progress';

export const remindersSupported = false;
export async function requestTajweedReminders(): Promise<void> {}
export async function syncTajweedReminders(_reminders: readonly TajweedReminder[]) {}
export function observeTajweedNotifications(_open: () => void) { return () => {}; }
