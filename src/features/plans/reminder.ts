import { t } from '@/i18n';
import { addDays, DAY_MINUTES, minuteText } from './dates';
import { windowSpan } from './reading-window';
import { isRecurringPlan, type ReadingPlan, type ReadingWindow } from './types';

/** How long before the end of a goal's time the second reminder can come, in minutes. */
const BEFORE_END = [30, 60, 120, 180] as const;
type BeforeEnd = typeof BEFORE_END[number];
export const hasReminder = ({ reminder }: Pick<ReadingPlan, 'reminder'>) => reminder.enabled || !!reminder.beforeEnd;

/** When a goal's time is open for `day`, in minutes from its midnight: its window, or the day itself. */
export const timeSpan = (window: ReadingWindow | undefined, day: string) => window ? windowSpan(window, day) : { start: 0, end: DAY_MINUTES };
/** The choices that fall inside the time: none half an hour or more before one that is shorter. */
export const beforeEndChoices = (window: ReadingWindow | undefined, day: string): readonly BeforeEnd[] => { const { start, end } = timeSpan(window, day); return BEFORE_END.filter((minutes) => minutes < end - start); };
/** The choice made, or the longest that the time has room for. */
export const beforeEndWithin = (window: ReadingWindow | undefined, day: string, minutes: number | undefined) => minutes === undefined ? undefined : beforeEndChoices(window, day).findLast((x) => x <= minutes);
/** A minute counted from a day's midnight, as an instant; below 0 or past 1440 it falls on another day. */
export function instant(day: string, minute: number) {
  const away = Math.floor(minute / DAY_MINUTES);
  return new Date(`${addDays(day, away)}T${minuteText(minute - away * DAY_MINUTES)}:00`);
}

const key = (minutes: number) => `m${BEFORE_END.find((x) => x === minutes) ?? 60}` as `m${BeforeEnd}`;
export const beforeEndLabel = (minutes: number) => t(`plans.beforeEnd.amount.${key(minutes)}`);
/** What its notification says: what is left of the goal's window, or of the day. */
export const beforeEndBody = (window: ReadingWindow | undefined, minutes: number) => t(`plans.beforeEnd.body.${window ? 'window' : 'day'}`, { left: t(`plans.beforeEnd.left.${key(minutes)}`) });
/** A goal's reminders in a line: «18:00 · قبل النهاية بساعة». */
export function reminderLabel(plan: ReadingPlan) {
  const { enabled, hour, minute, atStart, beforeEnd } = plan.reminder, atOpening = atStart && isRecurringPlan(plan) && plan.window;
  return [...(enabled ? [atOpening ? t('recurring.window.reminderAtStart') : minuteText(hour * 60 + minute)] : []), ...(beforeEnd ? [t(`plans.beforeEnd.short.${key(beforeEnd)}`)] : [])].join(' · ') || t('plans.detail.facts.noReminder');
}
