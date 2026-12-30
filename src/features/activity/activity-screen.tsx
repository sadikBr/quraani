import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text as NativeText, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { Medallion } from '@/components/craft/marks';
import { PageBar, page } from '@/components/craft/page';
import { OnLeather } from '@/components/gilding/boards';
import { useGroundPalette } from '@/components/gilding/context';
import { Cord, GOAL, GoalBoard, Leather } from '@/components/gilding/pieces';
import { GoalHero } from '@/features/plans/gilded-page';
import { addDays } from '@/features/plans/dates';
import { weekdayDateLabel } from '@/features/plans/presentation';
import { useCoverPlace } from '@/features/quran-reader/components/home/use-cover-place';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-chrome';
import { readerLayout, withAlpha } from '@/features/quran-reader/design';
import { gild } from '@/features/quran-reader/gilding';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { formatDate, formatList, formatNumber, t } from '@/i18n';
import { monthWeeks, shiftMonth } from './log';
import { useActivity } from './provider';
import { streakMessage } from './streak-link';

/** Monday first, as the calendars of Morocco; indexed like `Date.getUTCDay()`. */
const WEEK = [1, 2, 3, 4, 5, 6, 0] as const;
/** The run that gilds the whole board: a rosette of its ring for each day. */
const RING = 30;

/**
 * The user's days («مواظبتك»), laid out as «اليوم»: the run they are on hangs from the head of the
 * page with the way to today's reading as its clasp, until it is done; then the longest run and the
 * count of all the days, and any month on a strip of leather, its days read as gold stars on one thread.
 */
export function ActivityScreen() {
  const { palette: p } = useReadingPreferences();
  const { streak } = useActivity();
  const { place, known, open } = useCoverPlace();
  return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar flush title={t('activity.title')} back={{ label: t('common.back'), onPress: () => router.back() }} palette={p} />
    <ScrollView showsVerticalScrollIndicator={false}>
      <GoalHero board={<Run days={streak.current} />} action={streak.today ? undefined : { title: place || !known ? t('home.reading.continue') : t('home.reading.begin'), onPress: open }}>
        <Text style={{ color: p.mutedForeground, fontSize: 15, lineHeight: 24, textAlign: 'center', maxWidth: 340 }}>{streakMessage(streak)}</Text>
      </GoalHero>
      <View style={[page.content, { paddingTop: 20, gap: 24 }]}>
        {streak.total > 0 && <View style={s.stats}>
          <Stat label={t('activity.stats.best')} value={t('activity.days', { count: streak.best })} palette={p} />
          <View style={{ width: 1, backgroundColor: withAlpha(p.ornament, 0.35) }} />
          <Stat label={t('activity.stats.total')} value={t('activity.days', { count: streak.total })} palette={p} />
        </View>}
        <View style={s.strip}>
          <Leather palette={p} />
          <Cord value={1} palette={p} style={{ borderRadius: 0 }} />
          <OnLeather><Month /></OnLeather>
          <Cord value={1} palette={p} style={{ borderRadius: 0 }} />
        </View>
        <View style={{ gap: 2, alignItems: 'center', paddingHorizontal: 12 }}>
          <Text style={{ color: p.foreground, fontSize: 19, lineHeight: 34, fontFamily: 'ReaderNaskh', textAlign: 'center' }}>{t('activity.hadith')}</Text>
          <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 20 }}>{t('activity.hadithSource')}</Text>
        </View>
        <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 21, textAlign: 'center' }}>{t('activity.note')}</Text>
      </View>
    </ScrollView>
  </SafeAreaView>;
}

