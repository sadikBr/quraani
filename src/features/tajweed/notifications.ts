import { Platform } from 'react-native';
import { isRunningInExpoGo } from 'expo';
import * as Notifications from '@/features/plans/local-notifications';
import { ReminderSetupError } from '@/features/plans/reminder-errors';
import { t } from '@/i18n';
import { REMINDER_PREFIX, type TajweedReminder } from './progress';

export const remindersSupported = true;

let channelResult: Promise<string | undefined> | undefined;
function channel(): Promise<string | undefined> {
  // Expo Go's channel manager can be missing; its built-in fallback channel is used instead.
  if (Platform.OS !== 'android' || isRunningInExpoGo()) return Promise.resolve(undefined);
  channelResult ??= Notifications.setNotificationChannelAsync('tajweed', { name: t('tajweed.days.channel'), importance: Notifications.AndroidImportance.DEFAULT })
    .then((result) => (result ? 'tajweed' : undefined))
    .catch((error) => {
      if (error instanceof Error && /NotificationsChannelsProvider/.test(error.message)) return undefined;
      channelResult = undefined;
      throw new ReminderSetupError('unavailable');
    });
  return channelResult;
}
const allowed = (permission: Awaited<ReturnType<typeof Notifications.getPermissionsAsync>>) =>
  permission.granted || permission.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;

/** Asks for notifications when the reminder is turned on. */
export async function requestTajweedReminders(): Promise<void> {
  try {
    await channel();
    if (!allowed(await Notifications.requestPermissionsAsync())) throw new ReminderSetupError('permission');
  } catch (error) {
    throw error instanceof ReminderSetupError ? error : new ReminderSetupError('unavailable');
  }
}

let queue: Promise<unknown> = Promise.resolve();
/** Replaces the scheduled reminders of the lessons with the ones wanted now; other notifications are left alone. */
export function syncTajweedReminders(reminders: readonly TajweedReminder[]) {
  const task = queue.catch(() => {}).then(async () => {
    const wanted = reminders.length && allowed(await Notifications.getPermissionsAsync()) ? reminders : [];
    const existing = (await Notifications.getAllScheduledNotificationsAsync()).filter((n) => n.identifier.startsWith(REMINDER_PREFIX));
    const keep = new Set(wanted.map((n) => n.id));
    for (const n of existing) if (!keep.has(n.identifier)) await Notifications.cancelScheduledNotificationAsync(n.identifier);
    const channelId = wanted.length ? await channel() : undefined;
    for (const n of wanted) {
      if (existing.some((x) => x.identifier === n.id)) continue;
      await Notifications.scheduleNotificationAsync({ identifier: n.id, content: { title: t('tajweed.title'), body: t('tajweed.days.body'), data: { tajweed: true } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: n.date, ...(channelId ? { channelId } : {}) } });
    }
  });
  queue = task;
  return task;
}

/** Opens the course when a reminder of it is tapped. */
export function observeTajweedNotifications(open: () => void) {
  const handle = (response: Notifications.NotificationResponse | null) => {
    if (response?.notification.request.content.data?.tajweed === true) { open(); Notifications.clearLastNotificationResponse(); }
  };
  const subscription = Notifications.addNotificationResponseReceivedListener(handle);
  handle(Notifications.getLastNotificationResponse());
  return () => subscription.remove();
}
