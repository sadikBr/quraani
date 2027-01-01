import { useState } from 'react';
import { Pressable, StyleSheet, Text as NativeText, View, useWindowDimensions } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { BrushStroke, Medallion } from '@/components/craft/marks';
import { Tabs } from '@/components/ui';
import { shortDate } from '@/features/plans/presentation';
import { shiftDay } from '@/features/prayers/times';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-chrome';
import { readerLayout, withAlpha } from '@/features/quran-reader/design';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { formatList, formatNumber, t } from '@/i18n';
import { useRamadan } from '@/features/ramadan/provider';
import { closedDay, FASTS, fastsOn, hijriMonth } from './days';
import { hijriDayName, hijriMonthName, weekdayName, whyFast, yearText } from './labels';
import { fastedOn, fastingTotals } from './log';
import { useFasting } from './provider';

/** Monday first, as the calendar in Morocco. */
const WEEK = [1, 2, 3, 4, 5, 6, 0] as const;

/**
 * A Hijri month between its arrows, a week to a line: the days fasted are gold stars, those
 * recommended empty ones. A day is chosen (today at first) and marked under it.
 */
export function FastingCalendar() {
  const { palette: p } = useReadingPreferences();
  const { state, today, offset } = useFasting();
  const { log: ramadan } = useRamadan();
  const [anchor, setAnchor] = useState(today), [picked, setPicked] = useState(today);
  const month = hijriMonth(anchor, offset), { days } = month, inRamadan = month.month === 9, totals = fastingTotals(state, month, offset);
  const chosen = days.includes(picked) ? picked : days.includes(today) ? today : undefined;
  const fasts = state.chosen.fasts.length ? state.chosen.fasts : FASTS;
  const lead = (new Date(`${days[0]}T12:00:00Z`).getUTCDay() + 6) % 7;
  const cells: (string | null)[] = [...Array.from({ length: lead }, () => null), ...days];
  while (cells.length % 7) cells.push(null);
  const star = Math.min(44, (Math.min(useWindowDimensions().width, readerLayout.maxWidth) - 32) / 7 - 4);
  const arrow = (icon: 'chevron' | 'chevron-right', label: string, to: string) => <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={6} onPress={() => setAnchor(to)}
    style={({ pressed }) => [s.arrow, { opacity: pressed ? 0.6 : 1 }]}><ReaderIcon name={icon} color={p.ornament} size={20} /></Pressable>;
  return <View style={{ gap: 6 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {/* Reading runs right to left: the earlier month is to the right. */}
      {arrow('chevron-right', t('fasting.calendar.previous'), shiftDay(days[0], -1))}
      <View style={{ flex: 1, alignItems: 'center' }}>
        <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={{ color: p.foreground, fontSize: 21, lineHeight: 34, fontFamily: 'ReaderNaskhBold' }}>{t('fasting.calendar.month', { month: hijriMonthName(month.month), year: yearText(month.year) })}</Text>
        <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 21 }}>{inRamadan ? t('fasting.calendar.ramadan') : t('fasting.calendar.count', { count: totals.month })}</Text>
      </View>
      {arrow('chevron', t('fasting.calendar.next'), shiftDay(days[days.length - 1], 1))}
    </View>
    <View style={s.week} aria-hidden>{WEEK.map((day) => <Text key={day} style={{ flex: 1, color: p.mutedForeground, fontSize: 14, lineHeight: 22, textAlign: 'center' }}>{t(`common.weekdays.letter.${day}`)}</Text>)}</View>
    <View accessibilityRole="radiogroup">
      {Array.from({ length: cells.length / 7 }, (_, i) => <View key={i} style={s.week}>
        {cells.slice(i * 7, i * 7 + 7).map((day, j) => {
          if (!day) return <View key={j} style={{ flex: 1 }} />;
          const number = days.indexOf(day) + 1, on = day === chosen, kept = inRamadan ? ramadan.days[day]?.fast : undefined;
          // A day of Ramadan shows what its log says: fasted, or to be made up.
          const fasted = inRamadan ? kept === 'kept' : !!fastedOn(state, day), owed = kept === 'missed', recommended = fastsOn(day, offset).some((fast) => fasts.includes(fast));
          return <Pressable key={day} accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on} onPress={() => setPicked(day)}
            accessibilityLabel={formatList([hijriDayName(day, offset), ...(day === today ? [t('fasting.today')] : []), ...(fasted ? [t('fasting.calendar.fasted')] : owed ? [t('ramadan.log.missed')] : recommended ? [t('fasting.calendar.recommended')] : [])])}
            style={({ pressed }) => [s.day, { opacity: pressed ? 0.6 : 1 }]}>
            <View style={{ width: star, height: star, alignItems: 'center', justifyContent: 'center' }}>
              {fasted || recommended || owed ? <Medallion value={number} size={star - 4} palette={p} current={fasted} />
                : <NativeText style={{ color: day > today ? withAlpha(p.mutedForeground, 0.75) : p.foreground, fontSize: 18, fontFamily: 'Markazi' }}>{formatNumber(number)}</NativeText>}
            </View>
            <BrushStroke on={on} width={22} color={p.ornament} />
          </Pressable>;
        })}
      </View>)}
    </View>
    <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 22, textAlign: 'center' }}>{t(inRamadan ? 'fasting.calendar.ramadanKey' : 'fasting.calendar.key')}</Text>
    {chosen && <DayMark key={chosen} day={chosen} />}
    {totals.year > 0 && <Text style={{ marginTop: 6, color: p.mutedForeground, fontSize: 14.5, lineHeight: 23, textAlign: 'center' }}>{t('fasting.year', { count: totals.year, year: yearText(month.year) })}</Text>}
  </View>;
}

