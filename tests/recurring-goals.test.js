import { expect, test } from 'bun:test';
import { buildPlanIndex, createPlan, finishesGoal, nextPortion, recordProgress, setPlanPaused } from '../src/features/plans/engine';
import { canUndoRecurringProgress, createRecurringPlan, occurrenceProgress, completedOccurrences, recurringMoment, windowsKey, nextScheduledDate, undoRecurringProgress } from '../src/features/plans/recurring';
import { closingLabel, followsPrayers, inWindow, opensOn, windowLabel, windowSpan } from '../src/features/plans/reading-window';
import { dayClock, onDayClock, setDayClock } from '../src/features/prayers/day-clock';
import { defaultPrayerState } from '../src/features/prayers/settings';
import { createReadingSession, saveReadingSession, sessionPageEnd } from '../src/features/plans/reading-session';
import { createPlansRepository, decodePlans } from '../src/features/plans/repository';
import { currentGoal, DuplicateGoalError } from '../src/features/plans/goal-limit';
import { goalsOverview } from '../src/features/plans/overview';
import { beforeEndBody, beforeEndChoices, beforeEndWithin, reminderLabel } from '../src/features/plans/reminder';
import { saveWithReminder } from '../src/features/plans/save-with-reminder';
import { planReminderQueue } from '../src/features/plans/reminder-schedule';
import { maintainArchives, restoreArchivedGoal, deleteArchivedGoal } from '../src/features/plans/archive';

const friday = '2026-10-09';
function fixture(mushafId = 4) {
  let ordinal = 0;
  const surahs = [[1, 3], [18, 6], [67, 3]].map(([number, length]) => ({ number, name: `سورة ${number}`,
    ayahs: Array.from({ length }, (_, i) => ({ mushafId, surahNumber: number, ayahNumber: i + 1, pageNumber: Math.floor(ordinal++ / 2) + 1, juzNumber: 1, hizbQuarter: 1 })) }));
  const ayahs = surahs.flatMap(s => s.ayahs);
  const pages = Array.from({ length: 6 }, (_, i) => ({ mushafId, number: i + 1, ayahs: ayahs.filter(a => a.pageNumber === i + 1), previousAyah: ayahs[i * 2 - 1] }));
  const entries = [{ number: 1, start: ayahs[0], pageNumber: 1 }];
  return { quran: { id: mushafId, surahs }, pages, hizbIndex: entries, juzIndex: entries, quarterHizbIndex: entries };
}
const content = fixture(), index = buildPlanIndex(content);
const draft = { name: 'الكهف كل جمعة', riwayah: 'warsh', surahs: [18], weekdays: [5], startDate: friday, reminder: { enabled: true, hour: 20, minute: 0 } };
const make = (changes = {}, i = index, id = 'plan-recurring') => createRecurringPlan({ ...draft, ...changes }, i, id);
const roundTrip = plan => decodePlans(JSON.stringify({ version: 1, plans: [plan] }))[0];
const open = (plan, date = friday, corpus = content) => { const next = nextPortion(plan, date); return createReadingSession(plan, corpus, String(next.cycle), String(next.slot), date); };
const complete = (plan, date = friday) => { const next = nextPortion(plan, date); return recordProgress(plan, { cycle: next.cycle, slot: next.slot, to: next.end }, date); };
const sequential = () => createPlan({ name: 'ختمتي', riwayah: 'warsh', goal: { type: 'khatma', weeks: 1 }, unit: 'pages', start: { kind: 'page', number: 1 }, startDate: friday, repeat: false, reminder: draft.reminder }, index, 'plan-khatma');

test('Friday and custom weekday schedules use calendar dates, respect future starts, and skip missed days', () => {
  const plan = make();
  expect(nextPortion(plan, friday)).toMatchObject({ due: true, date: friday, cycle: 20261009 });
  expect(nextPortion(plan, '2026-10-10')).toMatchObject({ due: false, date: '2026-10-16', start: 3 });
  expect(nextPortion(plan, '2026-10-23')).toMatchObject({ due: true, date: '2026-10-23', start: 3 });
  expect(nextScheduledDate(make({ weekdays: [1, 4] }), friday)).toBe('2026-10-12');
  expect(nextPortion(make({ startDate: '2026-11-01' }), friday)).toMatchObject({ due: false, date: '2026-11-06' });
  expect(nextScheduledDate(make({ startDate: '2026-12-31', weekdays: [5] }), '2026-12-31')).toBe('2027-01-01');
  expect(nextScheduledDate(make({ startDate: '2028-02-28', weekdays: [2] }), '2028-02-28')).toBe('2028-02-29');
});

