import type { Alarm } from './alarms';

const WORKDAYS = [1, 2, 3, 4, 5], EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
/** An alarm to begin from: half an hour before Fajr every day, or 8 o'clock on the days of work. */
export const newAlarm = (kind: 'prayer' | 'clock'): Alarm => ({
  id: `alarm-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`, name: '', on: true, since: 0,
  time: kind === 'prayer' ? { kind, prayer: 'fajr', offset: -30 } : { kind, minute: 8 * 60 }, weekdays: kind === 'prayer' ? EVERY_DAY : WORKDAYS,
  sound: 'phone', vibrate: true, snooze: 10,
});
