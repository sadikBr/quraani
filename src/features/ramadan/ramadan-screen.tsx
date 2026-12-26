import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { ArchPanel } from '@/components/craft/panels';
import { page, PageBar, Row, RowGroup, Section } from '@/components/craft/page';
import { Alert, Button, CheckMark, Tabs } from '@/components/ui';
import { currentGoal } from '@/features/plans/goal-limit';
import { shortDate, weekdayDateLabel } from '@/features/plans/presentation';
import { usePlans } from '@/features/plans/provider';
import { usePrayers } from '@/features/prayers/provider';
import { readerShape, withAlpha } from '@/features/quran-reader/design';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { formatList, formatNumber, t } from '@/i18n';
import { ramadanMonth, ramadanTotals, type RamadanDay, type RamadanMonth } from './log';
import { useRamadan } from './provider';

/** A Hijri year, without a thousands separator. */
export const yearText = (year: number) => formatNumber(year).replace(/[^\p{Nd}]/gu, '');

/**
 * The user's own Ramadan: before it, how long is left and getting ready (the month's khatma);
 * in it, each day's fast, wird and tarawih; and the days left to make up, counted down until the
 * next one.
 */
export function RamadanScreen() {
  const { palette: p } = useReadingPreferences();
  const { today, plans, ready } = usePlans();
  const { state } = usePrayers();
  const { log, read, error } = useRamadan();
  const month = ramadanMonth(today, state.hijriOffset);
  const before = ramadanMonth(today, state.hijriOffset, true);
  const goal = ready ? currentGoal(plans) : undefined;
  // The month just past (or last year's) is shown while anything of it was logged.
  const logged = before.days.some((d) => log.days[d]);
  return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar title={t('ramadan.log.open')} back={{ label: t('common.back'), onPress: () => router.canGoBack() ? router.back() : router.replace('/home') }} palette={p} />
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={page.content}>
      {error && <Alert variant="destructive" palette={p}>{t('ramadan.log.storageError')}</Alert>}
      <ArchPanel palette={p} contentStyle={{ alignItems: 'center', gap: 4 }}>
        <Text accessibilityRole="header" style={{ color: p.foreground, fontSize: 28, lineHeight: 46, fontFamily: 'ReaderNaskhBold' }}>{t('ramadan.before.title', { year: yearText(month.year) })}</Text>
        <Text style={{ color: p.ornament, fontSize: 16, lineHeight: 26, fontWeight: '600', textAlign: 'center' }}>{month.phase === 'during' ? t('ramadan.day', { day: month.days.indexOf(today) + 1 }) : t('ramadan.before.left', { count: month.until })}</Text>
        {month.phase === 'before' && <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 21, textAlign: 'center' }}>{t('ramadan.before.starts', { date: shortDate(month.days[0]) })}</Text>}
      </ArchPanel>
      {month.phase === 'before' ? <Section title={t('ramadan.before.prepare')} palette={p}>
        <RowGroup palette={p}>
          <Row icon="book" title={goal ? t('ramadan.khatma.open') : t('ramadan.khatma.action')} detail={goal ? goal.name : t('ramadan.before.khatmaDetail')} palette={p}
            onPress={() => goal ? router.push({ pathname: '/plans/[id]', params: { id: goal.id } }) : router.push({ pathname: '/plans/new', params: { type: 'wird', preset: 'ramadan' } })} />
          <Row icon="calendar" title={t('ramadan.log.title')} detail={t('ramadan.before.logDetail')} palette={p} />
        </RowGroup>
      </Section> : <Month key={month.year} month={month} today={today} />}
      <MakeUp month={month} />
      {logged && <>
        <MakeUp month={before} />
        <Section title={t('ramadan.before.title', { year: yearText(before.year) })} palette={p}><Totals totals={ramadanTotals(log, before, read)} /></Section>
      </>}
    </ScrollView>
  </SafeAreaView>;
}

/** The month's days on a calendar; the one chosen (today at first) with what is recorded of it. */
function Month({ month, today }: { month: RamadanMonth; today: string }) {
  const { palette: p } = useReadingPreferences();
  const { log, read } = useRamadan();
  const [chosen, setChosen] = useState<string | null>(null);
  const date = chosen ?? (month.days.includes(today) ? today : month.days[0]);
  const spoken = (day: string) => {
    const x = log.days[day];
    return [x?.fast === 'kept' ? t('ramadan.log.fast') : x?.fast === 'missed' ? t('ramadan.log.missed') : '', (x?.wird ?? read.has(day)) ? t('ramadan.log.wird') : '', x?.tarawih ? t('ramadan.log.tarawih') : ''].filter(Boolean);
  };
  return <>
    <Section title={date === today ? t('ramadan.log.today') : t('ramadan.log.dayLabel', { day: month.days.indexOf(date) + 1 })} detail={weekdayDateLabel(date)} palette={p}>
      <DayForm date={date} />
    </Section>
    <Section title={t('ramadan.log.title')} palette={p}>
      <View style={s.days}>
        {month.days.map((day, i) => {
          const x = log.days[day], on = day === date, future = day > today;
          const fill = x?.fast === 'kept' ? withAlpha(p.success, 0.22) : x?.fast === 'missed' ? withAlpha(p.warning, 0.24) : p.card;
          const label = formatList([t('ramadan.log.dayLabel', { day: i + 1 }), ...(future ? [t('ramadan.log.future')] : spoken(day).length ? spoken(day) : [t('ramadan.log.nothing')])]);
          const dot = (filled: boolean) => <View style={[s.dot, { backgroundColor: filled ? p.ornament : 'transparent', borderColor: filled ? p.ornament : withAlpha(p.mutedForeground, 0.4) }]} />;
          return <Pressable key={day} accessibilityRole="radio" accessibilityState={{ checked: on, disabled: future }} aria-checked={on} accessibilityLabel={label} disabled={future} onPress={() => setChosen(day)}
            style={[s.day, { backgroundColor: fill, borderColor: on ? p.primary : day === today ? withAlpha(p.ornament, 0.8) : p.border, borderWidth: on ? 2 : 1, opacity: future ? 0.45 : 1 }]}>
            <Text style={{ color: p.foreground, fontSize: 16, lineHeight: 24, fontFamily: 'ReaderNaskhBold' }}>{formatNumber(i + 1)}</Text>
            <View style={{ flexDirection: 'row', gap: 4 }}>{dot(x?.wird ?? read.has(day))}{dot(!!x?.tarawih)}</View>
          </Pressable>;
        })}
      </View>
      <Text style={{ color: p.mutedForeground, fontSize: 12, lineHeight: 18 }}>{t('ramadan.log.key')}</Text>
      <Totals totals={ramadanTotals(log, month, read)} />
    </Section>
  </>;
}

