import { useEffect } from 'react';
import { useAdhkar } from '@/features/adhkar/provider';
import { adhkarReminderQueue } from '@/features/adhkar/progress';
import { fastingReminderQueue } from '@/features/fasting/log';
import { useFasting } from '@/features/fasting/provider';
import { halaqaReminderQueue } from '@/features/halaqat/model';
import { useHalaqat, useMembership } from '@/features/halaqat/provider';
import { usePlans } from '@/features/plans/provider';
import { planReminderQueue } from '@/features/plans/reminder-schedule';
import { usePrayers } from '@/features/prayers/provider';
import { alertsRenewal, prayerAlerts } from '@/features/prayers/settings';
import { tajweedReminderQueue } from '@/features/tajweed/progress';
import { useTajweed } from '@/features/tajweed/provider';
import { remindersRenewal } from './renewal';
import { syncRenewal } from './renewal-notification';

/**
 * Keeps one reminder to open the app, a day before the goals', the adhkar's, the tajweed lessons', the
 * fasts' or the halaqat's reminders run out. Worked out again on every change and each return to the app.
 */
export function ReminderRenewalObserver() {
  const { plans, ready: plansReady, today } = usePlans();
  const { state: adhkar, ready: adhkarReady } = useAdhkar();
  const { state: halaqat, ready: halaqatReady } = useHalaqat();
  const { state: tajweed, lessons, ready: tajweedReady } = useTajweed();
  const { state: fasting, ready: fastingReady } = useFasting();
  const { signedIn, membership } = useMembership();
  // `revision` counts the returns to the app.
  const { state: prayers, ready: prayersReady, revision } = usePrayers();
  const ready = plansReady && adhkarReady && tajweedReady && fastingReady && halaqatReady && prayersReady && signedIn !== undefined;
  useEffect(() => {
    if (!ready) return;
    // Once a burst of changes settles (counting a dhikr changes the adhkar at each tap).
    const timer = setTimeout(() => {
      const now = new Date();
      const members = membership.joined.flatMap((j) => {
        const before = membership.reminders[j.halaqa.id];
        return before === undefined ? [] : [{ halaqa: j.halaqa, before }];
      });
      const date = remindersRenewal({
        plans: planReminderQueue(plans, now).map((r) => r.date),
        adhkar: adhkarReminderQueue(adhkar, now).map((r) => r.date),
        tajweed: tajweedReminderQueue(tajweed, lessons, now).map((r) => r.date),
        fasting: fastingReminderQueue(fasting, prayers.hijriOffset, today, now).map((r) => r.date),
        halaqat: signedIn ? halaqaReminderQueue(halaqat, now, undefined, members).map((r) => r.date) : [],
        prayers: alertsRenewal(prayerAlerts(prayers, now, { days: 14, native: false, nativeDays: 30 }), now)?.date,
      }, now);
      void syncRenewal(date).catch(() => {});
    }, 2000);
    return () => clearTimeout(timer);
  }, [ready, plans, adhkar, tajweed, lessons, fasting, halaqat, membership.joined, membership.reminders, signedIn, prayers, today, revision]);
  return null;
}
