import { t } from '@/i18n';
import { addDays, DAY_MINUTES, minuteText } from './dates';
import { prayerMinute, type DayClock } from '../prayers/day-clock';
import { PRAYERS } from '../prayers/times';
import { followsPrayers, windowSpan } from './reading-window';
import { isRecurringPlan, isSequentialPlan, type ReadingPlan, type ReadingWindow } from './types';

/** How long before the end of a goal's time the second reminder can come, in minutes. */
const BEFORE_END = [30, 60, 120, 180] as const;
type BeforeEnd = typeof BEFORE_END[number];
export const hasReminder = ({ reminder }: Pick<ReadingPlan, 'reminder'>) => reminder.enabled || !!reminder.beforeEnd;

/** The five prayers a wird can follow (sunrise is not one), and how long after the adhan its reminder can come. */
export const FIVE_PRAYERS = PRAYERS.filter((prayer) => prayer !== 'sunrise');
export const AFTER_PRAYER = [15, 30, 60] as const;
/** On Friday the khutba and the prayer take longer than any other noon's. */
export const FRIDAY_NOON = 60;
/** When each comes on `day`, in minutes from its midnight; one the night pushes past the day's end is left out. Nothing while no place says when the prayers are. */
export const afterPrayerMinutes = (delay: number, day: string, clock: DayClock = prayerMinute) => FIVE_PRAYERS.flatMap((prayer) => {
  const at = clock(prayer, day), friday = prayer === 'dhuhr' && new Date(`${day}T12:00:00Z`).getUTCDay() === 5;
  const minute = at === undefined ? DAY_MINUTES : at + (friday ? Math.max(FRIDAY_NOON, delay) : delay);
  return minute < DAY_MINUTES ? [{ prayer, minute }] : [];
});
/** Whether any of a goal's times changes with the prayers'. */
export const planFollowsPrayers = (plan: ReadingPlan) => isRecurringPlan(plan) ? followsPrayers(plan.window) : isSequentialPlan(plan) && !!plan.reminder.afterPrayers;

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
  const { enabled, hour, minute, atStart, beforeEnd, afterPrayers } = plan.reminder, atOpening = atStart && isRecurringPlan(plan) && plan.window;
  return [...(enabled ? [atOpening ? t('recurring.window.reminderAtStart') : afterPrayers ? t('plans.afterPrayers.each') : minuteText(hour * 60 + minute)] : []), ...(beforeEnd ? [t(`plans.beforeEnd.short.${key(beforeEnd)}`)] : [])].join(' · ') || t('plans.detail.facts.noReminder');
}
