import { hijriDate, shiftDay } from '@/features/prayers/times';

/**
 * The days it is recommended to fast, by the app's Hijri date (with the user's shift), and those
 * not fasted: the two Eids, the three days after al-Adha, and Ramadan, which has its own log.
 * Pure; tested in `tests/fasting.test.js`.
 */
export const FASTS = ['weekly', 'white', 'shawwal', 'dhulHijjah', 'arafah', 'ashura'] as const;
export type Fast = typeof FASTS[number];

/** Fasted after Ramadan, in Shawwal. */
const SHAWWAL_DAYS = 6;

/** Why a day is not for a voluntary fast, or null. */
export function closedDay(day: string, offset = 0): 'ramadan' | 'eid' | 'tashriq' | null {
  const { month, day: d } = hijriDate(day, offset);
  if (month === 9) return 'ramadan';
  if ((month === 10 && d === 1) || (month === 12 && d === 10)) return 'eid';
  return month === 12 && d >= 11 && d <= 13 ? 'tashriq' : null;
}

/** The fasts recommended on a day, the day's own before the weekly and monthly ones. */
export function fastsOn(day: string, offset = 0): Fast[] {
  if (closedDay(day, offset)) return [];
  const { month, day: d } = hijriDate(day, offset), weekday = new Date(`${day}T12:00:00Z`).getUTCDay();
  const on: Record<Fast, boolean> = {
    arafah: month === 12 && d === 9,
    ashura: month === 1 && (d === 9 || d === 10),
    dhulHijjah: month === 12 && d <= 8,
    // The six may be fasted on any days of the month: told of right after the Eid.
    shawwal: month === 10 && d >= 2 && d <= 1 + SHAWWAL_DAYS,
    white: d >= 13 && d <= 15,
    weekly: weekday === 1 || weekday === 4,
  };
  return (['arafah', 'ashura', 'dhulHijjah', 'shawwal', 'white', 'weekly'] as const).filter((fast) => on[fast]);
}

export interface FastDay { day: string; fasts: Fast[] }
/** The coming days (from `from`, that day too) with a fast of those `chosen`, at most `limit` of them within a year. */
export function comingFasts(from: string, chosen: readonly Fast[], offset = 0, limit = 1): FastDay[] {
  const found: FastDay[] = [];
  for (let i = 0, day = from; i < 385 && found.length < limit; i++, day = shiftDay(day, 1)) {
    const fasts = fastsOn(day, offset).filter((fast) => chosen.includes(fast));
    if (fasts.length) found.push({ day, fasts });
  }
  return found;
}

export interface HijriMonth { year: number; month: number; days: string[] }
/** The Hijri month a day is in. */
export function hijriMonth(day: string, offset = 0): HijriMonth {
  const { year, month, day: d } = hijriDate(day, offset), first = shiftDay(day, 1 - d), days: string[] = [];
  for (let at = first; hijriDate(at, offset).month === month && days.length < 30; at = shiftDay(at, 1)) days.push(at);
  return { year, month, days };
}
