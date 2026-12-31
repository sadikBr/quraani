import type { ReminderSetting } from '@/features/adhkar/progress';
import { addDays, localDate } from '@/features/plans/dates';
import { isLessonId, type Lesson, type LessonId } from './lessons';

/**
 * How far one is in «تعلّم التجويد»: which lessons were opened and finished, and the days one learns
 * on. Each lesson says when it last changed, and so do the days: two phones' copies keep the latest
 * of each, and a finished lesson stays finished. Pure; tested in `tests/tajweed-lessons.test.js`.
 */
interface LessonProgress {
  /** The part to go on from, by its place in the lesson. */
  part: number;
  /** The local date (YYYY-MM-DD) it was first finished. */
  done?: string;
  /** The best answers it was finished with: how many right, of how many asked. */
  good?: number; total?: number;
  at: number;
}
interface LearningDays { weekdays: number[]; reminder: ReminderSetting; at: number }
export interface TajweedState { version: 1; lessons: Partial<Record<LessonId, LessonProgress>>; days: LearningDays }

export const TAJWEED_KEY = 'tajweed:v1';
const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
export const defaultTajweedState: TajweedState = { version: 1, lessons: {}, days: { weekdays: EVERY_DAY, reminder: { enabled: false, hour: 20, minute: 0 }, at: 0 } };

const whole = (value: unknown, most: number): value is number => Number.isSafeInteger(value) && (value as number) >= 0 && (value as number) <= most;
const isTime = (value: unknown): value is number => whole(value, Number.MAX_SAFE_INTEGER);
const isDate = (value: unknown): value is string => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);

function decodeLesson(value: unknown): LessonProgress | null {
  const l = value as Partial<LessonProgress> | null;
  if (!l || !whole(l.part, 99) || !isTime(l.at)) return null;
  const scored = whole(l.total, 999) && whole(l.good, l.total);
  return { part: l.part, ...(isDate(l.done) ? { done: l.done } : {}), ...(scored ? { good: l.good, total: l.total } : {}), at: l.at };
}
/** Reads saved data, keeping whatever is valid. */
export function decodeTajweed(raw: string | null): TajweedState {
  if (raw === null) return defaultTajweedState;
  let saved: Partial<TajweedState> | null;
  try { saved = JSON.parse(raw); } catch { return defaultTajweedState; }
  if (!saved || saved.version !== 1) return defaultTajweedState;
  const lessons: TajweedState['lessons'] = {};
  for (const [id, value] of Object.entries(saved.lessons ?? {})) {
    const lesson = isLessonId(id) ? decodeLesson(value) : null;
    if (lesson) lessons[id as LessonId] = lesson;
  }
  const d = saved.days as Partial<LearningDays> | undefined, r = d?.reminder, usual = defaultTajweedState.days;
  const weekdays = Array.isArray(d?.weekdays) ? EVERY_DAY.filter((x) => d.weekdays!.includes(x)) : usual.weekdays;
  const reminder = r && whole(r.hour, 23) && whole(r.minute, 59) ? { enabled: r.enabled === true, hour: r.hour, minute: r.minute } : usual.reminder;
  return { version: 1, lessons, days: { weekdays, reminder, at: isTime(d?.at) ? d.at : 0 } };
}

export type TajweedChange = { at: number } & (
  /** A lesson is open at a part. */
  | { type: 'open'; lesson: LessonId; part: number }
  /** A lesson is finished, its questions answered; the best answers are kept. */
  | { type: 'finish'; lesson: LessonId; date: string; good: number; total: number }
  | { type: 'days'; weekdays?: number[]; reminder?: ReminderSetting });

export function applyTajweed(state: TajweedState, change: TajweedChange): TajweedState {
  if (change.type === 'days') {
    const { weekdays = state.days.weekdays, reminder = state.days.reminder, at } = change;
    return { ...state, days: { weekdays: EVERY_DAY.filter((x) => weekdays.includes(x)), reminder, at } };
  }
  const before = state.lessons[change.lesson];
  if (change.type === 'open') {
    if (before?.part === change.part) return state;
    return { ...state, lessons: { ...state.lessons, [change.lesson]: { ...before, part: change.part, at: change.at } } };
  }
  const { good, total } = better(before, change);
  return { ...state, lessons: { ...state.lessons, [change.lesson]: { part: 0, done: before?.done ?? change.date, good, total, at: change.at } } };
}
/** The better of two results, by the share answered right. */
function better(a: { good?: number; total?: number } | undefined, b: { good?: number; total?: number }) {
  if (a?.good === undefined || !a.total) return b;
  if (b.good === undefined || !b.total) return a;
  return b.good / b.total >= a.good / a.total ? b : a;
}

export function mergeTajweed(phone: TajweedState, account: TajweedState): TajweedState {
  const lessons: TajweedState['lessons'] = { ...account.lessons };
  for (const [id, mine] of Object.entries(phone.lessons) as [LessonId, LessonProgress][]) {
    const other = lessons[id];
    if (!other) { lessons[id] = mine; continue; }
    const latest = mine.at > other.at ? mine : other, done = [mine.done, other.done].filter((x) => x !== undefined).sort()[0], { good, total } = better(mine, other);
    lessons[id] = { part: latest.part, ...(done ? { done } : {}), ...(good !== undefined && total !== undefined ? { good, total } : {}), at: latest.at };
  }
  return { version: 1, lessons, days: phone.days.at > account.days.at ? phone.days : account.days };
}

/** Whether the course was begun: it stays out of the way until then. */
export const begun = (state: TajweedState) => Object.keys(state.lessons).length > 0;
/** The lesson that comes next: the first not finished. */
export const nextLesson = (state: TajweedState, lessons: readonly Lesson[]) => lessons.find((l) => !state.lessons[l.id]?.done);
/** The lesson finished on a day, the last of them. */
export const finishedOn = (state: TajweedState, lessons: readonly Lesson[], date: string) => lessons.filter((l) => state.lessons[l.id]?.done === date).at(-1);

export const REMINDER_PREFIX = 'quranni-tajweed:';
export interface TajweedReminder { id: string; date: Date }
/** Reminders for the coming days: on the days chosen, while there are lessons left, and not on a day whose lesson is done. */
export function tajweedReminderQueue(state: TajweedState, lessons: readonly Lesson[], now: Date, days = 14): TajweedReminder[] {
  const { weekdays, reminder: { enabled, hour, minute } } = state.days;
  if (!enabled || !begun(state) || !nextLesson(state, lessons)) return [];
  const today = localDate(now), at = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  return Array.from({ length: days }, (_, i) => addDays(today, i)).flatMap((day) => {
    const date = new Date(`${day}T${at}:00`);
    if (date.getTime() <= now.getTime() || !weekdays.includes(date.getDay()) || finishedOn(state, lessons, day)) return [];
    return [{ id: `${REMINDER_PREFIX}${day}:${at.replace(':', '')}`, date }];
  });
}
