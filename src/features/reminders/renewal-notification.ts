import * as Notifications from '@/features/plans/local-notifications';
import { t } from '@/i18n';
import { RENEWAL_ID } from './renewal';

let queue: Promise<unknown> = Promise.resolve();
/** Schedules the reminder to open the app at `date`, in place of the one before (none: takes it back). */
export function syncRenewal(date: Date | undefined) {
  const task = queue.catch(() => {}).then(async () => {
    const existing = (await Notifications.getAllScheduledNotificationsAsync()).some((n) => n.identifier === RENEWAL_ID);
    if (existing) await Notifications.cancelScheduledNotificationAsync(RENEWAL_ID);
    if (!date || !(await Notifications.getPermissionsAsync()).granted) return;
    await Notifications.scheduleNotificationAsync({ identifier: RENEWAL_ID,
      content: { title: t('app.renewal.title'), body: t('app.renewal.body') },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date } });
  });
  queue = task;
  return task;
}
