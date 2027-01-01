import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { existsSync } from 'node:fs';
import { ALARM_SOUNDS, applyAlarms, decodeAlarms, defaultAlarmsState, firstRing, isSet, nextRing, ringTimes, setNow } from '../src/features/alarms/alarms';
import { newAlarm } from '../src/features/alarms/form-state';
import { daysLabel, durationLabel, prayerLabel, timeLabel, untilLabel } from '../src/features/alarms/labels';
import { dayClock } from '../src/features/prayers/day-clock';
import { formatNumber } from '../src/i18n';
import { defaultPrayerState } from '../src/features/prayers/settings';

// Fajr at 06:00 on the first of the month, and a minute earlier each day.
const clock = (prayer, day) => ({ fajr: 360, isha: 1200 })[prayer] === undefined ? undefined : (prayer === 'fajr' ? 361 - Number(day.slice(8)) : 1200);
const at = (text) => new Date(`${text}:00`), friday = '2027-01-01';
const fajr = (x = {}) => ({ ...newAlarm('prayer'), id: 'fajr', ...x }), work = (x = {}) => ({ ...newAlarm('clock'), id: 'work', ...x });

/** The digits of numbers in words, as this Bun writes them. */
const words = (text) => text.replace(/\d+/g, (n) => formatNumber(Number(n)));

describe('when an alarm rings', () => {
  test('it follows its prayer, each day at its own time', () => {
    expect(nextRing(fajr(), at(`${friday}T05:00`), clock)).toEqual(at(`${friday}T05:30`));
    expect(nextRing(fajr(), at(`${friday}T05:30`), clock)).toEqual(at('2027-01-02T05:29'));
    expect(nextRing(fajr({ weekdays: [1] }), at(`${friday}T12:00`), clock)).toEqual(at('2027-01-04T05:27'));
    expect(nextRing(fajr({ time: { kind: 'prayer', prayer: 'fajr', offset: 20 } }), at(`${friday}T05:00`), clock)).toEqual(at(`${friday}T06:20`));
    // Three hours after Isha is the next day's, and still Thursday's alarm.
    expect(nextRing(fajr({ weekdays: [4], time: { kind: 'prayer', prayer: 'isha', offset: 300 } }), at(`${friday}T00:30`), clock)).toEqual(at(`${friday}T01:00`));
    expect(nextRing(fajr(), at(`${friday}T05:00`), () => undefined)).toBeUndefined();
  });
  test('or rings at an hour, on its weekdays', () => {
    expect(nextRing(work(), at(`${friday}T07:59`), clock)).toEqual(at(`${friday}T08:00`));
    expect(nextRing(work(), at(`${friday}T08:00`), clock)).toEqual(at('2027-01-04T08:00'));
  });
  test('without weekdays it rings once, and is then off', () => {
    const now = at(`${friday}T09:00`), once = setNow(work({ weekdays: [] }), now, clock);
    expect(once).toMatchObject({ on: true, day: '2027-01-02', since: now.getTime() });
    expect([isSet(once, now, clock), isSet(once, at('2027-01-02T08:00'), clock)]).toEqual([true, false]);
    expect(setNow(once, at('2027-01-02T10:00'), clock).day).toBe('2027-01-03');
    expect(setNow({ ...once, weekdays: [5] }, now, clock)).not.toHaveProperty('day');
  });
  test('the one that rings first is told, among those that are on', () => {
    const now = at(`${friday}T04:00`), alarms = [work(), fajr()];
    expect(firstRing(alarms, now, clock).alarm.id).toBe('fajr');
    expect(firstRing([work(), fajr({ on: false })], now, clock).alarm.id).toBe('work');
    expect(firstRing([], now, clock)).toBeUndefined();
  });
});