test('daily occurrences reset independently while retaining partial and completed history', () => {
  let plan = make({ surahs: [67], weekdays: [0, 1, 2, 3, 4, 5, 6] });
  const session = open(plan);
  plan = saveReadingSession(plan, session, sessionPageEnd(session, 5), friday);
  expect(open(plan).portion.start).toBe(10);
  expect(open(plan, '2026-10-10').portion.start).toBe(9);
  plan = complete(plan, '2026-10-10');
  expect(plan.status).toBe('active');
  expect(occurrenceProgress(plan, friday)).toMatchObject({ done: false, read: 1 });
  expect(occurrenceProgress(plan, '2026-10-10').done).toBe(true);
  expect(nextPortion(plan, '2026-10-10')).toMatchObject({ date: '2026-10-11', due: false });
  expect(completedOccurrences(roundTrip(plan))).toBe(1);
});

test('nonadjacent surahs open separate bounded sessions in both editions and never include the gap', () => {
  for (const mushafId of [4, 2]) {
    const corpus = fixture(mushafId), i = buildPlanIndex(corpus);
    let plan = make({ surahs: [67, 1, 1], riwayah: mushafId === 4 ? 'warsh' : 'hafs' }, i);
    expect(plan.goal.surahs).toEqual([1, 67]);
    const first = open(plan, friday, corpus);
    expect(first.remainingSurahs).toBe(1);
    expect(first.content.quran.surahs.map(s => s.number)).toEqual([1]);
    expect(first.content.pages.at(-1).ayahs.map(a => a.surahNumber)).toEqual([1]);
    expect(first.pages.at(-1)).toBe(corpus.pages[1]);
    plan = saveReadingSession(plan, first, first.portion.end, friday);
    expect(() => saveReadingSession(plan, first, first.portion.end, friday)).toThrow();
    expect(goalsOverview([plan], friday).completedToday).toBe(0);
    const second = open(plan, friday, corpus);
    expect(second.remainingSurahs).toBe(0);
    expect(second.content.quran.surahs.map(s => s.number)).toEqual([67]);
    expect(second.content.pages[0].ayahs.map(a => a.surahNumber)).toEqual([67]);
    expect(second.contains(corpus.quran.surahs[1].ayahs[0])).toBe(false);
    expect(second.content.pages[0].previousAyah).toBeUndefined();
    plan = saveReadingSession(plan, second, second.portion.end, friday);
    expect(occurrenceProgress(plan, friday).done).toBe(true);
    expect(goalsOverview([plan], friday)).toMatchObject({ completedToday: 1, due: [] });
    expect(roundTrip(plan)).toEqual(plan);
  }
});

test('old date, duplicate, changed schedule and mismatched edition receipts cannot alter another occurrence', () => {
  const plan = make({ weekdays: [0, 1, 2, 3, 4, 5, 6] }), session = open(plan);
  expect(() => saveReadingSession(plan, session, session.portion.end, '2026-10-10')).toThrow();
  expect(() => open(plan, friday, fixture(2))).toThrow();
  expect(() => open({ ...plan, ranges: [{ ...plan.ranges[0], start: 4 }] })).toThrow();
  expect(() => saveReadingSession({ ...plan, weekdays: [1] }, session, session.portion.end, friday)).toThrow();
  expect(() => saveReadingSession({ ...plan, status: 'paused' }, session, session.portion.end, friday)).toThrow();
  expect(() => saveReadingSession(plan, session, session.portion.end + 1, friday)).toThrow();
  const saved = saveReadingSession(plan, session, session.portion.end, friday);
  expect(() => saveReadingSession(saved, session, session.portion.end, friday)).toThrow();
  expect(recordProgress(plan, { cycle: 20261008, slot: 0, to: 9 }, friday)).toBe(plan);
});

