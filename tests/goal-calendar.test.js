import { expect, test } from 'bun:test';
import { goalCalendar } from '../src/features/plans/calendar';
import { addDays } from '../src/features/plans/dates';
import { buildPlanIndex, createPlan, recordProgress, reschedulePlan, setPlanPaused } from '../src/features/plans/engine';
import { createMemorizationPlan, recordMemorizationProgress } from '../src/features/plans/memorization';
import { createRevisionPlan, finishRevisionDay } from '../src/features/plans/revision';

const LENGTH = 6214, ayahs = Array.from({ length: LENGTH }, (_, i) => ({ mushafId: 4, surahNumber: 1, ayahNumber: i + 1, pageNumber: Math.floor(i * 604 / LENGTH) + 1, juzNumber: Math.floor(i * 30 / LENGTH) + 1, hizbQuarter: Math.floor(i * 240 / LENGTH) + 1 }));
const boundaries = (key) => ayahs.filter((a, i) => !i || key(a) !== key(ayahs[i - 1])), entries = (key) => boundaries(key).map((a) => ({ number: key(a), start: a, pageNumber: a.pageNumber }));
const index = buildPlanIndex({ quran: { id: 4, surahs: [{ number: 1, name: 'سورة اختبار', ayahs }] }, pages: boundaries((a) => a.pageNumber).map((a) => ({ number: a.pageNumber, ayahs: [a] })),
  juzIndex: entries((a) => a.juzNumber), hizbIndex: entries((a) => Math.ceil(a.hizbQuarter / 4)), quarterHizbIndex: entries((a) => a.hizbQuarter) });
const base = { name: 'هدفي', riwayah: 'warsh', startDate: '2026-12-01', reminder: { enabled: false, hour: 20, minute: 0 } }, everyDay = [0, 1, 2, 3, 4, 5, 6];
const khatma = (goal = { type: 'khatma', weeks: 4 }) => createPlan({ ...base, goal, unit: 'pages', start: { kind: 'page', number: 1 }, repeat: false }, index, 'plan-k');
const read = (plan, date) => { const slot = plan.cycle.sessions.findIndex((x) => x.end > plan.cycle.cursor); return recordProgress(plan, { cycle: 1, slot, to: plan.cycle.sessions[slot].end }, date); };
const states = (weeks, monday) => weeks.find((x) => x.monday === monday)?.days.map((x) => `${x.date.slice(8)} ${x.state}`);

test('a khatma left for weeks shows the days of each week as they were, not its portions one after another', () => {
  let plan = read(read(khatma(), '2026-12-01'), '2026-12-02');
  plan = reschedulePlan(plan, index, 'extend', '2026-12-27');
  for (const date of ['2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30']) plan = read(plan, date);
  const weeks = goalCalendar(plan, '2026-12-31');
  expect(states(weeks, '2026-11-30')).toEqual(['01 done', '02 done', '03 missed', '04 missed', '05 missed', '06 missed']);
  expect(states(weeks, '2026-12-14').every((x) => x.endsWith('missed'))).toBe(true);
  expect(states(weeks, '2026-12-21')).toEqual(['21 missed', '22 missed', '23 missed', '24 missed', '25 missed', '26 missed', '27 done']);
  expect(states(weeks, '2026-12-28')).toEqual(['28 done', '29 done', '30 done', '31 today', '01 ahead', '02 ahead', '03 ahead']);
  for (const { monday, days } of weeks) for (const day of days) { expect(day.date >= monday && day.date <= addDays(monday, 6)).toBe(true); }
  // Every portion still to come is there once.
  expect(weeks.flatMap((x) => x.days).filter((x) => x.state === 'today' || x.state === 'ahead')).toHaveLength(plan.cycle.sessions.length - 6);
});

test('a khatma that is behind says today what waits after today\'s portion, and keeps the dates to come', () => {
  const plan = read(khatma(), '2026-12-01'), days = goalCalendar(plan, '2026-12-05').flatMap((x) => x.days), today = days.find((x) => x.state === 'today');
  expect(today).toMatchObject({ date: '2026-12-05', waiting: 3, spans: [{ start: plan.cycle.sessions[1].start, end: plan.cycle.sessions[1].end }] });
  expect(days.find((x) => x.date === '2026-12-06')).toMatchObject({ state: 'ahead', spans: [{ start: plan.cycle.sessions[5].start }] });
  expect(days.at(-1).date).toBe(plan.cycle.sessions.at(-1).date);
});

test('a day of several portions is one, and one already read today is done', () => {
  const plan = read(read(khatma({ type: 'wird', amount: 5 }), '2026-12-02'), '2026-12-03'), days = goalCalendar(plan, '2026-12-03').flatMap((x) => x.days);
  expect(days.slice(0, 4).map((x) => x.state)).toEqual(['missed', 'done', 'done', 'ahead']);
  const behind = read(read(khatma(), '2026-12-03'), '2026-12-03');
  expect(goalCalendar(behind, '2026-12-04')[0].days[2]).toMatchObject({ state: 'done', spans: [{ start: 0, end: behind.cycle.cursor }] });
});

test('the days a goal was paused are not missed, nor those after it was', () => {
  const paused = setPlanPaused(read(khatma(), '2026-12-01'), true, '2026-12-03');
  expect(goalCalendar(paused, '2026-12-20').flatMap((x) => x.days).map((x) => x.state)).toEqual(['done', 'missed']);
  const on = setPlanPaused(paused, false, '2026-12-10');
  expect(on.pauses).toEqual([{ from: '2026-12-03', to: '2026-12-10' }]);
  expect(goalCalendar(on, '2026-12-11').flatMap((x) => x.days).slice(0, 4).map((x) => `${x.date.slice(8)} ${x.state}`)).toEqual(['01 done', '02 missed', '10 missed', '11 today']);
});

test('memorization and revision have only the days they ask for', () => {
  const weekdays = [1, 4];
  let plan = createMemorizationPlan({ ...base, weeklyQuarters: 2, weekdays, memorized: [] }, index, 'plan-m');
  const { start: _s, ...first } = { ...plan.sessions[0].ranges[0] };
  plan = recordMemorizationProgress(plan, { cycle: plan.revision, slot: 0, to: first.end }, '2026-12-03');
  expect(goalCalendar(plan, '2026-12-10').slice(0, 3).flatMap((x) => x.days).map((x) => `${x.date.slice(8)} ${x.state}`)).toEqual(['03 done', '07 missed', '10 today', '14 ahead', '17 ahead']);
  let revision = createRevisionPlan({ ...base, dailyQuarters: 2, weekdays: everyDay, memorized: [{ start: 0, end: 200 }] }, index, 'plan-r');
  revision = finishRevisionDay(revision, '2026-12-02');
  const days = goalCalendar(revision, '2026-12-04').flatMap((x) => x.days);
  expect(days.slice(0, 4).map((x) => x.state)).toEqual(['missed', 'done', 'missed', 'today']);
  expect(days[1].spans[0].start).toBe(0);
});

test('a goal that begins later has nothing missed', () => {
  const weeks = goalCalendar(khatma(), '2026-11-20');
  expect(weeks[0].monday).toBe('2026-11-30');
  expect(weeks[0].days[0]).toMatchObject({ date: '2026-12-01', state: 'ahead' });
  expect(weeks[0].days).toHaveLength(6);
});
