import { clock as clockText } from '@/features/prayers/times';
import { minuteText } from '@/features/plans/dates';
import type { DayClock } from '@/features/prayers/day-clock';
import { weekdaysLabel } from '@/features/plans/recurring';
import { formatDate, t } from '@/i18n';
import { nextRing, type Alarm, type AlarmTime } from './alarms';

/** «30 دقيقة», «ساعة و15 دقيقة»; `after`: as it is said after «بعد». */
export function durationLabel(minutes: number, after = false) {
  const hours = Math.floor(minutes / 60), rest = minutes % 60, form = after ? 'after' : 'plain';
  const parts = [...(hours ? [t(`alarms.duration.${form}.hours`, { count: hours })] : []), ...(rest || !hours ? [t(`alarms.duration.${form}.minutes`, { count: rest })] : [])];
  return parts.length > 1 ? t('alarms.duration.both', { hours: parts[0], minutes: parts[1] }) : parts[0];
}
/** «30 دقيقة قبل الفجر», «عند الفجر»; nothing for an hour, which says itself. */
export function prayerLabel(time: AlarmTime) {
  if (time.kind === 'clock') return '';
  const prayer = t(`prayers.names.${time.prayer}`);
  return time.offset ? t(`alarms.${time.offset < 0 ? 'before' : 'after'}`, { duration: durationLabel(Math.abs(time.offset)), prayer }) : t('alarms.at', { prayer });
}
/** When it rings next, as the clock says it: «05:31». An hour is known without one. */
export function timeLabel(alarm: Pick<Alarm, 'time' | 'weekdays' | 'day'>, now: Date, clock: DayClock) {
  if (alarm.time.kind === 'clock') return minuteText(alarm.time.minute);
  const at = nextRing(alarm, now, clock);
  return at ? clockText(at) : '';
}
/** The days it rings on: «كل يوم», «من الاثنين إلى الجمعة», or for one that rings once its day. */
const isWorkdays = (days: number[]) => days.length === 5 && !days.includes(0) && !days.includes(6);
export const daysLabel = (alarm: Pick<Alarm, 'weekdays' | 'day'>) => isWorkdays(alarm.weekdays) ? t('alarms.workdays') : alarm.weekdays.length ? weekdaysLabel(alarm.weekdays) : alarm.day ? t('alarms.onceOn', { day: formatDate(alarm.day, { weekday: 'long' }) }) : t('alarms.once');
/** «بعد 7 ساعات و20 دقيقة», to the minute, rounded up. */
export function untilLabel(now: Date, at: Date) {
  const minutes = Math.max(1, Math.ceil((at.getTime() - now.getTime()) / 60_000)), days = Math.floor(minutes / 1440);
  return t('alarms.in', { duration: days ? t('alarms.duration.after.days', { count: days }) : durationLabel(minutes, true) });
}
export const alarmName = (alarm: Pick<Alarm, 'name'>) => alarm.name.trim() || t('alarms.defaultName');