test('only the last thing recorded today can be undone, and once', () => {
  const two = make({ surahs: [18, 67] });
  const first = complete(two), both = complete(first);
  expect(occurrenceProgress(both, friday).done).toBe(true);
  expect(canUndoRecurringProgress(both, friday)).toBe(true);
  const undone = undoRecurringProgress(both, friday);
  expect(occurrenceProgress(undone, friday)).toMatchObject({ completed: 1, done: false });
  expect(canUndoRecurringProgress(undone, friday)).toBe(false);
  expect(undoRecurringProgress(undone, friday)).toBe(undone);
  expect(roundTrip(undone)).toEqual(undone);
  // Recorded again, it can be undone in its turn; nothing is finished for good here, each date is its own.
  expect(canUndoRecurringProgress(complete(undone), friday)).toBe(true);
  expect(finishesGoal(two, two.ranges[1].end) || open(first).finishesGoal).toBe(false);
  expect(canUndoRecurringProgress(both, '2026-10-10')).toBe(false);
});

test('undo affects only today; pause, archive, restoration and weekday edits preserve occurrence history', () => {
  const completed = complete(make()), paused = setPlanPaused(completed, true, friday);
  expect(nextPortion(paused, friday)).toBeNull();
  const resumed = setPlanPaused(paused, false, '2026-10-18');
  expect(nextPortion(resumed, '2026-10-18').date).toBe('2026-10-23');
  expect(undoRecurringProgress(completed, '2026-10-10')).toBe(completed);
  expect(undoRecurringProgress(completed, friday).occurrences).toEqual([]);
  const edited = roundTrip({ ...completed, weekdays: [1] });
  expect(edited.occurrences).toEqual(completed.occurrences);
  expect(nextPortion(edited, friday).date).toBe('2026-10-12');
  const archived = maintainArchives([{ ...completed, status: 'archived' }], friday)[0];
  expect(restoreArchivedGoal(archived)).toMatchObject({ status: 'active', occurrences: completed.occurrences });
  expect(maintainArchives([archived], '2026-10-22')).toHaveLength(1);
  expect(maintainArchives([archived], '2026-10-23')).toEqual([]);
  expect(deleteArchivedGoal([archived], archived.id)).toEqual([]);
});

test('recurring goals coexist with each other and one sequential goal without freeing or claiming its slot', async () => {
  let stored = JSON.stringify({ version: 1, plans: [sequential()] });
  const repo = createPlansRepository({ getItem: async () => stored, setItem: async (_, value) => { stored = value; } }, () => friday);
  await repo.load();
  const first = make(), second = make({ surahs: [67] }, index, 'plan-mulk');
  await Promise.all([repo.update(items => [...items, first]), repo.update(items => [...items, second])]);
  expect(decodePlans(stored)).toHaveLength(3);
  expect(currentGoal(decodePlans(stored)).id).toBe('plan-khatma');
  await expect(repo.update(items => [...items, { ...sequential(), id: 'plan-extra' }])).rejects.toBeInstanceOf(DuplicateGoalError);
  await repo.update(items => items.map(p => p.id === first.id ? { ...p, status: 'archived' } : p));
  await repo.update(items => items.map(p => p.id === first.id ? restoreArchivedGoal(p) : p));
  expect(currentGoal([first, second])).toBeUndefined();
  expect(decodePlans(stored).find(p => p.id === first.id).status).toBe('active');
});

test('reminders follow weekdays, skip completed occurrences and stop on pause/archive', () => {
  const plan = make(), now = new Date('2026-10-09T08:00:00');
  const queue = planReminderQueue([plan], now);
  expect(queue.length).toBeGreaterThan(0);
  expect(queue.every(n => n.date.getDay() === 5 && n.date.getHours() === 20)).toBe(true);
  expect(queue[0].date.getDate()).toBe(9);
  expect(planReminderQueue([complete(plan)], now)[0].date.getDate()).toBe(16);
  for (const status of ['paused', 'archived']) expect(planReminderQueue([{ ...plan, status }], now)).toEqual([]);
  expect(planReminderQueue([{ ...plan, reminder: { ...plan.reminder, enabled: false } }], now)).toEqual([]);
  expect(planReminderQueue([{ ...plan, startDate: '2026-10-20' }], now)[0].date.getDate()).toBe(23);
});

