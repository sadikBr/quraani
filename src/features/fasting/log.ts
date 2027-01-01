import type { ReminderSetting } from '@/features/adhkar/progress';
import { hijriDate, shiftDay } from '@/features/prayers/times';
import type { RamadanLog } from '@/features/ramadan/log';
import { comingFasts, FASTS, type Fast, type HijriMonth } from './days';

/**
 * The user's fasts outside Ramadan: the days chosen to be told of, the days fasted (for its own
 * sake, or to make up a day of Ramadan), and the days owed that no log of Ramadan holds. Each
 * part says when it last changed: two phones' copies keep the latest of each. Pure; tested in
 * `tests/fasting.test.js`.
 */
interface FastedDay {
  /** 'own': voluntary; 'made': a day of Ramadan made up; 'none': taken back. */
  as: 'own' | 'made' | 'none';
  /** The Hijri year whose Ramadan it makes up. */
  year?: number;
  at: number;
}
export interface FastingState {
  version: 1;
  chosen: { fasts: Fast[]; at: number };
  reminder: ReminderSetting & { at: number };
  days: Record<string, FastedDay>;
  /** By Hijri year: how many days of its Ramadan are to be made up, as the user says. */
  owed: Record<string, { count: number; at: number }>;
}
export const FASTING_KEY = 'fasting:v1';
export const defaultFastingState: FastingState = { version: 1, chosen: { fasts: [], at: 0 }, reminder: { enabled: false, hour: 20, minute: 0, at: 0 }, days: {}, owed: {} };
/** The most days the user can say are owed: several years' Ramadans. */
export const MOST_OWED = 300;

const isTime = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0;
const within = (value: unknown, most: number): value is number => Number.isInteger(value) && (value as number) >= 0 && (value as number) <= most;
export function decodeFasting(raw: string | null): FastingState {
  const d = defaultFastingState;
  if (raw === null) return d;
  let saved: Partial<FastingState> | null;
  try { saved = JSON.parse(raw); } catch { return d; }
  if (!saved || saved.version !== 1) return d;
  const { chosen, reminder } = saved, days: FastingState['days'] = {}, owed: FastingState['owed'] = {};
  for (const [date, x] of Object.entries(saved.days ?? {})) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !x || !isTime(x.at) || !['own', 'made', 'none'].includes(x.as)) continue;
    if (x.as === 'made' && !within(x.year, 9999)) continue;
    days[date] = { as: x.as, ...(x.as === 'made' ? { year: x.year } : {}), at: x.at };
  }
  for (const [year, x] of Object.entries(saved.owed ?? {})) if (/^\d{4}$/.test(year) && x && within(x.count, MOST_OWED) && isTime(x.at)) owed[year] = { count: x.count, at: x.at };
  return {
    version: 1, days, owed,
    chosen: chosen && Array.isArray(chosen.fasts) && isTime(chosen.at) ? { fasts: FASTS.filter((fast) => chosen.fasts.includes(fast)), at: chosen.at } : d.chosen,
    reminder: reminder && typeof reminder.enabled === 'boolean' && within(reminder.hour, 23) && within(reminder.minute, 59) && isTime(reminder.at)
      ? { enabled: reminder.enabled, hour: reminder.hour, minute: reminder.minute, at: reminder.at } : d.reminder,
  };
}

export type FastingChange = { at: number } & (
  | { type: 'choose'; fast: Fast; on: boolean }
  | { type: 'reminder'; value: ReminderSetting }
  | { type: 'day'; date: string; as: 'own' | 'none' } | { type: 'day'; date: string; as: 'made'; year: number }
  | { type: 'owed'; year: number; count: number });
export function applyFasting(state: FastingState, change: FastingChange): FastingState {
  const { at } = change;
  switch (change.type) {
    case 'choose': return { ...state, chosen: { fasts: FASTS.filter((fast) => fast === change.fast ? change.on : state.chosen.fasts.includes(fast)), at } };
    case 'reminder': return { ...state, reminder: { ...change.value, at } };
    case 'day': return { ...state, days: { ...state.days, [change.date]: change.as === 'made' ? { as: 'made', year: change.year, at } : { as: change.as, at } } };
    case 'owed': return { ...state, owed: { ...state.owed, [change.year]: { count: Math.max(0, Math.min(MOST_OWED, change.count)), at } } };
  }
}

