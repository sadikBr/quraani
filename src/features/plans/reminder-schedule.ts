import { memorizationSchedule } from './memorization';
import { addDays, DAY_MINUTES, localDate, minuteText } from './dates';
import { isMemorizationPlan, isRecurringPlan, isRevisionPlan, type ReadingPlan, type RecurringPlan } from './types';
import { revisionReminderDays } from './revision';
import { windowSpan } from './reading-window';
import { occurrenceProgress, scheduledOn } from './recurring';
import { t } from '@/i18n';

export const REMINDER_PREFIX = 'quranni-plan:';
/** How many reminders are scheduled at most, all goals together. */
export const PLAN_REMINDER_LIMIT = 48;
/** When a recurring reading's reminder for `day` comes: at its hour within the window, or as the window opens, which is also where an hour goes that the prayer times left outside it. */
function recurringReminder(plan: RecurringPlan, day: string) {
  const { window, reminder } = plan, at = reminder.hour * 60 + reminder.minute, span = window && windowSpan(window, day);
  const minute = !span ? at : (reminder.atStart ? undefined : [at - DAY_MINUTES, at, at + DAY_MINUTES].find((x) => x >= span.start && x < span.end)) ?? span.start;
  const away = Math.floor(minute / DAY_MINUTES);
  return new Date(`${addDays(day, away)}T${minuteText(minute - away * DAY_MINUTES)}:00`);
}
export function planReminderQueue(plans: ReadingPlan[], now: Date) {
  const today = localDate(now);
  return plans.flatMap(plan => {
    if (isMemorizationPlan(plan)) {
      if (!plan.reminder.enabled || plan.status !== 'active') return [];
      return memorizationSchedule(plan, today).filter(s => s.date < addDays(today, 30)).flatMap(s => {
        const date = new Date(`${s.date}T${String(plan.reminder.hour).padStart(2, '0')}:${String(plan.reminder.minute).padStart(2, '0')}:00`);
        return date.getTime() > now.getTime() ? [{ id: `${REMINDER_PREFIX}${plan.id}:${s.date}:${date.getTime()}`, planId: plan.id, date, title: plan.name, body: t('plans.reminders.body.memorization') }] : [];
      });
    }
    if (isRevisionPlan(plan)) return revisionReminderDays(plan, today, 30).flatMap(day => {
      const date = new Date(`${day}T${String(plan.reminder.hour).padStart(2, '0')}:${String(plan.reminder.minute).padStart(2, '0')}:00`);
      return date.getTime() > now.getTime() ? [{ id: `${REMINDER_PREFIX}${plan.id}:${day}:${date.getTime()}`, planId: plan.id, date, title: plan.name, body: t('plans.reminders.body.revision') }] : [];
    });
    if (isRecurringPlan(plan)) {
      if (!plan.reminder.enabled || plan.status !== 'active') return [];
      // From yesterday's, which may open tonight or stay open past midnight, to those of the coming month.
      return Array.from({ length: 32 }, (_, i) => addDays(today, i - 1)).flatMap(day => {
        if (!scheduledOn(plan, day) || occurrenceProgress(plan, day).done) return [];
        const date = recurringReminder(plan, day);
        return date.getTime() > now.getTime() ? [{ id: `${REMINDER_PREFIX}${plan.id}:${day}:${date.getTime()}`, planId: plan.id, date, title: plan.name, body: t('plans.reminders.body.reading') }] : [];
      });
    }
    if (!plan.reminder.enabled || plan.status === 'paused' || plan.status === 'archived' || (plan.status === 'completed' && !plan.repeat)) return [];
    const first = plan.status === 'completed' && plan.cycle.completedOn ? addDays(plan.cycle.completedOn, 1)
      : plan.goal.type === 'khatma' ? plan.cycle.sessions.find(s => s.end > plan.cycle.cursor)?.date ?? plan.startDate : plan.startDate;
    return Array.from({ length: 30 }, (_, i) => addDays(today, i)).flatMap(day => {
      if (day < plan.startDate || day < first || (plan.goal.type === 'wird' && day < plan.cycle.availableDate)) return [];
      const date = new Date(`${day}T${String(plan.reminder.hour).padStart(2, '0')}:${String(plan.reminder.minute).padStart(2, '0')}:00`);
      if (date.getTime() <= now.getTime() || !plan.weekdays.includes(date.getDay())) return [];
      return [{ id: `${REMINDER_PREFIX}${plan.id}:${day}:${date.getTime()}`, planId: plan.id, date, title: plan.name, body: t('plans.reminders.body.reading') }];
    });
  }).sort((a, b) => a.date.getTime() - b.date.getTime() || a.id.localeCompare(b.id)).slice(0, PLAN_REMINDER_LIMIT);
}
