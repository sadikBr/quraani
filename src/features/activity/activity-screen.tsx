import { Surface } from '@/components/craft/surface';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text as NativeText, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { PageBar, PageTitle, Section, page } from '@/components/craft/page';
import { ArchPanel } from '@/components/craft/panels';
import { IconTile } from '@/components/ui';
import { readerShape, withAlpha } from '@/features/quran-reader/design';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-chrome';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { weekdayDateLabel } from '@/features/plans/presentation';
import { formatDate, formatNumber, t } from '@/i18n';
import { Medal } from '@/components/gilding/medallion';
import { LeatherPanel } from '@/components/gilding/boards';
import { BoardCount, Facts } from '@/components/gilding/leather';
import { useSize } from '@/components/gilding/metal';
import { SeatStar } from '@/components/gilding/seats';
import { monthWeeks, recentDays, shiftMonth } from './log';
import { useActivity } from './provider';
import { streakMessage } from './streak-card';

/** Monday first, as the calendars of Morocco; indexed like `Date.getUTCDay()`. */
const WEEK = [1, 2, 3, 4, 5, 6, 0] as const;

/**
 * The user's days («مواظبتك»): the run they are on with a word to keep it going, the longest run
 * and the count of all the days, then any month as a calendar with its days marked.
 */
export function ActivityScreen() {
  const { palette: p } = useReadingPreferences();
  const { days, streak, today } = useActivity();
  const [month, setMonth] = useState(() => today.slice(0, 7));
  const thisMonth = today.slice(0, 7);
  const first = Object.keys(days)[0]?.slice(0, 7) ?? thisMonth;
  const done = Object.keys(days).filter((date) => date.startsWith(month)).length;
  const lit = streak.current > 0;
  if (p.gilding) return <GildedActivity month={month} first={first} thisMonth={thisMonth} done={done} onMonth={setMonth} />;
  return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar title={t('activity.title')} back={{ label: t('common.back'), onPress: () => router.back() }} palette={p} />
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[page.content, { gap: 22 }]}>
      <PageTitle subtitle={t('activity.subtitle')} palette={p} />
      <ArchPanel palette={p} rise={40} tone={lit ? p.ornament : undefined} contentStyle={s.hero}>
        <IconTile name="flame" palette={p} size={48} tone={lit ? p.ornament : p.mutedForeground} />
        <NativeText accessible={false} style={{ color: lit ? p.foreground : p.mutedForeground, fontSize: 44, lineHeight: 54, fontFamily: p.gilding ? 'MarkaziSemiBold' : 'UiNumericSemiBold' }}>{formatNumber(streak.current)}</NativeText>
        <Text accessibilityRole="header" style={{ color: p.foreground, fontSize: 19, lineHeight: 32, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{t('activity.run', { count: streak.current })}</Text>
        <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 23, textAlign: 'center' }}>{streakMessage(streak)}</Text>
      </ArchPanel>
      <Surface palette={p} style={s.stats}>
        <Stat label={t('activity.stats.best')} value={t('activity.days', { count: streak.best })} palette={p} />
        <Stat label={t('activity.stats.total')} value={t('activity.days', { count: streak.total })} palette={p} />
      </Surface>
      <Section title={formatDate(`${month}-01`, { month: 'long', year: 'numeric' })} detail={done ? t('activity.month.count', { days: t('activity.days', { count: done }) }) : t('activity.month.none')} palette={p}
        action={<View style={{ flexDirection: 'row', gap: 6 }}>
          {/* Reading runs right to left: the earlier month is to the right. */}
          <Arrow icon="chevron-right" label={t('activity.month.previous')} disabled={month <= first} onPress={() => setMonth(shiftMonth(month, -1))} palette={p} />
          <Arrow icon="chevron" label={t('activity.month.next')} disabled={month >= thisMonth} onPress={() => setMonth(shiftMonth(month, 1))} palette={p} />
        </View>}>
        <Surface palette={p} style={s.calendar}>
          <View style={s.week} aria-hidden>
            {WEEK.map((day) => <Text key={day} style={[s.cell, { color: p.mutedForeground, fontSize: 12, lineHeight: 18, textAlign: 'center' }]}>{t(`common.weekdays.letter.${day}`)}</Text>)}
          </View>
          {monthWeeks(month).map((week, i) => <View key={i} style={s.week}>
            {week.map((date, j) => {
              if (!date) return <View key={j} style={s.cell} />;
              const read = !!days[date], now = date === today, ahead = date > today;
              return <View key={date} accessible accessibilityLabel={t(read ? 'activity.month.done' : 'activity.month.notDone', { date: now ? t('activity.month.today') : weekdayDateLabel(date) })} style={s.cell}>
                <View style={[s.day, { backgroundColor: read ? p.ornament : 'transparent', borderColor: now ? p.primary : 'transparent', borderWidth: now ? 2 : 0 }]}>
                  <NativeText style={{ color: read ? p.background : ahead ? withAlpha(p.mutedForeground, 0.5) : p.foreground, fontSize: p.gilding ? 17 : 14, fontFamily: p.gilding ? read || now ? 'MarkaziSemiBold' : 'Markazi' : read || now ? 'UiNumericSemiBold' : 'UiNumeric' }}>{formatNumber(Number(date.slice(8)))}</NativeText>
                </View>
              </View>;
            })}
          </View>)}
        </Surface>
      </Section>
      <View style={{ gap: 4, alignItems: 'center', paddingHorizontal: 12 }}>
        <Text style={{ color: p.foreground, fontSize: 17, lineHeight: 32, fontFamily: 'ReaderNaskh', textAlign: 'center' }}>{t('activity.hadith')}</Text>
        <Text style={{ color: p.mutedForeground, fontSize: 12, lineHeight: 18 }}>{t('activity.hadithSource')}</Text>
      </View>
      <Text style={{ color: p.mutedForeground, fontSize: 12, lineHeight: 19, textAlign: 'center' }}>{t('activity.note')}</Text>
    </ScrollView>
  </SafeAreaView>;
}

