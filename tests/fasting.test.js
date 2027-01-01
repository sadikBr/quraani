import { describe, expect, test } from 'bun:test';
import { closedDay, comingFasts, FASTS, fastsOn, hijriMonth } from '../src/features/fasting/days';
import { applyFasting, debts, decodeFasting, defaultFastingState, fastedOn, fastingReminderQueue, fastingTotals, madeUpOf, mergeFasting, REMINDER_LIMIT } from '../src/features/fasting/log';
import { whyFast } from '../src/features/fasting/labels';
import { hijriDate, shiftDay } from '../src/features/prayers/times';
import { applyRamadan, defaultRamadanLog, ramadanMonth, ramadanTotals } from '../src/features/ramadan/log';
import { remindersRenewal } from '../src/features/reminders/renewal';

const change = (state, x, at = 1) => applyFasting(state, { at, ...x });
const year = (offset, each) => { for (let i = 0, day = '2026-06-01'; i < 720; i++, day = shiftDay(day, 1)) each(day, hijriDate(day, offset)); };

describe('the days', () => {
  test('no fast is told of in Ramadan, on the Eids or the days after al-Adha, whatever the shift', () => {
    for (const offset of [-2, 0, 1]) year(offset, (day, h) => {
      const closed = h.month === 9 || (h.month === 10 && h.day === 1) || (h.month === 12 && h.day >= 10 && h.day <= 13);
      expect(!!closedDay(day, offset)).toBe(closed);
      if (closed) expect(fastsOn(day, offset)).toEqual([]);
    });
  });
  test('each fast falls on its days', () => {
    year(0, (day, h) => {
      const on = fastsOn(day), weekday = new Date(`${day}T12:00:00Z`).getUTCDay();
      if (closedDay(day)) return;
      expect(on.includes('weekly')).toBe(weekday === 1 || weekday === 4);
      expect(on.includes('white')).toBe(h.day >= 13 && h.day <= 15);
      expect(on.includes('arafah')).toBe(h.month === 12 && h.day === 9);
      expect(on.includes('ashura')).toBe(h.month === 1 && (h.day === 9 || h.day === 10));
      expect(on.includes('dhulHijjah')).toBe(h.month === 12 && h.day < 9);
      expect(on.includes('shawwal')).toBe(h.month === 10 && h.day >= 2 && h.day <= 7);
    });
  });
  test('the coming days: today too, only those chosen, and one that comes once a year is found', () => {
    expect(comingFasts('2026-12-31', ['weekly'], 0, 3).map((x) => x.day)).toEqual(['2026-12-31', '2027-01-04', '2027-01-07']);
    expect(comingFasts('2026-12-31', [], 0, 3)).toEqual([]);
    for (const day of ['2026-12-31', '2027-05-17', '2027-05-16']) {
      const [next] = comingFasts(day, ['arafah']);
      expect(hijriDate(next.day)).toMatchObject({ month: 12, day: 9 });
      expect(next.day >= day).toBe(true);
    }
  });
  test('a Hijri month holds all its days and no other', () => {
    for (const offset of [-1, 0, 2]) year(offset, (day, h) => {
      const month = hijriMonth(day, offset);
      expect(month).toMatchObject({ year: h.year, month: h.month });
      expect(month.days[h.day - 1]).toBe(day);
      expect([29, 30]).toContain(month.days.length);
      expect(hijriDate(shiftDay(month.days.at(-1), 1), offset).day).toBe(1);
    });
  });
  test('why: the day before Ashura is not called Ashura', () => {
    const [ninth, tenth] = comingFasts('2027-01-01', ['ashura'], 0, 2);
    expect(whyFast(ninth, 0)).toBe('اليوم الذي قبل عاشوراء');
    expect(whyFast(tenth, 0)).toBe('يوم عاشوراء');
  });
});