/** The run of days on its board: a rosette of the ring turns to gold for each of them, and the leather with them, until thirty. */
function Run({ days }: { days: number }) {
  const { palette: p } = useReadingPreferences();
  const width = Math.min(useWindowDimensions().width, 460), k = width / GOAL.width, { foil, hide } = gild(p);
  return <View accessible accessibilityRole="header" accessibilityLabel={t('activity.run', { count: days })}>
    <GoalBoard kind="memorization" width={width} value={days / RING} juzs={Array.from({ length: RING }, (_, i) => i < days ? 1 : 0)} palette={p}>
      <ReaderIcon name="flame" color={foil} size={Math.round((days ? 24 : 34) * k)} />
      {days > 0 ? <>
        <NativeText accessible={false} style={[s.figure, { color: foil, fontSize: 58 * k, lineHeight: 60 * k }]}>{formatNumber(days)}</NativeText>
        <Text numberOfLines={1} style={{ color: hide, fontSize: 16, lineHeight: 24 }}>{t('activity.unit', { count: days })}</Text>
      </> : <Text numberOfLines={2} style={{ maxWidth: 140 * k, marginTop: 6, color: hide, fontSize: 18, lineHeight: 30, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{t('activity.run', { count: 0 })}</Text>}
    </GoalBoard>
  </View>;
}

/** A month between its arrows, a week to a line: the days read are gold stars, one thread through those that follow each other; today, still to come, is an empty one. */
function Month() {
  const { palette } = useReadingPreferences(), p = useGroundPalette(palette);
  const { days, today } = useActivity();
  const [month, setMonth] = useState(() => today.slice(0, 7));
  const thisMonth = today.slice(0, 7), first = Object.keys(days)[0]?.slice(0, 7) ?? thisMonth;
  const done = Object.keys(days).filter((date) => date.startsWith(month)).length;
  const cell = (Math.min(useWindowDimensions().width, readerLayout.maxWidth) - 24) / 7, star = Math.min(46, cell - 5);
  const arrow = (icon: 'chevron' | 'chevron-right', label: string, by: 1 | -1, off: boolean) => <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: off }} disabled={off} hitSlop={6}
    onPress={() => setMonth(shiftMonth(month, by))} style={({ pressed }) => [s.arrow, { opacity: off ? 0.3 : pressed ? 0.6 : 1 }]}><ReaderIcon name={icon} color={p.ornament} size={20} /></Pressable>;
  return <View style={s.month}>
    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
      {/* Reading runs right to left: the earlier month is to the right. */}
      {arrow('chevron-right', t('activity.month.previous'), -1, month <= first)}
      <View style={{ flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center' }}>
        <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={{ color: p.foreground, fontSize: 20, lineHeight: 32, fontFamily: 'ReaderNaskhBold' }}>{formatDate(`${month}-01`, { month: 'long', year: 'numeric' })}</Text>
        <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 20 }}>{done ? t('activity.month.count', { days: t('activity.days', { count: done }) }) : t('activity.month.none')}</Text>
      </View>
      {arrow('chevron', t('activity.month.next'), 1, month >= thisMonth)}
    </View>
    <View style={s.week} aria-hidden>
      {WEEK.map((day) => <Text key={day} style={{ flex: 1, color: p.mutedForeground, fontSize: 14, lineHeight: 22, textAlign: 'center' }}>{t(`common.weekdays.letter.${day}`)}</Text>)}
    </View>
    {monthWeeks(month).map((week, i) => <View key={i} style={s.week}>
      {week.map((date, j) => {
        if (!date) return <View key={j} style={{ flex: 1 }} />;
        const read = !!days[date], now = date === today, number = Number(date.slice(8));
        const thread = (side: 'start' | 'end') => <View aria-hidden style={[s.thread, { [side]: 0, width: (cell - star) / 2 + 2, backgroundColor: p.ornament }]} />;
        return <View key={date} accessible accessibilityLabel={t(read ? 'activity.month.done' : 'activity.month.notDone', { date: now ? t('activity.month.today') : weekdayDateLabel(date) })} style={{ flex: 1, height: star + 6, alignItems: 'center', justifyContent: 'center' }}>
          {read && !!days[addDays(date, -1)] && thread('start')}
          {read && !!days[addDays(date, 1)] && thread('end')}
          {read || now ? <Medallion value={number} size={star} palette={p} current={read} />
            : <NativeText style={{ color: date > today ? withAlpha(p.mutedForeground, 0.5) : p.foreground, fontSize: 18, fontFamily: 'Markazi' }}>{formatNumber(number)}</NativeText>}
        </View>;
      })}
    </View>)}
  </View>;
}

function Stat({ label, value, palette: p }: { label: string; value: string; palette: ReaderPalette }) {
  return <View accessible accessibilityLabel={formatList([label, value])} style={{ flex: 1, alignItems: 'center' }}>
    <Text style={{ color: p.ornament, fontSize: 24, lineHeight: 38, fontFamily: 'ReaderNaskhBold' }}>{value}</Text>
    <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 21 }}>{label}</Text>
  </View>;
}

const s = StyleSheet.create({
  figure: { fontFamily: 'MarkaziSemiBold', textShadowColor: '#00000088', textShadowOffset: { width: 0, height: 1.5 }, textShadowRadius: 2 },
  stats: { flexDirection: 'row' },
  strip: { marginHorizontal: -16 },
  month: { width: '100%', maxWidth: readerLayout.maxWidth, alignSelf: 'center', paddingHorizontal: 12, paddingTop: 10, paddingBottom: 14 },
  arrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  week: { flexDirection: 'row' },
  // From the edge of the day to its star.
  thread: { position: 'absolute', top: '50%', marginTop: -1, height: 2 },
});