describe('what the phone is given', () => {
  test('an hour as it is, and a prayer as its times for months ahead', () => {
    const now = at(`${friday}T05:31`);
    expect(ringTimes(work(), now, clock)).toEqual({ minute: 480, weekdays: [1, 2, 3, 4, 5], times: [], repeats: true });
    const { minute, times, repeats } = ringTimes(fajr(), now, clock);
    expect([minute, repeats, times.length]).toEqual([undefined, true, 90]);
    expect(times.includes(at(`${friday}T05:30`).getTime())).toBe(true); // due a moment ago: it may have yet to ring
    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(ringTimes(setNow(work({ weekdays: [] }), now, clock), now, clock)).toMatchObject({ times: [at(`${friday}T08:00`).getTime()], repeats: false });
  });
  test('the real times of a city, a minute or so apart from day to day', () => {
    const real = dayClock({ ...defaultPrayerState, location: { source: 'city', city: 'casablanca', latitude: 33.5883, longitude: -7.6114, updated: '' } });
    const { times } = ringTimes(fajr(), at(`${friday}T05:00`), real);
    expect(times).toHaveLength(90);
    for (let i = 1; i < times.length; i++) expect(Math.abs(times[i] - times[i - 1] - 86_400_000)).toBeLessThanOrEqual(61 * 60_000);
  });
  test('every function the app calls is in the Android module, and its service and screen in the manifest', () => {
    const module = readFileSync('modules/athan/android/src/main/java/expo/modules/athan/AthanModule.kt', 'utf8'), manifest = readFileSync('modules/athan/android/src/main/AndroidManifest.xml', 'utf8');
    for (const name of ['setAlarms', 'testAlarm', 'isAlarmRinging', 'stopAlarm', 'tryAlarmSound', 'alarmVolume', 'openSoundSettings']) expect(module).toContain(`Function("${name}")`);
    for (const name of ['AlarmService', 'AlarmActivity', 'AlarmReceiver']) expect(manifest).toContain(`expo.modules.athan.${name}"`);
    expect(manifest).toContain('android.permission.USE_EXACT_ALARM');
    for (const sound of ALARM_SOUNDS) if (sound !== 'phone' && sound !== 'takbir') expect(existsSync(`modules/athan/android/src/main/res/raw/alarm_${sound}.ogg`)).toBe(true);
  });
});

describe('what is kept', () => {
  test('alarms are set, changed and removed, and one that cannot be read never costs the others', () => {
    let state = applyAlarms(defaultAlarmsState, { type: 'set', alarm: fajr() });
    state = applyAlarms(state, { type: 'set', alarm: work() });
    state = applyAlarms(state, { type: 'set', alarm: fajr({ name: 'قيام الليل' }) });
    expect(state.alarms.map((x) => [x.id, x.name])).toEqual([['fajr', 'قيام الليل'], ['work', '']]);
    expect(decodeAlarms(JSON.stringify(state))).toEqual(state);
    for (const broken of [{ time: { kind: 'prayer', prayer: 'duha', offset: 0 } }, { time: { kind: 'clock', minute: 1440 } }, { weekdays: [7] }, { snooze: 0 }, { sound: 'x' }])
      expect(decodeAlarms(JSON.stringify({ ...state, alarms: [{ ...fajr(), ...broken }, work()] })).alarms.map((x) => x.id)).toEqual(['work']);
    expect(applyAlarms(state, { type: 'remove', id: 'fajr' }).alarms.map((x) => x.id)).toEqual(['work']);
    expect(decodeAlarms(null)).toEqual(defaultAlarmsState);
  });
});

test('an alarm says when it rings in words', () => {
  const now = at(`${friday}T22:10`);
  expect(prayerLabel(fajr().time)).toBe(words('30 دقيقة قبل الفجر'));
  expect(prayerLabel({ kind: 'prayer', prayer: 'isha', offset: 75 })).toBe(words('ساعة و15 دقيقة بعد العشاء'));
  expect(prayerLabel({ kind: 'prayer', prayer: 'fajr', offset: 0 })).toBe(words('عند الفجر'));
  expect([durationLabel(120), durationLabel(120, true), durationLabel(5)]).toEqual(['ساعتان', 'ساعتين', words('5 دقائق')]);
  expect([daysLabel(fajr()), daysLabel(work()), daysLabel(work({ weekdays: [] }))]).toEqual(['كل يوم', 'من الاثنين إلى الجمعة', 'مرة واحدة']);
  expect([timeLabel(fajr(), now, clock), timeLabel(work(), now, clock), timeLabel(fajr(), now, () => undefined)]).toEqual(['05:29', '08:00', '']);
  expect(untilLabel(now, at('2027-01-02T05:29'))).toBe(words('بعد 7 ساعات و19 دقيقة'));
  expect(untilLabel(now, at('2027-01-04T22:30'))).toBe(words('بعد 3 أيام'));
});