/** The day chosen: what it is, why it is fasted, and whether it was. */
function DayMark({ day }: { day: string }) {
  const { palette: p } = useReadingPreferences();
  const { state, today, offset, left, mark } = useFasting();
  const { log: ramadan, mark: markRamadan } = useRamadan();
  const closed = closedDay(day, offset), fasts = fastsOn(day, offset), as = fastedOn(state, day);
  const note = closed ? t(`fasting.day.${closed}`) : fasts.length ? whyFast({ day, fasts }, offset) : day > today ? t('fasting.day.future') : '';
  return <View style={{ marginTop: 8, gap: 10 }}>
    <View style={{ alignItems: 'center' }}>
      <Text accessibilityRole="header" style={{ color: p.foreground, fontSize: 20, lineHeight: 32, fontFamily: 'ReaderNaskhBold' }}>{day === today ? formatList([t('fasting.today'), weekdayName(day)]) : hijriDayName(day, offset)}</Text>
      <Text style={{ color: p.mutedForeground, fontSize: 14.5, lineHeight: 23, textAlign: 'center' }}>{formatList([shortDate(day), ...(note && !closed ? [note] : [])])}</Text>
      {closed && <Text style={{ color: p.mutedForeground, fontSize: 14.5, lineHeight: 23, textAlign: 'center' }}>{note}</Text>}
    </View>
    {/* A choice tapped again is taken back. A day of Ramadan is made up only while some are owed. */}
    {!closed && day <= today && <Tabs<'own' | 'made' | 'none'> role="button" palette={p} label={t('fasting.day.label')} value={as ?? 'none'} onChange={(value) => mark(day, value === as ? 'none' : value)}
      options={[{ value: 'own', label: t('fasting.day.own') }, ...(left > 0 || as === 'made' ? [{ value: 'made' as const, label: t('fasting.day.made') }] : [])]} />}
    {/* The same answer as on Ramadan's own page: kept in its log. */}
    {closed === 'ramadan' && day <= today && <Tabs<'kept' | 'missed' | 'none'> role="button" palette={p} label={t('ramadan.log.fast')} value={ramadan.days[day]?.fast ?? 'none'}
      onChange={(value) => { if (value !== 'none') markRamadan(day, { fast: ramadan.days[day]?.fast === value ? undefined : value }); }}
      options={[{ value: 'kept', label: t('ramadan.log.kept') }, { value: 'missed', label: t('ramadan.log.missed') }]} />}
  </View>;
}

const s = StyleSheet.create({
  arrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  week: { flexDirection: 'row' },
  day: { flex: 1, alignItems: 'center', paddingVertical: 1 },
});
