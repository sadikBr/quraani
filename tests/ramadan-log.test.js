import { describe, expect, test } from 'bun:test';
import { applyRamadan, decodeRamadan, defaultRamadanLog, mergeRamadan, ramadanMonth, ramadanTotals } from '../src/features/ramadan/log';
import { ramadanDay } from '../src/features/ramadan/ramadan';
import { shiftDay } from '../src/features/prayers/times';

const mark = (log, date, value, at = 1) => applyRamadan(log, { type: 'day', date, value, at });

describe('which Ramadan', () => {
  test('from any day of three years, and with any shift, the month found is whole and the nearest', () => {
    for (const offset of [-2, 0, 2]) for (let i = 0, day = '2026-01-01'; i < 1100; i += 1, day = shiftDay(day, 1)) {
      const next = ramadanMonth(day, offset), last = ramadanMonth(day, offset, true);
      for (const month of [next, last]) {
        expect(ramadanDay(month.days[0], offset)).toBe(1);
        expect([29, 30]).toContain(month.days.length);
      }
      if (next.phase === 'during') { expect(next.days).toContain(day); expect(ramadanDay(day, offset)).not.toBeNull(); }
      else { expect(next.phase).toBe('before'); expect(shiftDay(day, next.until)).toBe(next.days[0]); expect(next.until).toBeLessThan(356); }
      expect(last.days.at(-1) < day).toBe(true);
      expect(next.year).toBe(last.year + 1);
    }
  });
  test('Ramadan 1448 comes in February 2027', () => {
    const month = ramadanMonth('2026-12-26');
    expect(month).toMatchObject({ year: 1448, phase: 'before' });
    expect(month.days[0] >= '2027-02-07' && month.days[0] <= '2027-02-09').toBe(true);
  });
});

test('totals: a goal read counts as the wird unless taken back; missed days count down as they are made up', () => {
  const month = ramadanMonth('2027-02-20');
  const [a, b, c] = month.days;
  let log = mark(mark(mark(defaultRamadanLog, a, { fast: 'kept', tarawih: true }), b, { fast: 'missed' }), c, { fast: 'missed', wird: false });
  expect(ramadanTotals(log, month, new Set([a, c]))).toEqual({ fasted: 1, wird: 1, tarawih: 1, missed: 2, left: 2 });
  log = applyRamadan(log, { type: 'made', year: month.year, count: 1, at: 2 });
  expect(ramadanTotals(log, month).left).toBe(1);
  // Taking a choice back leaves the rest of the day.
  log = mark(log, a, { fast: undefined }, 3);
  expect(log.days[a]).toEqual({ tarawih: true, at: 3 });
  expect(decodeRamadan(JSON.stringify(log))).toEqual(log);
});

test('two phones keep the latest of each day', () => {
  const phone = mark(mark(defaultRamadanLog, '2027-02-10', { fast: 'kept' }, 5), '2027-02-11', { wird: true }, 1);
  const account = mark(mark(defaultRamadanLog, '2027-02-10', { fast: 'missed' }, 4), '2027-02-11', { wird: false }, 2);
  const merged = mergeRamadan(phone, account);
  expect(merged).toEqual(mergeRamadan(account, phone));
  expect(merged.days['2027-02-10'].fast).toBe('kept');
  expect(merged.days['2027-02-11'].wird).toBe(false);
});
