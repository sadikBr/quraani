import * as Linking from 'expo-linking';
import { athanModule, setNativeAlarms, testNativeAlarm, type AlarmEntry, type AlarmLabels } from '@/features/prayers/athan-native';
import type { DayClock } from '@/features/prayers/day-clock';
import type { TakbirId } from '@/features/prayers/settings';
import { t } from '@/i18n';
import { ringTimes, type Alarm, type AlarmSound } from './alarms';
import { alarmName, prayerLabel } from './labels';

/** Alarms ring from the app's Android module: there are none on iOS, on the web or in Expo Go. */
export const alarmsSupported = !!athanModule;
const TEST_SECONDS = 10;

const labels = (): AlarmLabels => ({ channel: t('alarms.screen.channel'), status: t('alarms.screen.status'), stop: t('alarms.screen.stop'), snoozed: t('alarms.screen.snoozed'), cancel: t('alarms.screen.cancel'), missed: t('alarms.screen.missed'), raise: t('alarms.screen.raise'), greeting: t('alarms.screen.greeting'), url: Linking.createURL('alarms') });
/** The module's name for a sound: the takbir is the one chosen in the prayer settings. */
export const soundKey = (sound: AlarmSound, takbir: TakbirId) => sound === 'takbir' ? `takbir:${takbir}` : sound;

/** An alarm with its times and its words, for the module. */
function alarmEntry(alarm: Alarm, now: Date, clock: DayClock, takbir: TakbirId): AlarmEntry {
  const { time } = alarm, lead = time.kind === 'prayer' && time.offset < 0 ? -time.offset : 0;
  return { id: alarm.id, since: alarm.since, ...ringTimes(alarm, now, clock), name: alarmName(alarm), detail: prayerLabel(time),
    until: time.kind === 'prayer' && lead ? t('alarms.screen.until', { prayer: t(`prayers.names.${time.prayer}`) }) : '', lead,
    sound: soundKey(alarm.sound, takbir), vibrate: alarm.vibrate, snooze: alarm.snooze, snoozeLabel: t('alarms.screen.snooze', { count: alarm.snooze }) };
}
/** Gives the phone the alarms that are on. Errors go to the caller. */
export const syncAlarms = (alarms: readonly Alarm[], now: Date, clock: DayClock, takbir: TakbirId) =>
  setNativeAlarms(labels(), alarms.filter((alarm) => alarm.on).map((alarm) => alarmEntry(alarm, now, clock, takbir)));
/** The alarm by its own path in a moment, so the phone can be locked first. */
export const testAlarm = (alarm: Alarm, now: Date, clock: DayClock, takbir: TakbirId) => testNativeAlarm(labels(), alarmEntry(alarm, now, clock, takbir), TEST_SECONDS);
