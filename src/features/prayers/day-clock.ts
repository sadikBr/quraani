import { useSyncExternalStore } from 'react';
import { dayTimes, shiftDay, type PrayerId } from './times';
import type { PrayerState } from './settings';

/**
 * The prayer times for what follows them elsewhere in the app (a goal open from maghrib to
 * maghrib): the minute of a day a prayer comes at, in the place and by the calculation chosen in
 * the prayer settings. Undefined while no place is chosen, or where the sun does not set that day.
 */
export type DayClock = (prayer: PrayerId, day: string) => number | undefined;

type Settings = Pick<PrayerState, 'location' | 'method' | 'madhab' | 'adjustments'>;

/** `settings` as a clock, each day worked out once. A time past midnight counts on from the day's: 00:10 is 1450. */
export function dayClock({ location, ...settings }: Settings): DayClock {
  if (!location) return () => undefined;
  const days = new Map<string, Partial<Record<PrayerId, number>>>();
  return (prayer, day) => {
    let minutes = days.get(day);
    if (!minutes) {
      const next = shiftDay(day, 1);
      minutes = Object.fromEntries(Object.entries(dayTimes(location, day, settings)).flatMap(([id, at]) => Number.isFinite(at.getTime())
        ? [[id, at.getHours() * 60 + at.getMinutes() + (at.getTime() >= new Date(`${next}T00:00:00`).getTime() ? 1440 : 0)]] : []));
      if (days.size > 400) days.clear();
      days.set(day, minutes);
    }
    return minutes[prayer];
  };
}

let key = '', current: DayClock = () => undefined;
const listeners = new Set<() => void>();
/** The clock in use; what reads it is told of a change (`onDayClock`). */
export const prayerMinute: DayClock = (prayer, day) => current(prayer, day);
export function setDayClock({ location, method, madhab, adjustments }: Settings) {
  const next = JSON.stringify([location && [location.latitude, location.longitude], method, madhab, adjustments]);
  if (next === key) return;
  key = next;
  current = dayClock({ location, method, madhab, adjustments });
  listeners.forEach((listener) => listener());
}
/** The clock in use, in what is drawn with it: another one when the place or the calculation changes. */
export const useDayClock = () => useSyncExternalStore(onDayClock, () => current, () => current);
export function onDayClock(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
