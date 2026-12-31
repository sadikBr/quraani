import { addDays, validDate } from './dates';
import { nextPortion } from './engine';
import { memorizationSchedule, mergeSpans } from './memorization';
import { calendarWeekday } from './recurring';
import { remainingPassDays } from './revision';
import { isMemorizationPlan, isRevisionPlan, isSequentialPlan, type AyahSpan, type MemorizationPlan, type RevisionPlan, type SequentialPlan } from './types';

/** The goals that go through a portion after another, each on its day. */
export type PortionPlan = SequentialPlan | MemorizationPlan | RevisionPlan;
/**
 * A day of a goal as the calendar has it: what was recorded on it (`done`), nothing though it was
 * one of its days (`missed`), what today asks (`today`), or what a day to come will (`ahead`).
 */
export interface CalendarDay {
  date: string; state: 'done' | 'missed' | 'today' | 'ahead'; spans: AyahSpan[];
  /** Today, how many portions of days gone by wait after this one. */ waiting?: number;
}
interface CalendarWeek { /** Its first day. */ monday: string; days: CalendarDay[] }

export const mondayOf = (date: string) => addDays(date, -((calendarWeekday(date) + 6) % 7));

/** What was recorded, by its day. */
function recorded(plan: PortionPlan): Map<string, AyahSpan[]> {
  const logs = isSequentialPlan(plan) ? plan.cycle.progress : isRevisionPlan(plan) ? plan.log : plan.progress, days = new Map<string, AyahSpan[]>();
  for (const { date, from, to } of logs) {
    // A portion of revision passes over what is not memorized.
    const within = isRevisionPlan(plan) ? plan.memorized.flatMap((r) => r.end > from && r.start < to ? [{ start: Math.max(r.start, from), end: Math.min(r.end, to) }] : []) : [];
    days.set(date, [...days.get(date) ?? [], ...(within.length ? within : [{ start: from, end: to }])]);
  }
  return new Map([...days].map(([date, spans]) => [date, mergeSpans(spans)]));
}

/** What is still to come, by its day, today's first; and how many portions of days gone by wait after today's. */
function coming(plan: PortionPlan, today: string): { days: Map<string, AyahSpan[]>; waiting: number } {
  if (plan.status !== 'active') return { days: new Map(), waiting: 0 };
  if (isMemorizationPlan(plan)) return { days: new Map(memorizationSchedule(plan, today).map((x) => [x.date, x.ranges])), waiting: 0 };
  if (isRevisionPlan(plan)) return { days: new Map(remainingPassDays(plan, today).map((x) => [x.date, x.remaining])), waiting: 0 };
  const next = nextPortion(plan, today) as (AyahSpan & { slot: number; date: string }) | null, days = new Map<string, AyahSpan[]>();
  if (!next) return { days, waiting: 0 };
  let waiting = 0;
  days.set(next.date < today ? today : next.date, [{ start: next.start, end: next.end }]);
  plan.cycle.sessions.slice(next.slot + 1).forEach(({ date, start, end }, i) => {
    // A wird has no dates to keep: one portion a day from the next one. A khatma's are its own.
    const on = plan.goal.type === 'wird' ? addDays(next.date, i + 1) : date;
    if (on <= today) waiting++; else days.set(on, [{ start, end }]);
  });
  return { days, waiting };
}

/** Every day of a goal, from its first to its last, by the calendar's weeks (Monday first). Days it does not ask for are left out, and weeks without any. */
export function goalCalendar(plan: PortionPlan, today: string): CalendarWeek[] {
  const read = recorded(plan), { days: ahead, waiting } = coming(plan, today);
  const begun = isSequentialPlan(plan) ? plan.cycle.sessions[0].date : plan.startDate, first = [begun, ...read.keys(), ...ahead.keys()].reduce((a, b) => b < a ? b : a);
  // Nothing is missed while a goal is paused, nor once it is over.
  const over = [plan.pausedOn, plan.archivedOn, isSequentialPlan(plan) ? plan.cycle.completedOn : undefined, plan.status === 'completed' ? [...read.keys()].at(-1) : undefined].filter(validDate).reduce((a, b) => b < a ? b : a, today);
  const paused = (Array.isArray(plan.pauses) ? plan.pauses : []).filter((x) => validDate(x?.from) && validDate(x?.to));
  const asked = (date: string) => date >= begun && date < over && plan.weekdays.includes(calendarWeekday(date)) && !paused.some((x) => date >= x.from && date < x.to);
  const last = [today, ...read.keys(), ...ahead.keys()].reduce((a, b) => b > a ? b : a), weeks: CalendarWeek[] = [];
  for (let date = first; date <= last; date = addDays(date, 1)) {
    const done = read.get(date), next = ahead.get(date);
    const day: CalendarDay | null = next && date === today ? { date, state: 'today', spans: next, waiting } : next ? { date, state: 'ahead', spans: next }
      : done ? { date, state: 'done', spans: done } : asked(date) ? { date, state: 'missed', spans: [] } : null;
    if (!day) continue;
    const monday = mondayOf(date), week = weeks.at(-1);
    if (week?.monday === monday) week.days.push(day); else weeks.push({ monday, days: [day] });
  }
  return weeks;
}
