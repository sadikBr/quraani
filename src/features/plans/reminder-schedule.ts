import { portionsReadOn } from './engine';
import { memorizationSchedule } from './memorization';
import { addDays, DAY_MINUTES, localDate } from './dates';
import { isMemorizationPlan, isRecurringPlan, isRevisionPlan, isSequentialPlan, type ReadingPlan } from './types';
import { revisionReminderDays } from './revision';
import { afterPrayerMinutes, beforeEndBody, hasReminder, instant, timeSpan } from './reminder';
import { calendarWeekday, occurrenceProgress, scheduledOn } from './recurring';
import { t } from '@/i18n';

export const REMINDER_PREFIX = 'quranni-plan:';
/** How many reminders are scheduled at most, all goals together: three weeks of a wird's five a day and another goal's. */
export const PLAN_REMINDER_LIMIT = 126;
/** The coming days whose portion is still to be done, as far as a month ahead. */
function waitingDays(plan: ReadingPlan, today: string): string[] {
  const month = (from: number) => Array.from({ length: 30 - from }, (_, i) => addDays(today, i + from));
  if (isMemorizationPlan(plan)) return plan.status === 'active' ? memorizationSchedule(plan, today).map((s) => s.date).filter((day) => day < addDays(today, 30)) : [];
  if (isRevisionPlan(plan)) return revisionReminderDays(plan, today, 30);
  // From yesterday's, whose window may stay open past midnight, to those of the coming month, the first of which may open tonight.
  if (isRecurringPlan(plan)) return plan.status === 'active' ? [...month(-1), addDays(today, 30)].filter((day) => scheduledOn(plan, day) && !occurrenceProgress(plan, day).done) : [];
  if (plan.status === 'paused' || plan.status === 'archived' || (plan.status === 'completed' && !plan.repeat)) return [];
  const first = plan.status === 'completed' && plan.cycle.completedOn ? addDays(plan.cycle.completedOn, 1)
    : plan.goal.type === 'khatma' ? plan.cycle.sessions.find((s) => s.end > plan.cycle.cursor)?.date ?? plan.startDate : plan.startDate;
  return month(0).filter((day) => day >= plan.startDate && day >= first && (plan.goal.type !== 'wird' || day >= plan.cycle.availableDate) && plan.weekdays.includes(calendarWeekday(day)));
}
/**
 * The minutes a goal's reminders come at for `day`, from its midnight. The first ones at its hour
 * within the window, or as the window opens, which is also where an hour goes that the prayer times
 * left outside it; or after each prayer (at the hour, where no place says when they are). The last a
 * while before the end, unless another comes with it or the time is too short.
 */
function reminderMinutes(plan: ReadingPlan, day: string) {
  const { enabled, hour, minute, atStart, beforeEnd, afterPrayers } = plan.reminder, at = hour * 60 + minute, window = isRecurringPlan(plan) ? plan.window : undefined;
  const { start, end } = timeSpan(window, day), prayers = enabled && afterPrayers && isSequentialPlan(plan) ? afterPrayerMinutes(afterPrayers, day).map((x) => x.minute) : [];
  const first = !enabled || prayers.length ? undefined : window && atStart ? start : [at - DAY_MINUTES, at, at + DAY_MINUTES].find((x) => x >= start && x < end) ?? start;
  const last = beforeEnd && end - beforeEnd > start && end - beforeEnd !== first && !prayers.includes(end - beforeEnd) ? end - beforeEnd : undefined;
  return { first, prayers, last };
}
export function planReminderQueue(plans: ReadingPlan[], now: Date) {
  const today = localDate(now);
  return plans.flatMap(plan => {
    if (!hasReminder(plan)) return [];
    const window = isRecurringPlan(plan) ? plan.window : undefined;
    const body = t(`plans.reminders.body.${isMemorizationPlan(plan) ? 'memorization' : isRevisionPlan(plan) ? 'revision' : 'reading'}`);
    return waitingDays(plan, today).flatMap(day => {
      const { first, ...rest } = reminderMinutes(plan, day);
      // A khatma that is behind has more to read, but a wird read today is enough to be left alone.
      const { prayers, last } = isSequentialPlan(plan) && portionsReadOn(plan, day) ? { prayers: [], last: undefined } : rest;
      return [...(first === undefined ? [] : [{ minute: first, body }]), ...prayers.map((minute) => ({ minute, body: t('plans.afterPrayers.body') })), ...(last === undefined ? [] : [{ minute: last, body: beforeEndBody(window, plan.reminder.beforeEnd!) }])].flatMap(({ minute, body }) => {
        const date = instant(day, minute);
        return date.getTime() > now.getTime() ? [{ id: `${REMINDER_PREFIX}${plan.id}:${day}:${date.getTime()}`, planId: plan.id, date, title: plan.name, body }] : [];
      });
    });
  }).sort((a, b) => a.date.getTime() - b.date.getTime() || a.id.localeCompare(b.id)).slice(0, PLAN_REMINDER_LIMIT);
}
