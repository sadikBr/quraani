import type { ReminderSetting } from '@/features/adhkar/progress';
import { addDays, localDate } from '@/features/plans/dates';
import { isLessonId, isPartId, partsOf, SURAH_READ, type Lesson, type LessonId, type PartId } from './lessons';

/**
 * How far one is in «تعلّم التجويد»: the sections read, what the tests say of each, and the days one
 * learns on. Each lesson says when it last changed, and so do the days and every section tested: two
 * phones' copies keep the latest of each, and a section read stays read. Pure; tested in
 * `tests/tajweed-lessons.test.js`.
 */
interface LessonProgress {
  /** The section to go on from, by its place in the lesson. */
  part: number;
  /** The sections read, each with the local date (YYYY-MM-DD) it was first read. */
  read: Partial<Record<string, string>>;
  at: number;
}
/** A section in the tests: its last answers, right (1) or not (0), the latest at the end. */
interface Tested { last: string; at: number }
interface TestResult { good: number; total: number; date: string; at: number }
interface LearningDays { weekdays: number[]; reminder: ReminderSetting; at: number }
export interface TajweedState { version: 1; lessons: Partial<Record<LessonId, LessonProgress>>; tested: Partial<Record<PartId, Tested>>; /** The last test taken. */ result?: TestResult; days: LearningDays }

export const TAJWEED_KEY = 'tajweed:v1';
export const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
export const defaultTajweedState: TajweedState = { version: 1, lessons: {}, tested: {}, days: { /** None until one chooses: the course is there to be opened when one likes. */ weekdays: [], reminder: { enabled: false, hour: 20, minute: 0 }, at: 0 } };

const whole = (value: unknown, most: number): value is number => Number.isSafeInteger(value) && (value as number) >= 0 && (value as number) <= most;
const isTime = (value: unknown): value is number => whole(value, Number.MAX_SAFE_INTEGER);
const isDate = (value: unknown): value is string => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);

function decodeLesson(id: LessonId, value: unknown): LessonProgress | null {
  const l = value as (Partial<LessonProgress> & { done?: unknown }) | null;
  if (!l || !whole(l.part, 99) || !isTime(l.at)) return null;
  const read: LessonProgress['read'] = {};
  // Up to 1.27.0 a lesson was finished as a whole: all of it was read.
  if (isDate(l.done)) for (const part of partsOf(id)) read[part] = l.done;
  for (const [part, date] of Object.entries(l.read ?? {})) if (partsOf(id).includes(part) && isDate(date)) read[part] = date;
  return { part: l.part, read, at: l.at };
}
/** Reads saved data, keeping whatever is valid. */
export function decodeTajweed(raw: string | null): TajweedState {
  if (raw === null) return defaultTajweedState;
  let saved: Partial<TajweedState> | null;
  try { saved = JSON.parse(raw); } catch { return defaultTajweedState; }
  if (!saved || saved.version !== 1) return defaultTajweedState;
  const lessons: TajweedState['lessons'] = {};
  for (const [id, value] of Object.entries(saved.lessons ?? {})) {
    const lesson = isLessonId(id) ? decodeLesson(id, value) : null;
    if (lesson) lessons[id as LessonId] = lesson;
  }
  const tested: TajweedState['tested'] = {};
  for (const [id, value] of Object.entries(saved.tested ?? {})) if (isPartId(id) && value && /^[01]{1,4}$/.test(value.last) && isTime(value.at)) tested[id] = { last: value.last, at: value.at };
  const result = saved.result && whole(saved.result.total, 999) && whole(saved.result.good, saved.result.total) && isDate(saved.result.date) && isTime(saved.result.at) ? saved.result : undefined;
  const d = saved.days as Partial<LearningDays> | undefined, r = d?.reminder, usual = defaultTajweedState.days;
  // Never chosen (up to 1.28.0 every day was, by itself).
  const chosen = isTime(d?.at) && d.at > 0;
  const weekdays = chosen && Array.isArray(d.weekdays) ? EVERY_DAY.filter((x) => d.weekdays!.includes(x)) : usual.weekdays;
  const reminder = r && whole(r.hour, 23) && whole(r.minute, 59) ? { enabled: r.enabled === true, hour: r.hour, minute: r.minute } : usual.reminder;
  return { version: 1, lessons, tested, ...(result ? { result } : {}), days: { weekdays, reminder, at: isTime(d?.at) ? d.at : 0 } };
}

export type TajweedChange = { at: number } & (
  /** A lesson is open at a section. */
  | { type: 'open'; lesson: LessonId; part: number }
  /** A section was read to its end. */
  | { type: 'read'; lesson: LessonId; part: string; date: string }
  /** A test was taken to its end: the section each question is on, and how it was answered. */
  | { type: 'tested'; answers: { part: PartId; right: boolean }[]; date: string }
  | { type: 'days'; weekdays?: number[]; reminder?: ReminderSetting });