export function mergeFasting(phone: FastingState, account: FastingState): FastingState {
  const later = <T extends { at: number }>(a: T, b: T) => b.at > a.at ? b : a;
  const latest = <T extends { at: number }>(a: Record<string, T>, b: Record<string, T>) => {
    const all = { ...a };
    for (const [key, value] of Object.entries(b)) all[key] = all[key] ? later(all[key], value) : value;
    return all;
  };
  return { version: 1, chosen: later(account.chosen, phone.chosen), reminder: later(account.reminder, phone.reminder), days: latest(account.days, phone.days), owed: latest(account.owed, phone.owed) };
}

/** Whether a day was fasted, and as what. */
export const fastedOn = (state: FastingState, day: string): 'own' | 'made' | null => { const as = state.days[day]?.as; return as === 'own' || as === 'made' ? as : null; };
const fastedDays = (state: FastingState) => Object.entries(state.days).filter(([, x]) => x.as !== 'none');

/** The days fasted in a Hijri month, and since its year began. */
export function fastingTotals(state: FastingState, month: HijriMonth, offset = 0) {
  return {
    month: month.days.filter((day) => fastedOn(state, day)).length,
    year: fastedDays(state).filter(([day]) => hijriDate(day, offset).year === month.year).length,
  };
}

/** What a year's Ramadan left to make up, besides what its own log tells: for `ramadanTotals`. */
export function madeUpOf(state: FastingState, year: number) {
  return { owed: state.owed[year]?.count ?? 0, made: fastedDays(state).filter(([, x]) => x.as === 'made' && x.year === year).length };
}

export interface Debt { year: number; /** Days to make up, in all. */ owed: number; /** Those missed by the log of its Ramadan: the least that can be owed. */ logged: number; made: number; left: number }
/** The Ramadans with days to make up, or that had, the oldest first. */
export function debts(state: FastingState, ramadan: RamadanLog, offset = 0): Debt[] {
  const logged = new Map<number, number>();
  for (const [day, x] of Object.entries(ramadan.days)) {
    const date = x.fast === 'missed' ? hijriDate(day, offset) : null;
    if (date?.month === 9) logged.set(date.year, (logged.get(date.year) ?? 0) + 1);
  }
  const years = new Set([...logged.keys(), ...Object.keys(state.owed).map(Number)]);
  return [...years].sort((a, b) => a - b).map((year) => {
    const more = madeUpOf(state, year), missed = logged.get(year) ?? 0, owed = Math.max(missed, more.owed), made = Math.min(owed, (ramadan.made[year]?.count ?? 0) + more.made);
    return { year, owed, logged: missed, made, left: owed - made };
  }).filter((debt) => debt.owed > 0);
}

export interface FastReminder { id: string; /** The day to fast: told of the evening before. */ day: string; fasts: Fast[]; date: Date }
export const REMINDER_PREFIX = 'quranni-fasting:';
/** As many as are scheduled at a time. */
export const REMINDER_LIMIT = 12;
/** The evenings before the coming days chosen, but for those already marked. */
export function fastingReminderQueue(state: FastingState, offset: number, today: string, now: Date): FastReminder[] {
  const { enabled, hour, minute } = state.reminder;
  if (!enabled || !state.chosen.fasts.length) return [];
  const at = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  return comingFasts(shiftDay(today, 1), state.chosen.fasts, offset, REMINDER_LIMIT + 1).flatMap(({ day, fasts }) => {
    const date = new Date(`${shiftDay(day, -1)}T${at}:00`);
    return date.getTime() > now.getTime() && !fastedOn(state, day) ? [{ id: `${REMINDER_PREFIX}${day}:${at.replace(':', '')}:${fasts.join('-')}`, day, fasts, date }] : [];
  }).slice(0, REMINDER_LIMIT);
}
