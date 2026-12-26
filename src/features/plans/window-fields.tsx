import { View } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { RowGroup } from '@/components/craft/page';
import { t } from '@/i18n';
import { useReadingPreferences } from '../quran-reader/state/reading-preferences-provider';
import { SwitchRow } from './components';
import { DAY_MINUTES, minuteText, textMinute } from './dates';
import { PlanDateField } from './plan-date-field';
import { inWindow, windowCrosses } from './recurring';
import type { ReadingWindow } from './types';

/** The hours first offered: three, from the goal's usual time. */
export const firstWindow = (hour: number): ReadingWindow => ({ from: hour * 60, to: (hour * 60 + 180) % DAY_MINUTES });
/** A reminder's time kept in the window: at its start, when it falls outside. */
export const timeInWindow = (window: ReadingWindow | undefined, time: string) => !window || window.from === window.to || inWindow(window, textMinute(time)) ? time : minuteText(window.from);

/** Whether a recurring reading is open only part of the day, and from when to when. */
export function WindowFields({ window, usualHour, onChange }: { window: ReadingWindow | undefined; usualHour: number; onChange: (window: ReadingWindow | undefined) => void }) {
  const { palette: p } = useReadingPreferences();
  const same = !!window && window.from === window.to;
  return <View style={{ gap: 12 }}>
    <RowGroup palette={p}><SwitchRow icon="clock" label={t('recurring.window.toggle')} detail={t('recurring.window.toggleDetail')} checked={!!window} onChange={(on) => onChange(on ? firstWindow(usualHour) : undefined)} /></RowGroup>
    {window && <>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}><PlanDateField label={t('recurring.window.from')} mode="time" value={minuteText(window.from)} onChange={(value) => onChange({ ...window, from: textMinute(value) })} /></View>
        <View style={{ flex: 1 }}><PlanDateField label={t('recurring.window.to')} mode="time" value={minuteText(window.to)} onChange={(value) => onChange({ ...window, to: textMinute(value) })} /></View>
      </View>
      {(same || windowCrosses(window)) && <Text accessibilityLiveRegion="polite" style={{ color: same ? p.destructive : p.mutedForeground, fontSize: 13, lineHeight: 21 }}>{same ? t('recurring.window.same') : t('recurring.window.crosses')}</Text>}
    </>}
  </View>;
}