export function applyTajweed(state: TajweedState, change: TajweedChange): TajweedState {
  const { at } = change;
  if (change.type === 'days') {
    const { weekdays = state.days.weekdays, reminder = state.days.reminder } = change;
    return { ...state, days: { weekdays: EVERY_DAY.filter((x) => weekdays.includes(x)), reminder, at } };
  }
  if (change.type === 'tested') {
    const tested = { ...state.tested };
    for (const { part, right } of change.answers) tested[part] = { last: `${tested[part]?.last ?? ''}${right ? 1 : 0}`.slice(-4), at };
    return { ...state, tested, result: { good: change.answers.filter((x) => x.right).length, total: change.answers.length, date: change.date, at } };
  }
  const before = state.lessons[change.lesson] ?? { part: 0, read: {}, at };
  if (change.type === 'open') return { ...state, lessons: { ...state.lessons, [change.lesson]: { ...before, part: change.part, at } } };
  if (before.read[change.part]) return state;
  return { ...state, lessons: { ...state.lessons, [change.lesson]: { ...before, read: { ...before.read, [change.part]: change.date }, at } } };
}

export function mergeTajweed(phone: TajweedState, account: TajweedState): TajweedState {
  const lessons: TajweedState['lessons'] = { ...account.lessons };
  for (const [id, mine] of Object.entries(phone.lessons) as [LessonId, LessonProgress][]) {
    const other = lessons[id];
    if (!other) { lessons[id] = mine; continue; }
    const latest = mine.at > other.at ? mine : other, read = { ...other.read };
    for (const [part, date] of Object.entries(mine.read)) if (!read[part] || date! < read[part]) read[part] = date;
    lessons[id] = { part: latest.part, read, at: latest.at };
  }
  const tested: TajweedState['tested'] = { ...account.tested };
  for (const [id, mine] of Object.entries(phone.tested) as [PartId, Tested][]) if (!tested[id] || mine.at > tested[id].at) tested[id] = mine;
  const result = !account.result || (phone.result && phone.result.at > account.result.at) ? phone.result : account.result;
  return { version: 1, lessons, tested, ...(result ? { result } : {}), days: phone.days.at > account.days.at ? phone.days : account.days };
}

/** Whether the course was begun: it stays out of the way until then. */
export const begun = (state: TajweedState) => Object.keys(state.lessons).length > 0;
/** A section of a lesson, by its place in it. */
export interface Place { lesson: Lesson; part: number }
export const isRead = (state: TajweedState, lesson: Lesson, part?: string) => part === undefined
  ? lesson.surah ? !!state.lessons[lesson.id]?.read[SURAH_READ] : lesson.parts.every((x) => state.lessons[lesson.id]?.read[x.id])
  : !!state.lessons[lesson.id]?.read[part];
const places = (lessons: readonly Lesson[]): Place[] => lessons.flatMap((lesson) => lesson.parts.map((_, part) => ({ lesson, part })));
/** How many sections of the lessons were read, of how many. The surahs are beside them. */
export function readSoFar(state: TajweedState, lessons: readonly Lesson[]) {
  const all = places(lessons);
  return { done: all.filter(({ lesson, part }) => isRead(state, lesson, lesson.parts[part].id)).length, total: all.length };
}
/** What to read next: the section one was at, or the first after it that was not read; from the beginning again once past the end. */
export function nextPlace(state: TajweedState, lessons: readonly Lesson[]): Place | undefined {
  const all = places(lessons), at = (lesson: Lesson) => state.lessons[lesson.id]?.at ?? -1;
  const last = lessons.filter((l) => !l.surah && state.lessons[l.id]).reduce<Lesson | undefined>((a, b) => a && at(a) >= at(b) ? a : b, undefined);
  const from = last ? Math.max(0, all.findIndex((x) => x.lesson === last && x.part === Math.min(state.lessons[last.id]!.part, last.parts.length - 1))) : 0;
  return [...all.slice(from), ...all.slice(0, from)].find(({ lesson, part }) => !isRead(state, lesson, lesson.parts[part].id));
}
/** Whether something was read for the first time on a day. */
export const readOn = (state: TajweedState, date: string) => Object.values(state.lessons).some((l) => l && Object.values(l.read).includes(date));

/** What the tests say of a section: known once its last two answers (or its only one) are right. */
export function knowledge(state: TajweedState, part: PartId): 'known' | 'weak' | undefined {
  const last = state.tested[part]?.last;
  return last === undefined ? undefined : last.slice(-2).includes('0') ? 'weak' : 'known';
}
/** Of a lesson: weak if one of its sections is, known once all of them are. */
export function lessonKnowledge(state: TajweedState, lesson: Lesson): 'known' | 'weak' | undefined {
  const all = lesson.parts.map((part) => knowledge(state, part.id));
  return all.includes('weak') ? 'weak' : all.length && all.every((x) => x === 'known') ? 'known' : undefined;
}

export const REMINDER_PREFIX = 'quranni-tajweed:';
export interface TajweedReminder { id: string; date: Date }
/** Reminders for the coming days: on the days chosen, while there is something left to read, and not on a day one has read. */
export function tajweedReminderQueue(state: TajweedState, lessons: readonly Lesson[], now: Date, days = 14): TajweedReminder[] {
  const { weekdays, reminder: { enabled, hour, minute } } = state.days;
  if (!enabled || !begun(state) || !nextPlace(state, lessons)) return [];
  const today = localDate(now), at = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  return Array.from({ length: days }, (_, i) => addDays(today, i)).flatMap((day) => {
    const date = new Date(`${day}T${at}:00`);
    if (date.getTime() <= now.getTime() || !weekdays.includes(date.getDay()) || readOn(state, day)) return [];
    return [{ id: `${REMINDER_PREFIX}${day}:${at.replace(':', '')}`, date }];
  });
}