test('invalid recurring data is rejected without accepting skipped ranges or fabricated completion', () => {
  for (const changes of [{ surahs: [] }, { surahs: [999] }, { surahs: [2] }, { weekdays: [] }, { weekdays: [7] }, { reminder: { enabled: true, hour: 25, minute: 0 } }]) expect(() => make(changes)).toThrow();
  const plan = make({ surahs: [1, 67] });
  for (const changes of [
    { ranges: [] }, { status: 'completed' }, { goal: { type: 'recurring', surahs: [67, 1] } },
    { occurrences: [{ date: friday, progress: [{ range: 1, from: 9, to: 12 }] }] },
    { occurrences: [{ date: friday, progress: [{ range: 0, from: 1, to: 3 }] }] },
    { occurrences: [{ date: 'invalid', progress: [] }] },
    { ranges: [{ surah: 1, start: 0, end: 3 }, { surah: 67, start: 2, end: 12 }] },
  ]) expect(() => roundTrip({ ...plan, ...changes })).toThrow();
});

// «11pm to 1am»
const at = (h, m = 0) => h * 60 + m, saturday = '2026-10-10';
const night = (changes = {}) => make({ window: { from: at(23), to: at(1) }, weekdays: [0, 1, 2, 3, 4, 5, 6], reminder: { enabled: true, hour: 23, minute: 0 }, ...changes });
test('a window past midnight is open from its evening to its end, and belongs to that evening', () => {
  const plan = night();
  expect(roundTrip(plan)).toEqual(plan);
  expect(nextPortion(plan, friday, at(22, 59))).toMatchObject({ date: friday, due: false });
  expect(nextPortion(plan, friday, at(23))).toMatchObject({ date: friday, due: true });
  expect(nextPortion(plan, saturday, at(0, 30))).toMatchObject({ date: friday, due: true });
  // It closes; what was missed is not owed, and tonight's is next.
  expect(nextPortion(plan, saturday, at(1))).toMatchObject({ date: saturday, due: false });
  const next = nextPortion(plan, saturday, at(0, 30));
  const read = recordProgress(plan, { cycle: next.cycle, slot: 0, to: next.end }, saturday, at(0, 30));
  expect(read.occurrences.map(o => o.date)).toEqual([friday]);
  expect(nextPortion(read, saturday, at(0, 31))).toMatchObject({ date: saturday, due: false });
  expect(nextPortion(read, saturday, at(23, 10))).toMatchObject({ date: saturday, due: true });
  expect(canUndoRecurringProgress(read, saturday, at(0, 40))).toBe(true);
  expect(undoRecurringProgress(read, saturday, at(0, 40)).occurrences).toEqual([]);
  expect(canUndoRecurringProgress(read, saturday, at(12))).toBe(false);
  expect(goalsOverview([read], saturday, at(0, 40))).toMatchObject({ completedToday: 1, due: [] });
});
test('only the chosen evenings carry past midnight, and never one before the goal began', () => {
  const fridays = night({ weekdays: [5] });
  expect(nextPortion(fridays, saturday, at(0, 30))).toMatchObject({ date: friday, due: true });
  expect(nextPortion(fridays, friday, at(0, 30))).toMatchObject({ date: friday, due: false });
  expect(nextPortion(fridays, saturday, at(23, 30)).date).toBe('2026-10-16');
});
test('a window within the day: before it later today, after it the next day', () => {
  const plan = night({ window: { from: at(5), to: at(7) }, reminder: { enabled: false, hour: 20, minute: 0 } });
  expect(nextPortion(plan, friday, at(4))).toMatchObject({ date: friday, due: false });
  expect(goalsOverview([plan], friday, at(4))).toMatchObject({ due: [], later: [plan] });
  expect(goalsOverview([plan], friday, at(6))).toMatchObject({ due: [plan], later: [] });
  expect(nextPortion(plan, friday, at(7))).toMatchObject({ date: saturday, due: false });
  // The day as a whole (the widget), and a goal without a window: open.
  expect(nextPortion(plan, friday).due).toBe(true);
  expect(nextPortion(make(), friday, at(3)).due).toBe(true);
  const midnight = { from: at(22), to: 0 };
  expect([at(21, 59), at(22), at(23, 59), 0].map(m => inWindow(midnight, m, friday))).toEqual([false, true, true, false]);
});
test('a reading begun in its window can be finished a while after it closes', () => {
  const plan = night(), next = nextPortion(plan, saturday, at(0, 55));
  const session = createReadingSession(plan, content, String(next.cycle), String(next.slot), saturday, at(0, 55));
  expect(createReadingSession(plan, content, String(next.cycle), String(next.slot), saturday, at(1, 10)).portion).toEqual(session.portion);
  expect(saveReadingSession(plan, session, session.portion.end, saturday, at(1, 20)).occurrences[0].date).toBe(friday);
  expect(() => saveReadingSession(plan, session, session.portion.end, saturday, at(3))).toThrow();
  // One that ends near midnight, saved after it.
  const evening = night({ window: { from: at(21), to: at(23, 30) }, reminder: draft.reminder && { enabled: false, hour: 20, minute: 0 } }), open = nextPortion(evening, friday, at(23, 20));
  const late = createReadingSession(evening, content, String(open.cycle), String(open.slot), friday, at(23, 20));
  expect(saveReadingSession(evening, late, late.portion.end, saturday, at(0, 10)).occurrences[0].date).toBe(friday);
});
test('the reminder keeps to the window: one after midnight is the evening before\'s', () => {
  const plan = night({ weekdays: [5], reminder: { enabled: true, hour: 0, minute: 15 } });
  const first = planReminderQueue([plan], new Date(`${friday}T12:00:00`))[0];
  expect([first.date.getDay(), first.date.getHours(), first.date.getMinutes()]).toEqual([6, 0, 15]);
  expect(planReminderQueue([plan], new Date(`${saturday}T00:05:00`))[0].date.getTime()).toBe(first.date.getTime());
  const next = nextPortion(plan, saturday, at(0, 5));
  expect(planReminderQueue([recordProgress(plan, { cycle: next.cycle, slot: 0, to: next.end }, saturday, at(0, 5))], new Date(`${saturday}T00:06:00`))[0].date > first.date).toBe(true);
  expect(() => night({ reminder: { enabled: true, hour: 12, minute: 0 } })).toThrow();
});
test('a window that is not one is refused, and its opening and closing are noticed', () => {
  expect(() => night({ window: { from: 60, to: 60 } })).toThrow();
  for (const window of [{ from: 60, to: 60 }, { from: -1, to: 60 }, { from: 0, to: 1440 }, null, {}]) expect(() => roundTrip({ ...night(), window })).toThrow();
  const key = (m, day = friday) => windowsKey([night(), make()], day, m);
  expect(key(at(12))).toBe(key(at(22, 59))); expect(key(at(22, 59))).not.toBe(key(at(23)));
  expect(key(at(0, 59), saturday)).not.toBe(key(at(1), saturday)); expect(key(at(2, 59), saturday)).not.toBe(key(at(3), saturday));
  expect(recurringMoment(night(), saturday, at(0, 30))).toEqual({ day: friday, phase: 'open' });
});

