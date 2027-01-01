import { t } from '@/i18n';
import { prayerMinute, type DayClock } from '../prayers/day-clock';
import { isPrayerId } from '../prayers/times';
import { addDays, DAY_MINUTES, minuteText } from './dates';
import type { ReadingWindow } from './types';

/** After a window closes, how long a reading begun in it can still be finished and saved (or taken back). */
export const WINDOW_GRACE = 120;
export const validWindow = (window: unknown): window is ReadingWindow => {
  const { from, to, fromPrayer, toPrayer, eve } = (window ?? {}) as ReadingWindow;
  return [from, to].every((x) => Number.isInteger(x) && x >= 0 && x < DAY_MINUTES) && from !== to
    && [fromPrayer, toPrayer].every((x) => x === undefined || isPrayerId(x)) && (eve === undefined || typeof eve === 'boolean');
};
/** Whether an end of it is a prayer, whose time changes from day to day. */
export const followsPrayers = (window: ReadingWindow | undefined) => !!(window?.fromPrayer || window?.toPrayer);

/** When it is open for the reading of `day`, in minutes from that day's midnight: below 0 is the evening before, from 1440 on the day after. */
export function windowSpan(window: ReadingWindow, day: string, clock: DayClock = prayerMinute): { start: number; end: number } {
  const from = (on: string) => (window.fromPrayer && clock(window.fromPrayer, on)) ?? window.from;
  const to = (on: string) => (window.toPrayer && clock(window.toPrayer, on)) ?? window.to;
  const start = from(day), end = to(day);
  // From a prayer to the same one is a whole day, though it may come a minute earlier on the next.
  if (end > start && !(window.fromPrayer && window.fromPrayer === window.toPrayer)) return { start, end };
  if (window.eve && end > 0) return { start: from(addDays(day, -1)) - DAY_MINUTES, end };
  return { start, end: to(addDays(day, 1)) + DAY_MINUTES };
}
/** Whether it runs past midnight, and so touches two days (ending at midnight itself does not). */
export const windowCrosses = (window: ReadingWindow, day: string, clock?: DayClock) => {
  const { start, end } = windowSpan(window, day, clock);
  return start < 0 || end > DAY_MINUTES;
};
/** The day it opens on for the reading of `day`: the one before, when it opens on its eve. */
export const opensOn = (window: ReadingWindow | undefined, day: string) => window && windowSpan(window, day).start < 0 ? addDays(day, -1) : day;
/** Whether a time of the day falls in it. */
export function inWindow(window: ReadingWindow, minute: number, day: string, clock?: DayClock) {
  const { start, end } = windowSpan(window, day, clock);
  return [-DAY_MINUTES, 0, DAY_MINUTES].some((shift) => minute + shift >= start && minute + shift < end);
}

const endText = (minute: number, prayer: ReadingWindow['fromPrayer']) => prayer ? t(`prayers.names.${prayer}`) : minuteText(minute);
/** «من المغرب إلى الفجر», «من 21:00 إلى 23:00». */
export const windowLabel = ({ from, to, fromPrayer, toPrayer }: ReadingWindow) => t('recurring.window.label', { from: endText(from, fromPrayer), to: endText(to, toPrayer) });
/** When the reading of `day` closes, seen from `today`: «01:00», «مغرب الغد، 18:35». */
export function closingLabel(window: ReadingWindow, day: string, today: string) {
  const { end } = windowSpan(window, day), at = minuteText(end % DAY_MINUTES), { toPrayer } = window;
  return toPrayer ? t('recurring.window.closing', { prayer: t(`recurring.window.${addDays(day, Math.floor(end / DAY_MINUTES)) > today ? 'tomorrow' : 'today'}.${toPrayer}`), time: at }) : at;
}
