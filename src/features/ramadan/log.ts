import { hijriDate, shiftDay } from '@/features/prayers/times';
import { ramadanDay } from './ramadan';

/**
 * The user's own Ramadan, day by day: whether they fasted, read their wird and prayed tarawih, and
 * how many of the days left to make up (القضاء) they have fasted since. Kept by calendar date, so
 * shifting the Hijri date moves the days and loses nothing. Each day says when it last changed: two
 * phones' copies keep the latest of each. Pure; tested in `tests/ramadan.test.js`.
 */
export interface RamadanDay {
  /** 'kept': fasted; 'missed': to be made up. */
  fast?: 'kept' | 'missed';
  wird?: boolean;
  tarawih?: boolean;
  at: number;
}
export interface RamadanLog {
  version: 1;
  days: Record<string, RamadanDay>;
  /** By Hijri year: days of its Ramadan made up since. */
  made: Record<string, { count: number; at: number }>;
}
export const RAMADAN_KEY = 'ramadan:v1';
export const defaultRamadanLog: RamadanLog = { version: 1, days: {}, made: {} };
export const RAMADAN_DAYS = 30;
/** How long before the month its card shows on the home screen. */
export const PREPARE_DAYS = 60;

const isTime = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0;
export function decodeRamadan(raw: string | null): RamadanLog {
  if (raw === null) return defaultRamadanLog;
  let saved: Partial<RamadanLog> | null;
  try { saved = JSON.parse(raw); } catch { return defaultRamadanLog; }
  if (!saved || saved.version !== 1) return defaultRamadanLog;
  const days: RamadanLog['days'] = {}, made: RamadanLog['made'] = {};
  for (const [date, d] of Object.entries(saved.days ?? {})) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !d || !isTime(d.at)) continue;
    days[date] = { ...(d.fast === 'kept' || d.fast === 'missed' ? { fast: d.fast } : {}), ...(typeof d.wird === 'boolean' ? { wird: d.wird } : {}),
      ...(typeof d.tarawih === 'boolean' ? { tarawih: d.tarawih } : {}), at: d.at };
  }
  for (const [year, m] of Object.entries(saved.made ?? {})) if (/^\d{4}$/.test(year) && m && Number.isInteger(m.count) && m.count >= 0 && m.count <= RAMADAN_DAYS && isTime(m.at)) made[year] = { count: m.count, at: m.at };
  return { version: 1, days, made };
}

export type RamadanChange = { at: number } & ({ type: 'day'; date: string; value: Partial<Pick<RamadanDay, 'fast' | 'wird' | 'tarawih'>> } | { type: 'made'; year: number; count: number });
export function applyRamadan(log: RamadanLog, change: RamadanChange): RamadanLog {
  if (change.type === 'made') return { ...log, made: { ...log.made, [change.year]: { count: Math.max(0, Math.min(RAMADAN_DAYS, change.count)), at: change.at } } };
  const day: RamadanDay = { ...log.days[change.date], ...change.value, at: change.at };
  if (day.fast === undefined) delete day.fast;
  return { ...log, days: { ...log.days, [change.date]: day } };
}

export function mergeRamadan(phone: RamadanLog, account: RamadanLog): RamadanLog {
  const latest = <T extends { at: number }>(a: Record<string, T>, b: Record<string, T>) => {
    const all = { ...a };
    for (const [key, value] of Object.entries(b)) if (!all[key] || value.at > all[key].at) all[key] = value;
    return all;
  };
  return { version: 1, days: latest(account.days, phone.days), made: latest(account.made, phone.made) };
}

/** The first day of a Hijri year's Ramadan, near `today` (within a year of it). */
function firstDay(year: number, today: string, offset: number): string {
  const now = hijriDate(today, offset);
  // Close by the months between them, then to the day.
  let day = shiftDay(today, Math.round((year - now.year) * 354.37 + (9 - now.month) * 29.53 - now.day));
  for (let i = 0; i < 12 && !(ramadanDay(day, offset) !== null && ramadanDay(shiftDay(day, -1), offset) === null); i++) day = shiftDay(day, ramadanDay(day, offset) !== null ? -1 : 1);
  while (ramadanDay(shiftDay(day, -1), offset) !== null) day = shiftDay(day, -1);
  return day;
}

export interface RamadanMonth { year: number; days: string[]; phase: 'before' | 'during' | 'after'; /** Days until it starts (0 once it has). */ until: number }
/** The Ramadan that matters now: the one under way or coming; `last`: the one that ended before. */
export function ramadanMonth(today: string, offset = 0, last = false): RamadanMonth {
  const now = hijriDate(today, offset);
  const year = last ? (now.month > 9 ? now.year : now.year - 1) : now.month > 9 ? now.year + 1 : now.year;
  const start = firstDay(year, today, offset);
  const days: string[] = [];
  for (let day = start; days.length < RAMADAN_DAYS && ramadanDay(day, offset) !== null; day = shiftDay(day, 1)) days.push(day);
  const until = Math.max(0, Math.round((Date.parse(`${start}T12:00:00Z`) - Date.parse(`${today}T12:00:00Z`)) / 86_400_000));
  return { year, days, until, phase: until ? 'before' : today > days[days.length - 1] ? 'after' : 'during' };
}

/**
 * How a month went, up to `today`; the wird of a day also counts when a goal's was read that day
 * (`read`). `more`: the days owed by the user's own count, and those made up by date (`fasting/log.ts`).
 */
export function ramadanTotals(log: RamadanLog, month: RamadanMonth, read: ReadonlySet<string> = new Set(), more = { owed: 0, made: 0 }) {
  const missed = Math.max(more.owed, month.days.filter((d) => log.days[d]?.fast === 'missed').length);
  const made = Math.min(missed, (log.made[month.year]?.count ?? 0) + more.made);
  return {
    fasted: month.days.filter((d) => log.days[d]?.fast === 'kept').length,
    wird: month.days.filter((d) => log.days[d]?.wird ?? read.has(d)).length,
    tarawih: month.days.filter((d) => log.days[d]?.tarawih).length,
    missed, left: missed - made,
  };
}