// From maghrib to maghrib: the day with its night before it. The clock here brings maghrib at 18:00, a minute later each day.
const thursday = '2026-10-08', place = { ...defaultPrayerState, location: { source: 'city', city: 'casablanca', latitude: 33.5883, longitude: -7.6114, updated: '' } };
const day = { from: at(18), to: at(17, 59), fromPrayer: 'maghrib', toPrayer: 'maghrib', eve: true };
const kahf = (changes = {}) => make({ window: day, startDate: '2026-10-01', reminder: { enabled: true, hour: 18, minute: 0, atStart: true }, ...changes });
const clock = (prayer, date) => prayer === 'maghrib' ? at(18) + Number(date.slice(8)) : undefined;
test('a window can follow the prayers, each day at its own time', () => {
  expect(windowSpan(day, friday, clock)).toEqual({ start: at(18, 8) - 1440, end: at(18, 9) });
  expect(windowSpan({ ...day, eve: undefined }, friday, clock)).toEqual({ start: at(18, 9), end: at(18, 10) + 1440 });
  // Maghrib a minute earlier each day is still a day, not nothing; and an end can be an hour.
  expect(windowSpan(day, friday, (_, date) => at(18) - Number(date.slice(8)))).toEqual({ start: at(17, 52) - 1440, end: at(17, 51) });
  expect(windowSpan({ from: at(18), to: at(22), fromPrayer: 'maghrib' }, friday, clock)).toEqual({ start: at(18, 9), end: at(22) });
  // Where no place is set: the time it had when chosen.
  expect(windowSpan(day, friday, () => undefined)).toEqual({ start: at(18) - 1440, end: at(17, 59) });
  expect([followsPrayers(day), followsPrayers({ from: 0, to: 60 }), opensOn(day, friday), opensOn(undefined, friday)]).toEqual([true, false, thursday, friday]);
  expect(windowLabel(day)).toBe('من المغرب إلى المغرب');
});
test('the prayer times come from the place chosen, and a change of it is noticed', () => {
  let told = 0; const stop = onDayClock(() => told++);
  expect(dayClock(defaultPrayerState)('maghrib', friday)).toBeUndefined();
  setDayClock(place); setDayClock({ ...place, hijriOffset: 1 });
  expect(told).toBe(1);
  const maghrib = dayClock(place)('maghrib', friday);
  expect(Number.isInteger(maghrib)).toBe(true);
  expect(windowSpan(day, friday).end).toBe(maghrib);
  setDayClock(defaultPrayerState); stop();
  expect([told, windowSpan(day, friday).end]).toEqual([2, at(17, 59)]);
});
test('from maghrib to maghrib, Friday opens on Thursday evening and closes on Friday evening', () => {
  const plan = kahf();
  expect(roundTrip(plan)).toEqual(plan);
  expect(nextPortion(plan, thursday, at(17, 59))).toMatchObject({ date: friday, due: false });
  expect(goalsOverview([plan], thursday, at(12))).toMatchObject({ due: [], later: [plan] });
  expect(nextPortion(plan, thursday, at(18))).toMatchObject({ date: friday, due: true });
  expect(nextPortion(plan, friday, at(9))).toMatchObject({ date: friday, due: true });
  expect(nextPortion(plan, friday, at(17, 59))).toMatchObject({ date: '2026-10-16', due: false });
  expect([closingLabel(day, friday, thursday), closingLabel(day, friday, friday)]).toEqual(['مغرب الغد، 17:59', 'مغرب اليوم، 17:59']);
  // Read on Thursday night, it is Friday's.
  const next = nextPortion(plan, thursday, at(21)), read = recordProgress(plan, { cycle: next.cycle, slot: 0, to: next.end }, thursday, at(21));
  expect(read.occurrences.map(o => o.date)).toEqual([friday]);
  expect(goalsOverview([read], friday, at(10))).toMatchObject({ completedToday: 1, due: [] });
  expect(undoRecurringProgress(read, thursday, at(21, 5)).occurrences).toEqual([]);
});
test('read every day from maghrib to maghrib, a reading begun before maghrib is saved for its own day', () => {
  const plan = kahf({ weekdays: [0, 1, 2, 3, 4, 5, 6] }), next = nextPortion(plan, friday, at(17, 50));
  expect(next.date).toBe(friday);
  const session = createReadingSession(plan, content, String(next.cycle), String(next.slot), friday, at(17, 50));
  const read = saveReadingSession(plan, session, session.portion.end, friday, at(18, 10));
  expect(read.occurrences.map(o => o.date)).toEqual([friday]);
  // The next day's is open already; what was just read can still be taken back.
  expect(nextPortion(read, friday, at(18, 10))).toMatchObject({ date: saturday, due: true });
  expect(canUndoRecurringProgress(read, friday, at(18, 11))).toBe(true);
  expect(undoRecurringProgress(read, friday, at(18, 11)).occurrences).toEqual([]);
  const after = nextPortion(read, friday, at(18, 12)), both = recordProgress(read, { cycle: after.cycle, slot: 0, to: after.end }, friday, at(18, 12));
  expect(both.occurrences.map(o => o.date)).toEqual([friday, saturday]);
  expect(undoRecurringProgress(both, friday, at(18, 13)).occurrences.map(o => o.date)).toEqual([friday]);
  expect(() => saveReadingSession(plan, session, session.portion.end, friday, at(21))).toThrow();
});
test('the reminder comes as the window opens, or at an hour within it', () => {
  const times = (plan, now) => planReminderQueue([plan], new Date(now)).slice(0, 2).map(n => [n.date.getDate(), n.date.getHours(), n.date.getMinutes()]);
  expect(times(kahf(), `${thursday}T12:00:00`)).toEqual([[8, 18, 0], [15, 18, 0]]);
  expect(times(kahf({ reminder: { enabled: true, hour: 21, minute: 30 } }), `${thursday}T12:00:00`)).toEqual([[8, 21, 30], [15, 21, 30]]);
  expect(times(kahf({ reminder: { enabled: true, hour: 10, minute: 0 } }), `${thursday}T12:00:00`)).toEqual([[9, 10, 0], [16, 10, 0]]);
  expect(times(make({ window: { from: at(18), to: at(20), fromPrayer: 'maghrib' }, reminder: { enabled: true, hour: 19, minute: 0 } }), `${thursday}T12:00:00`)[0]).toEqual([9, 19, 0]);
});
test('a window with an end that is no prayer is refused', () => {
  for (const window of [{ ...day, fromPrayer: 'duha' }, { ...day, eve: 1 }]) expect(() => roundTrip({ ...kahf(), window })).toThrow();
});

