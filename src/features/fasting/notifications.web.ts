import type { FastReminder } from './log';

export const remindersSupported = false;
export async function requestFastingReminders(): Promise<void> {}
export async function syncFastingReminders(_reminders: readonly FastReminder[], _offset: number) {}
export function observeFastingNotifications(_open: () => void) { return () => {}; }
