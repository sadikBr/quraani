import { Surface } from '@/components/craft/surface';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-icon';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { Button } from '@/components/ui';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { currentGoal } from '@/features/plans/goal-limit';
import { usePlans } from '@/features/plans/provider';
import { useNow, usePrayers } from '@/features/prayers/provider';
import { clock, countdown, dayOf, dayTimes } from '@/features/prayers/times';
import { formatList, t } from '@/i18n';
import { Row, RowGroup } from '@/components/craft/page';
import { PREPARE_DAYS, ramadanMonth, ramadanTotals } from './log';
import { madeUpOf } from '@/features/fasting/log';
import { useFasting } from '@/features/fasting/provider';
import { TodayRow } from '@/features/quran-reader/components/home/gilded-home';
import { useRamadan } from './provider';
import { fastAt, ramadanDay } from './ramadan';
import { DayForm, yearText } from './ramadan-screen';

/**
 * In Ramadan, on the home screen: which day of the month it is, when the fast stops and when it
 * is broken at the user's place, the time left to the one that comes next, and a khatma for the
 * month (a juz' a day) while no khatma or daily wird is under way, and the day's log. In the weeks
 * before it, how long is left; after it, the days still to make up. Nothing the rest of the year.
 */
export function RamadanCard() {
  const { palette: p } = useReadingPreferences();
  const { state, ready } = usePrayers();
  const { plans, ready: plansReady } = usePlans();
  const now = useNow(30_000);
  const today = dayOf(now);
  const day = ready ? ramadanDay(today, state.hijriOffset) : null;
  if (ready && !day) return <RamadanRow home within={SOON_DAYS} />;
  if (!day) return null;
  const place = state.location;
  const fast = place ? fastAt((date) => dayTimes(place, date, state), today, now) : null;
  const goal = plansReady ? currentGoal(plans) : undefined;
  return <Surface palette={p}>
    <View style={s.head}>
      <ReaderIcon name="moon-star" color={p.ornament} size={26} />
      <Text accessibilityRole="header" style={{ flex: 1, color: p.foreground, fontSize: 19, lineHeight: 32, fontFamily: 'ReaderNaskhBold' }}>{formatList([t('ramadan.title'), t('ramadan.day', { day })])}</Text>
    </View>
    {fast ? <>
      <View style={s.times}>
        <Time label={t('ramadan.imsak')} time={clock(fast.imsak)} awaited={!fast.fasting} palette={p} />
        <Time label={t('ramadan.iftar')} time={clock(fast.iftar)} awaited={fast.fasting} palette={p} />
      </View>
      <View accessible style={s.left}>
        <Text style={{ color: p.mutedForeground, fontSize: 13 }}>{fast.fasting ? t('ramadan.untilIftar') : t('ramadan.untilImsak')}</Text>
        <Text style={{ color: p.primary, fontSize: 18, fontWeight: '700' }}>{countdown(now, fast.fasting ? fast.iftar : fast.imsak, false)}</Text>
      </View>
      <Text style={{ color: p.mutedForeground, fontSize: 12, lineHeight: 19, textAlign: 'center' }}>{t('ramadan.note')}</Text>
    </> : <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 21 }}>{t('ramadan.noPlace')}</Text>}
    <View style={[s.khatma, { gap: 10 }]}>
      <DayForm date={today} />
      <Button variant="ghost" icon="calendar" palette={p} block onPress={() => router.push('/ramadan')}>{t('ramadan.log.open')}</Button>
    </View>
    {plansReady && <View style={s.khatma}>
      {goal ? <Button variant="outline" icon="book" palette={p} block onPress={() => router.push({ pathname: '/plans/[id]', params: { id: goal.id } })}>{t('ramadan.khatma.open')}</Button> : <>
        <Text style={{ color: p.foreground, fontSize: 15, lineHeight: 24, fontWeight: '600' }}>{t('ramadan.khatma.title')}</Text>
        <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 21 }}>{t('ramadan.khatma.detail')}</Text>
        <Button icon="plus" palette={p} block onPress={() => router.push({ pathname: '/plans/new', params: { type: 'wird', preset: 'ramadan' } })}>{t('ramadan.khatma.action')}</Button>
      </>}
    </View>}
  </Surface>;
}

/** On the home screen, days before the month that it is told of; the prayers page tells of it from `PREPARE_DAYS`. */
const SOON_DAYS = 14;
/** Before Ramadan, from `within` days, the days left to it, which opens the month's page; after it, the days left to make up, which opens the calendar of fasts. */
export function RamadanRow({ within = PREPARE_DAYS, home = false }: { within?: number; /** A line of «اليوم». */ home?: boolean }) {
  const { palette: p } = useReadingPreferences();
  const { state, ready: prayersReady } = usePrayers();
  const today = dayOf(useNow(60_000)), offset = state.hijriOffset;
  const { log, ready } = useRamadan();
  const { state: fasting } = useFasting();
  if (!ready || !prayersReady) return null;
  const month = ramadanMonth(today, offset), before = ramadanMonth(today, offset, true);
  const { left, missed } = ramadanTotals(log, before, undefined, madeUpOf(fasting, before.year));
  const soon = month.until <= within;
  if (!soon && !left) return null;
  const title = soon ? t('ramadan.before.left', { count: month.until }) : t('ramadan.makeUp.title');
  const detail = left ? `${t('ramadan.makeUp.left', { count: left })} ${t('ramadan.makeUp.of', { year: yearText(before.year) })}` : t('ramadan.before.khatmaDetail');
  const open = () => router.push(soon ? '/ramadan' : '/fasting');
  if (home) return <TodayRow title={title} detail={detail} share={soon ? 1 - month.until / PREPARE_DAYS : (missed - left) / missed} done={false} label={formatList([title, detail])} onPress={open} palette={p} />;
  return <RowGroup palette={p}><Row icon="moon-star" title={title} detail={detail} role="link" palette={p} onPress={open} /></RowGroup>;
}

function Time({ label, time, awaited, palette: p }: { label: string; time: string; awaited: boolean; palette: ReaderPalette }) {
  return <View accessible style={{ flex: 1, alignItems: 'center', gap: 2 }}>
    <Text style={{ color: awaited ? p.foreground : p.mutedForeground, fontSize: 13, fontWeight: awaited ? '700' : '400' }}>{label}</Text>
    <Text style={{ color: awaited ? p.primary : p.foreground, fontSize: 24, lineHeight: 34, fontWeight: '700' }}>{time}</Text>
  </View>;
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  times: { flexDirection: 'row', alignItems: 'center', paddingTop: 10 },
  left: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', gap: 6 },
  khatma: { paddingTop: 10, gap: 6 },
});
