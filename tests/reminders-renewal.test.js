import { expect, test } from 'bun:test';
import { remindersRenewal } from '../src/features/reminders/renewal';
import { PLAN_REMINDER_LIMIT } from '../src/features/plans/reminder-schedule';

const now = new Date(2026, 11, 26, 14, 0);
const days = (...list) => list.map((d) => new Date(2026, 11, 26 + d, 18, 0));
const none = { plans: [], adhkar: [], halaqat: [] };
const at = (d) => new Date(2026, 11, 26 + d, 18, 0);

test('a day before the first reminders to run out', () => {
  expect(remindersRenewal(none, now)).toBeUndefined();
  expect(remindersRenewal({ ...none, adhkar: days(0, 1, 13) }, now)).toEqual(at(12));
  expect(remindersRenewal({ plans: days(1, 29), adhkar: days(0, 13), halaqat: days(3, 10) }, now)).toEqual(at(9));
  expect(remindersRenewal({ ...none, plans: days(1, 29) }, now)).toEqual(at(28));
});
test('a goal about to end is not reminders running out; a full queue is', () => {
  expect(remindersRenewal({ ...none, plans: days(1, 2, 9) }, now)).toBeUndefined();
  expect(remindersRenewal({ ...none, plans: Array.from({ length: PLAN_REMINDER_LIMIT }, (_, i) => at(Math.min(11, Math.floor(i / 5)))) }, now)).toEqual(at(10));
});
test('the prayer alerts\' own reminder does for all when it comes in time', () => {
  expect(remindersRenewal({ ...none, adhkar: days(13), prayers: at(12) }, now)).toBeUndefined();
  expect(remindersRenewal({ ...none, halaqat: days(5), prayers: at(12) }, now)).toEqual(at(4));
  expect(remindersRenewal({ ...none, adhkar: days(0) }, now)).toBeUndefined();
});