/** The same in the gilding design: a medallion of seven parts for the last seven days, the run in its window; then a month on the leather, a gold star for each day with something in it. */
function GildedActivity({ month, first, thisMonth, done, onMonth }: { month: string; first: string; thisMonth: string; done: number; onMonth: (month: string) => void }) {
  const { palette: p } = useReadingPreferences(), { width } = useWindowDimensions();
  const { days, streak, today } = useActivity();
  return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar flush title={t('activity.title')} back={{ label: t('common.back'), onPress: () => router.back() }} palette={p} />
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1 }}>
      <View style={{ alignItems: 'center', paddingTop: 14, paddingBottom: 22, paddingHorizontal: 16 }}>
        <Medal width={Math.min(width - 24, 340)} shares={recentDays(days, today).map((day) => day.done ? 1 : 0)} palette={p}>
          <BoardCount value={formatNumber(streak.current)} caption={t('activity.inARow', { count: streak.current })} />
        </Medal>
        <Text accessibilityRole="header" style={{ color: p.foreground, fontSize: 18, lineHeight: 30, marginTop: 10, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{streakMessage(streak)}</Text>
        <Text style={{ color: p.mutedForeground, fontSize: 14.5, lineHeight: 22, textAlign: 'center' }}>{t('activity.subtitle')}</Text>
      </View>
      <LeatherPanel palette={p} fill style={{ paddingTop: 18, paddingBottom: 30, gap: 18 }}>
        <Facts facts={[{ id: 'best', value: t('activity.days', { count: streak.best }), label: t('activity.stats.best') }, { id: 'total', value: t('activity.days', { count: streak.total }), label: t('activity.stats.total') }]} />
        <MonthStars month={month} first={first} thisMonth={thisMonth} done={done} days={days} today={today} onMonth={onMonth} />
        <Hadith />
      </LeatherPanel>
    </ScrollView>
  </SafeAreaView>;
}

/** A month on the leather between the ways to the others. */
function MonthStars({ month, first, thisMonth, done, days, today, onMonth }: { month: string; first: string; thisMonth: string; done: number; days: Record<string, number>; today: string; onMonth: (month: string) => void }) {
  const { palette: p } = useReadingPreferences(), { size, onLayout } = useSize();
  const cell = size ? Math.min(58, Math.floor(size.width / 7)) : 0, star = Math.min(46, cell - 2);
  const arrow = (icon: 'chevron' | 'chevron-right', label: string, disabled: boolean, to: 1 | -1) => <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} onPress={() => onMonth(shiftMonth(month, to))} hitSlop={6}
    style={({ pressed }) => ({ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.3 : pressed ? 0.6 : 1 })}><ReaderIcon name={icon} color={p.ornament} size={20} /></Pressable>;
  return <View onLayout={onLayout} style={{ alignItems: 'center', gap: 4 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch' }}>
      {/* Reading runs right to left: the earlier month is to the right. */}
      {arrow('chevron-right', t('activity.month.previous'), month <= first, -1)}
      <View style={{ flex: 1, alignItems: 'center' }}>
        <Text accessibilityRole="header" style={{ color: p.ornament, fontSize: 21, lineHeight: 34, fontFamily: 'ReaderNaskhBold' }}>{formatDate(`${month}-01`, { month: 'long', year: 'numeric' })}</Text>
        <Text style={{ color: p.mutedForeground, fontSize: 14.5, lineHeight: 21 }}>{done ? t('activity.month.count', { days: t('activity.days', { count: done }) }) : t('activity.month.none')}</Text>
      </View>
      {arrow('chevron', t('activity.month.next'), month >= thisMonth, 1)}
    </View>
    {cell > 0 && <>
      <View style={{ flexDirection: 'row', marginTop: 6 }} aria-hidden>{WEEK.map((day) => <Text key={day} style={{ width: cell, color: p.mutedForeground, fontSize: 13.5, lineHeight: 19, textAlign: 'center' }}>{t(`common.weekdays.letter.${day}`)}</Text>)}</View>
      {monthWeeks(month).map((week, i) => <View key={i} style={{ flexDirection: 'row' }}>{week.map((date, j) => {
        if (!date) return <View key={j} style={{ width: cell, height: cell - 4 }} />;
        const read = !!days[date], now = date === today, day = Number(date.slice(8));
        return <View key={date} accessible accessibilityLabel={t(read ? 'activity.month.done' : 'activity.month.notDone', { date: now ? t('activity.month.today') : weekdayDateLabel(date) })} style={{ width: cell, height: cell - 4, alignItems: 'center', justifyContent: 'center' }}>
          {read || now ? <SeatStar seat={read ? 'heard' : 'present'} size={star} number={day} />
            : <Text maxFontSizeMultiplier={1} style={{ color: p.mutedForeground, opacity: date > today ? 0.5 : 1, fontSize: 16, lineHeight: 24, textAlign: 'center' }}>{formatNumber(day)}</Text>}
        </View>;
      })}</View>)}
    </>}
  </View>;
}
function Hadith() {
  const { palette: p } = useReadingPreferences();
  return <View style={{ alignItems: 'center', gap: 2, paddingHorizontal: 12 }}>
    <Text style={{ color: p.foreground, fontSize: 18, lineHeight: 34, fontFamily: 'ReaderNaskh', textAlign: 'center' }}>{t('activity.hadith')}</Text>
    <Text style={{ color: p.mutedForeground, fontSize: 13.5, lineHeight: 20 }}>{t('activity.hadithSource')}</Text>
    <Text style={{ color: p.mutedForeground, fontSize: 13.5, lineHeight: 21, marginTop: 10, textAlign: 'center' }}>{t('activity.note')}</Text>
  </View>;
}

function Stat({ label, value, palette: p }: { label: string; value: string; palette: ReaderPalette }) {
  return <View accessible style={{ flex: 1, alignItems: 'center', gap: 2 }}>
    <Text style={{ color: p.mutedForeground, fontSize: 12, lineHeight: 18 }}>{label}</Text>
    <Text style={{ color: p.foreground, fontSize: 17, lineHeight: 28, fontFamily: 'ReaderNaskhBold' }}>{value}</Text>
  </View>;
}

function Arrow({ icon, label, disabled, onPress, palette: p }: { icon: 'chevron' | 'chevron-right'; label: string; disabled: boolean; onPress: () => void; palette: ReaderPalette }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} hitSlop={6}
    style={({ pressed }) => [s.arrow, { borderColor: p.input, backgroundColor: pressed ? p.accent : p.background, opacity: disabled ? 0.35 : 1 }]}>
    <ReaderIcon name={icon} color={p.foreground} size={16} />
  </Pressable>;
}

const s = StyleSheet.create({
  hero: { alignItems: 'center', gap: 4, paddingTop: 46, paddingHorizontal: 18, paddingBottom: 20 },
  stats: { flexDirection: 'row', alignItems: 'center' },
  calendar: { gap: 4 },
  week: { flexDirection: 'row' },
  cell: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 40 },
  day: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  arrow: { width: 36, height: 36, borderRadius: readerShape.control, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