/** A day's three: its fast (kept, or to be made up), its wird and its tarawih. */
export function DayForm({ date }: { date: string }) {
  const { palette: p } = useReadingPreferences();
  const { log, read, mark } = useRamadan();
  const day: Partial<RamadanDay> = log.days[date] ?? {};
  const wird = day.wird ?? read.has(date);
  // Tapping the choice made takes it back.
  const fast = (value: 'kept' | 'missed') => mark(date, { fast: day.fast === value ? undefined : value });
  return <View style={{ gap: 10 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Text style={{ color: p.foreground, fontSize: 15, fontWeight: '600' }}>{t('ramadan.log.fast')}</Text>
      <View style={{ flex: 1 }}><Tabs<'kept' | 'missed' | 'none'> role="button" palette={p} label={t('ramadan.log.fast')} value={day.fast ?? 'none'} onChange={(value) => { if (value !== 'none') fast(value); }}
        options={[{ value: 'kept', label: t('ramadan.log.kept') }, { value: 'missed', label: t('ramadan.log.missed') }]} /></View>
    </View>
    <RowGroup palette={p}>
      <Row title={t('ramadan.log.wird')} detail={day.wird === undefined && wird ? t('ramadan.log.wirdFromGoal') : undefined} role="checkbox" selected={wird} palette={p} trailing={<CheckMark checked={wird} palette={p} />} onPress={() => mark(date, { wird: !wird })} />
      <Row title={t('ramadan.log.tarawih')} role="checkbox" selected={!!day.tarawih} palette={p} trailing={<CheckMark checked={!!day.tarawih} palette={p} />} onPress={() => mark(date, { tarawih: !day.tarawih })} />
    </RowGroup>
  </View>;
}

function Totals({ totals }: { totals: ReturnType<typeof ramadanTotals> }) {
  const { palette: p } = useReadingPreferences();
  return <View style={{ flexDirection: 'row', gap: 8 }}>
    {(['fasted', 'wird', 'tarawih'] as const).map((x) => <View key={x} accessible style={[s.total, { backgroundColor: p.card, borderColor: p.border }]}>
      <Text style={{ color: p.foreground, fontSize: 24, lineHeight: 38, fontFamily: 'ReaderNaskhBold' }}>{formatNumber(totals[x])}</Text>
      <Text numberOfLines={1} style={{ color: p.mutedForeground, fontSize: 12, lineHeight: 18 }}>{t(`ramadan.log.totals.${x}`)}</Text>
    </View>)}
  </View>;
}

/** The days of a Ramadan to make up, counted down as they are fasted. Nothing when there are none. */
export function MakeUp({ month }: { month: RamadanMonth }) {
  const { palette: p } = useReadingPreferences();
  const { log, setMade } = useRamadan();
  const { missed, left } = ramadanTotals(log, month);
  const made = Math.min(missed, log.made[month.year]?.count ?? 0);
  if (!missed) return null;
  return <Section title={t('ramadan.makeUp.title')} detail={t('ramadan.makeUp.of', { year: yearText(month.year) })} palette={p}>
    <View style={[s.makeUp, { backgroundColor: p.card, borderColor: p.border }]}>
      <Text accessibilityLiveRegion="polite" style={{ flex: 1, color: p.foreground, fontSize: 15, lineHeight: 24, fontWeight: '600' }}>{t('ramadan.makeUp.left', { count: left })}</Text>
      {made > 0 && <Button variant="ghost" size="sm" icon="undo" palette={p} onPress={() => setMade(month.year, made - 1)}>{t('ramadan.makeUp.undo')}</Button>}
      {left > 0 && <Button size="sm" icon="check" palette={p} onPress={() => setMade(month.year, made + 1)}>{t('ramadan.makeUp.done')}</Button>}
    </View>
  </Section>;
}

const s = StyleSheet.create({
  days: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  day: { width: '15%', flexGrow: 1, minHeight: 54, borderRadius: readerShape.control, alignItems: 'center', justifyContent: 'center', gap: 4 },
  dot: { width: 7, height: 7, borderRadius: 4, borderWidth: 1 },
  total: { flex: 1, minWidth: 0, alignItems: 'center', paddingVertical: 8, borderRadius: readerShape.lg, borderWidth: StyleSheet.hairlineWidth },
  makeUp: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, paddingHorizontal: 14, paddingVertical: 12, borderRadius: readerShape.card, borderWidth: StyleSheet.hairlineWidth },
});
