import { View } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { RowGroup } from '@/components/craft/page';
import { Chip } from '@/components/ui';
import { t } from '@/i18n';
import { useDayClock, type DayClock } from '../prayers/day-clock';
import { Segments } from '../quran-reader/components/ui/reader-chrome';
import { useReadingPreferences } from '../quran-reader/state/reading-preferences-provider';
import { SwitchRow } from './components';
import { DAY_MINUTES, localDate, minuteText } from './dates';
import { remindersSupported } from './notifications';
import { PlanDateField } from './plan-date-field';
import { PrayerPlace } from './prayer-place';
import { windowSpan } from './reading-window';
import { AFTER_PRAYER, afterPrayerMinutes, beforeEndChoices, beforeEndLabel, beforeEndWithin, FRIDAY_NOON } from './reminder';
import type { ReadingWindow } from './types';

/**
 * A goal's two reminders, each on its own switch: one at an hour (or as its window opens), and one
 * a while before its time ends, which comes only if the day's portion is not done by then.
 */
export function ReminderFields({ label, detail, disabled = !remindersSupported, enabled, onEnabled, time, onTime, beforeEnd, onBeforeEnd, window, day = localDate(), atStart = false, onAtStart, afterPrayers, onAfterPrayers }: {
  label: string; detail: string; disabled?: boolean; enabled: boolean; onEnabled: (enabled: boolean) => void; time: string; onTime: (time: string) => void;
  beforeEnd: number | undefined; onBeforeEnd: (minutes: number | undefined) => void;
  /** A recurring reading's window, and the day whose times it is shown with. */ window?: ReadingWindow; day?: string; atStart?: boolean; onAtStart?: (atStart: boolean) => void;
  /** Minutes after each prayer, where the goal can be reminded of after them all (`onAfterPrayers`). */ afterPrayers?: number; onAfterPrayers?: (minutes: number | undefined) => void;
}) {
  const { palette: p } = useReadingPreferences();
  const clock = useDayClock();
  const choices = beforeEndChoices(window, day), chosen = beforeEndWithin(window, day, beforeEnd);
  const end = window ? windowSpan(window, day, clock).end : DAY_MINUTES;
  return <View style={{ gap: 14 }}>
    <RowGroup palette={p}><SwitchRow icon="bell" label={label} detail={detail} checked={enabled} onChange={onEnabled} disabled={disabled} /></RowGroup>
    {enabled && <>
      {window && onAtStart && <Segments palette={p} value={atStart ? 'start' : 'time'} onChange={(value) => onAtStart(value === 'start')} options={[{ value: 'start', label: t('recurring.window.reminderAtStart') }, { value: 'time', label: t('recurring.window.reminderAtTime') }]} />}
      {onAfterPrayers && <Segments palette={p} value={afterPrayers ? 'prayers' : 'time'} onChange={(value) => onAfterPrayers(value === 'prayers' ? 30 : undefined)} options={[{ value: 'time', label: t('plans.afterPrayers.atTime') }, { value: 'prayers', label: t('plans.afterPrayers.each') }]} />}
      {onAfterPrayers && afterPrayers ? <AfterPrayers delay={afterPrayers} day={day} clock={clock} onChange={onAfterPrayers} /> : !(window && atStart) && <PlanDateField label={t('goals.reminder.time')} mode="time" value={time} onChange={onTime} />}
    </>}
    {choices.length > 0 && <RowGroup palette={p}><SwitchRow icon="alarm" label={t(`plans.beforeEnd.${window ? 'toggleWindow' : 'toggleDay'}`)} detail={t('plans.beforeEnd.toggleDetail')} checked={!!chosen} onChange={(on) => onBeforeEnd(on ? beforeEndWithin(window, day, 60) : undefined)} disabled={disabled} /></RowGroup>}
    {!!chosen && <View style={{ gap: 10 }}>
      <View accessibilityRole="radiogroup" accessibilityLabel={t('plans.beforeEnd.choose')} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{choices.map((minutes) =>
        <Chip key={minutes} palette={p} accessibilityRole="radio" label={beforeEndLabel(minutes)} selected={minutes === chosen} onPress={() => onBeforeEnd(minutes)} />)}</View>
      <Text accessibilityLiveRegion="polite" style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 22 }}>{t(window?.toPrayer ? 'plans.beforeEnd.comesBeforePrayer' : 'plans.beforeEnd.comes', { time: minuteText((end - chosen + DAY_MINUTES) % DAY_MINUTES), prayer: window?.toPrayer ? t(`prayers.names.${window.toPrayer}`) : '' })}</Text>
    </View>}
  </View>;
}

/** How long after each adhan the reminder comes, and the five times it gives on `day`. */
function AfterPrayers({ delay, day, clock, onChange }: { delay: number; day: string; clock: DayClock; onChange: (minutes: number) => void }) {
  const { palette: p } = useReadingPreferences();
  const times = afterPrayerMinutes(delay, day, clock);
  return <View style={{ gap: 12 }}>
    <Text style={{ color: p.foreground, fontSize: 16, lineHeight: 24, fontWeight: '600' }}>{t('plans.afterPrayers.delay')}</Text>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }} accessibilityRole="radiogroup" accessibilityLabel={t('plans.afterPrayers.delay')}>
      {AFTER_PRAYER.map((minutes) => <Chip key={minutes} palette={p} accessibilityRole="radio" label={t(`plans.afterPrayers.amount.m${minutes}`)} selected={minutes === delay} onPress={() => onChange(minutes)} />)}
    </View>
    {times.length > 0 && <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>{times.map(({ prayer, minute }) => <View key={prayer} accessible style={{ flex: 1, alignItems: 'center' }}>
      <Text style={{ color: p.foreground, fontSize: 18, lineHeight: 30, fontFamily: 'ReaderNaskhBold' }}>{t(`prayers.names.${prayer}`)}</Text>
      <Text style={{ color: p.ornament, fontSize: 15, lineHeight: 22, fontFamily: 'UiNumericSemiBold' }}>{minuteText(minute)}</Text>
    </View>)}</View>}
    <View>
      <PrayerPlace />
      <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 22, textAlign: 'center' }}>{t('plans.afterPrayers.note')}{delay < FRIDAY_NOON ? ` ${t('plans.afterPrayers.friday')}` : ''}</Text>
    </View>
  </View>;
}
