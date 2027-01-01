import { addDays, DAY_MINUTES, localDate } from '@/features/plans/dates';
import { instant } from '@/features/plans/reminder';
import type { DayClock } from '@/features/prayers/day-clock';
import { isPrayerId, type PrayerId } from '@/features/prayers/times';

/** When an alarm rings: so many minutes from a prayer (before it when below 0), or at a minute of the day. */
export type AlarmTime = { kind: 'prayer'; prayer: PrayerId; offset: number } | { kind: 'clock'; minute: number };
/** The phone's own alarm sound, recordings that come with the app (`res/raw/alarm_<sound>.ogg` in the module), and the takbir chosen in the prayer settings. */
export const SOUND_GROUPS = { yours: ['phone', 'takbir'], nature: ['birds', 'rooster', 'waves', 'stream'], tones: ['rising', 'calm', 'warm', 'lively', 'strong'] } as const;
export const ALARM_SOUNDS = [...SOUND_GROUPS.yours, ...SOUND_GROUPS.nature, ...SOUND_GROUPS.tones] as const;
export type AlarmSound = typeof ALARM_SOUNDS[number];
export const SNOOZES = [5, 10, 15, 20] as const;
/** How far from its prayer an alarm can be, and the step it is set by. */
export const OFFSET_LIMIT = 180;
export const OFFSET_STEP = 5;

export interface Alarm {
  id: string;
  /** The user's own word for it, or empty. */
  name: string;
  on: boolean;
  time: AlarmTime;
  /** The weekdays it rings on (0 is Sunday), those of its prayer; none: once, on `day`. */
  weekdays: number[];
  day?: string;
  sound: AlarmSound;
  vibrate: boolean;
  snooze: number;
  /** When it was last set or turned on: nothing before is owed. */
  since: number;
}
export interface AlarmsState { version: 1; alarms: Alarm[] }
export type AlarmChange = { type: 'set'; alarm: Alarm } | { type: 'remove'; id: string };

export const ALARMS_KEY = 'alarms:v1';
export const defaultAlarmsState: AlarmsState = { version: 1, alarms: [] };
const ALARM_LIMIT = 30;
export const NAME_LIMIT = 40;

const isTime = (time: AlarmTime) => time?.kind === 'prayer' ? isPrayerId(time.prayer) && Number.isInteger(time.offset) && Math.abs(time.offset) <= OFFSET_LIMIT
  : time?.kind === 'clock' && Number.isInteger(time.minute) && time.minute >= 0 && time.minute < DAY_MINUTES;
const isAlarm = (x: Alarm) => !!x && typeof x.id === 'string' && !!x.id && typeof x.name === 'string' && typeof x.on === 'boolean' && isTime(x.time) && Array.isArray(x.weekdays)
  && x.weekdays.every((d) => Number.isInteger(d) && d >= 0 && d <= 6) && (x.day === undefined || /^\d{4}-\d{2}-\d{2}$/.test(x.day)) && ALARM_SOUNDS.includes(x.sound)
  && typeof x.vibrate === 'boolean' && Number.isInteger(x.snooze) && x.snooze >= 1 && x.snooze <= 60 && Number.isFinite(x.since);
/** Alarms that cannot be read are left out, and never cost the others. */
export function decodeAlarms(raw: string | null): AlarmsState {
  if (!raw) return defaultAlarmsState;
  const saved = JSON.parse(raw) as AlarmsState;
  return { version: 1, alarms: Array.isArray(saved?.alarms) ? saved.alarms.filter(isAlarm).slice(0, ALARM_LIMIT) : [] };
}
export function applyAlarms(state: AlarmsState, change: AlarmChange): AlarmsState {
  if (change.type === 'remove') return { ...state, alarms: state.alarms.filter((x) => x.id !== change.id) };
  const known = state.alarms.some((x) => x.id === change.alarm.id);
  return { ...state, alarms: known ? state.alarms.map((x) => x.id === change.alarm.id ? change.alarm : x) : [...state.alarms, change.alarm].slice(-ALARM_LIMIT) };
}

type Times = Pick<Alarm, 'time' | 'weekdays' | 'day'>;
const weekdayOf = (day: string) => new Date(`${day}T12:00:00Z`).getUTCDay();
/** When an alarm rings for a day, on whatever day that falls; nothing where the prayer's time is not known. */
function ringAt({ time }: Pick<Alarm, 'time'>, day: string, clock: DayClock): Date | undefined {
  if (time.kind === 'clock') return instant(day, time.minute);
  const at = clock(time.prayer, day);
  return at === undefined ? undefined : instant(day, at + time.offset);
}
/** The days it rings on, near `from`. */
const days = (alarm: Times, from: string, count: number) => !alarm.weekdays.length ? alarm.day ? [alarm.day] : []
  : Array.from({ length: count }, (_, i) => addDays(from, i - 1)).filter((day) => alarm.weekdays.includes(weekdayOf(day)));
/** The next time it rings after `now`, whether or not it is on. */
export function nextRing(alarm: Times, now: Date, clock: DayClock): Date | undefined {
  return days(alarm, localDate(now), 10).map((day) => ringAt(alarm, day, clock)).find((at) => at && at.getTime() > now.getTime());
}
/** An alarm as it is set or turned on now: one that rings once is given its day, the first whose time is still to come. */
export function setNow(alarm: Alarm, now: Date, clock: DayClock): Alarm {
  const today = localDate(now), { day: _, ...rest } = alarm;
  if (alarm.weekdays.length) return { ...rest, on: true, since: now.getTime() };
  const day = [today, addDays(today, 1), addDays(today, 2)].find((x) => { const at = ringAt(alarm, x, clock); return at && at.getTime() > now.getTime(); });
  return { ...rest, on: true, since: now.getTime(), ...(day ? { day } : {}) };
}
/** On, and still to ring: one that rang once is off. */
export const isSet = (alarm: Alarm, now: Date, clock: DayClock) => alarm.on && (alarm.weekdays.length > 0 || !!nextRing(alarm, now, clock));
/** The alarm that rings first, and when. */
export function firstRing(alarms: readonly Alarm[], now: Date, clock: DayClock) {
  return alarms.flatMap((alarm) => { const at = alarm.on ? nextRing(alarm, now, clock) : undefined; return at ? [{ alarm, at }] : []; }).sort((a, b) => a.at.getTime() - b.at.getTime())[0];
}

/** How far ahead the prayers' times are given to the phone, which then goes on by the last one's hour. */
const DAYS_AHEAD = 90;
/** When an alarm rings, for the Android module: the clock's minute, or each time worked out from the prayers. */
export function ringTimes(alarm: Alarm, now: Date, clock: DayClock): { minute?: number; weekdays: number[]; times: number[]; repeats: boolean } {
  const { time, weekdays } = alarm, repeats = weekdays.length > 0;
  if (time.kind === 'clock' && repeats) return { minute: time.minute, weekdays, times: [], repeats };
  // From yesterday's: one due a moment ago has still to ring.
  return { weekdays, repeats, times: days(alarm, localDate(now), DAYS_AHEAD).flatMap((day) => ringAt(alarm, day, clock)?.getTime() ?? []) };
}