test('a reminder a while before the time ends, on its own or after the first, until the reading is done', () => {
  const times = (plan, now = `${thursday}T12:00:00`, n = 4) => planReminderQueue([plan], new Date(now)).slice(0, n).map(x => [x.date.getDate(), x.date.getHours(), x.date.getMinutes()]);
  const last = kahf({ reminder: { enabled: false, hour: 18, minute: 0, beforeEnd: 60 } });
  expect(roundTrip(last)).toEqual(last);
  expect(times(last, undefined, 2)).toEqual([[9, 16, 59], [16, 16, 59]]);
  expect(planReminderQueue([last], new Date(`${thursday}T12:00:00`))[0].body).toBe('بقيت ساعة على انتهاء وقت القراءة، ووردك ما زال بانتظارك.');
  const both = kahf({ reminder: { enabled: true, hour: 18, minute: 0, atStart: true, beforeEnd: 120 } });
  expect(times(both)).toEqual([[8, 18, 0], [9, 15, 59], [15, 18, 0], [16, 15, 59]]);
  // Read on Thursday night: nothing more for this Friday.
  const next = nextPortion(both, thursday, at(21)), read = recordProgress(both, { cycle: next.cycle, slot: 0, to: next.end }, thursday, at(21));
  expect(times(read, `${thursday}T21:01:00`, 1)).toEqual([[15, 18, 0]]);
  // Past midnight, and a whole day, whose end is midnight.
  expect(times(night({ reminder: { enabled: false, hour: 23, minute: 0, beforeEnd: 30 } }), `${friday}T12:00:00`, 1)).toEqual([[10, 0, 30]]);
  expect(times(make({ reminder: { enabled: true, hour: 23, minute: 0, beforeEnd: 60 } }), undefined, 2)).toEqual([[9, 23, 0], [16, 23, 0]]);
  expect(times(make({ reminder: { enabled: true, hour: 20, minute: 0, beforeEnd: 60 } }), undefined, 2)).toEqual([[9, 20, 0], [9, 23, 0]]);
  for (const beforeEnd of [0, -30, 1.5, 1440, '60']) expect(() => roundTrip({ ...last, reminder: { ...last.reminder, beforeEnd } })).toThrow();
});
test('only what the time has room for is offered before its end', () => {
  const hours = { from: at(20), to: at(22) };
  expect([beforeEndChoices(undefined, friday), beforeEndChoices(hours, friday), beforeEndChoices({ from: 0, to: 30 }, friday)]).toEqual([[30, 60, 120, 180], [30, 60], []]);
  expect([beforeEndWithin(hours, friday, 180), beforeEndWithin(hours, friday, undefined), beforeEndWithin(undefined, friday, 180)]).toEqual([60, undefined, 180]);
  expect(beforeEndBody(undefined, 30)).toBe('بقي نصف ساعة على نهاية اليوم، ووردك ما زال بانتظارك.');
  expect(reminderLabel(kahf({ reminder: { enabled: true, hour: 18, minute: 0, atStart: true, beforeEnd: 60 } }))).toBe('عند بدء الوقت · قبل النهاية بساعة');
  expect(reminderLabel(make({ reminder: { enabled: false, hour: 18, minute: 0 } }))).toBe('بلا تذكير');
});
test('asking for notifications covers either reminder, and a refusal turns both off', async () => {
  const plan = make({ reminder: { enabled: false, hour: 18, minute: 0, beforeEnd: 60 } });
  let asked = 0, saved;
  await saveWithReminder(plan, async (x) => { saved = x; }, async () => { asked++; throw new Error('no'); });
  expect([asked, saved.reminder.enabled, saved.reminder.beforeEnd]).toEqual([1, false, undefined]);
});