describe('the log', () => {
  test('a day is marked, changed and taken back; what is not valid is dropped', () => {
    let s = change(defaultFastingState, { type: 'day', date: '2026-12-31', as: 'own' });
    expect(fastedOn(s, '2026-12-31')).toBe('own');
    s = change(s, { type: 'day', date: '2026-12-31', as: 'made', year: 1447 }, 2);
    s = change(s, { type: 'day', date: '2026-12-28', as: 'own' });
    s = change(s, { type: 'choose', fast: 'white', on: true });
    s = change(s, { type: 'choose', fast: 'weekly', on: true });
    expect(s.chosen.fasts).toEqual(['weekly', 'white']);
    expect(decodeFasting(JSON.stringify(s))).toEqual(s);
    expect(fastingTotals(s, hijriMonth('2026-12-31'))).toEqual({ month: 2, year: 2 });
    s = change(s, { type: 'day', date: '2026-12-31', as: 'none' }, 3);
    expect(fastedOn(s, '2026-12-31')).toBeNull();
    expect(decodeFasting('{"version":1,"days":{"x":{"as":"own","at":1},"2026-01-01":{"as":"made","at":1}},"owed":{"1447":{"count":-1,"at":1}},"chosen":{"fasts":["weekly","none"],"at":1},"reminder":{"enabled":true,"hour":25,"minute":0,"at":1}}'))
      .toEqual({ ...defaultFastingState, chosen: { fasts: ['weekly'], at: 1 } });
    for (const raw of [null, '', '{', '{"version":2}', 'null']) expect(decodeFasting(raw)).toEqual(defaultFastingState);
  });
  test('two phones: the latest of each part, a day taken back included', () => {
    const a = change(change(defaultFastingState, { type: 'day', date: '2026-12-28', as: 'own' }, 1), { type: 'choose', fast: 'weekly', on: true }, 5);
    const b = change(change(defaultFastingState, { type: 'day', date: '2026-12-28', as: 'none' }, 2), { type: 'choose', fast: 'white', on: true }, 4);
    for (const merged of [mergeFasting(a, b), mergeFasting(b, a)]) {
      expect(fastedOn(merged, '2026-12-28')).toBeNull();
      expect(merged.chosen.fasts).toEqual(['weekly']);
    }
  });
  test('days owed are those the log of Ramadan says were missed, made up by date or not', () => {
    const month = ramadanMonth('2027-04-01', 0, true), before = ramadanMonth('2027-01-01', 0, true);
    const missed = (log, date) => applyRamadan(log, { type: 'day', date, value: { fast: 'missed' }, at: 1 });
    let ramadan = [before.days[3], month.days[0], month.days[1]].reduce(missed, defaultRamadanLog), s = defaultFastingState;
    expect(debts(s, ramadan).map((d) => [d.year, d.left])).toEqual([[1447, 1], [1448, 2]]);
    s = change(s, { type: 'day', date: '2027-04-05', as: 'made', year: 1447 });
    s = change(s, { type: 'day', date: '2027-04-08', as: 'made', year: 1448 });
    expect(debts(s, ramadan).map((d) => d.left)).toEqual([0, 1]);
    // The page of Ramadan says the same, and what was counted there before still counts.
    expect(ramadanTotals(ramadan, month, undefined, madeUpOf(s, 1448)).left).toBe(1);
    ramadan = applyRamadan(ramadan, { type: 'made', year: 1448, count: 1, at: 2 });
    expect(debts(s, ramadan)[1]).toMatchObject({ owed: 2, made: 2, left: 0 });
    expect(debts(s, defaultRamadanLog)).toEqual([]);
  });
  test('a number of days owed typed in 1.30.0 is let go', () => {
    expect(decodeFasting('{"version":1,"days":{},"owed":{"1447":{"count":4,"at":1}}}')).toEqual(defaultFastingState);
  });
});

describe('the reminders', () => {
  const on = (fasts, more = {}) => ({ ...defaultFastingState, chosen: { fasts, at: 1 }, reminder: { enabled: true, hour: 20, minute: 0, at: 1 }, ...more });
  test('on the evening before, not for a day marked, and not past', () => {
    const queue = (now, state = on(['weekly'])) => fastingReminderQueue(state, 0, '2026-12-30', new Date(now));
    expect(queue('2026-12-30T19:00:00')[0]).toMatchObject({ day: '2026-12-31', date: new Date('2026-12-30T20:00:00') });
    expect(queue('2026-12-30T21:00:00')[0].day).toBe('2027-01-04');
    expect(queue('2026-12-30T19:00:00', on(['weekly'], { days: { '2026-12-31': { as: 'own', at: 1 } } }))[0].day).toBe('2027-01-04');
    expect(queue('2026-12-30T19:00:00')).toHaveLength(REMINDER_LIMIT);
    expect(queue('2026-12-30T19:00:00', { ...on(['weekly']), reminder: defaultFastingState.reminder })).toEqual([]);
    expect(queue('2026-12-30T19:00:00', on([]))).toEqual([]);
    expect(new Set(queue('2026-12-30T19:00:00', on([...FASTS])).map((r) => r.id)).size).toBe(REMINDER_LIMIT);
  });
  test('the app is asked to be opened only when they are as many as can be scheduled', () => {
    const now = new Date('2026-12-30T12:00:00'), dates = (state) => fastingReminderQueue(state, 0, '2026-12-30', now).map((r) => r.date);
    const renewal = (fasting) => remindersRenewal({ plans: [], adhkar: [], fasting, halaqat: [] }, now);
    expect(renewal(dates(on(['arafah'])))).toBeUndefined();
    expect(renewal(dates(on(['weekly'])))).toEqual(new Date(dates(on(['weekly'])).at(-1).getTime() - 86_400_000));
  });
});
