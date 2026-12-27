import { Surface } from '@/components/craft/surface';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { useSize } from '@/components/gilding/metal';
import { Picture, Stamp } from '@/components/gilding/pieces';
import { pictures } from '@/components/gilding/pictures';
import { gild } from '@/features/quran-reader/gilding';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-chrome';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { formatList, t } from '@/i18n';
import { recentDays, type Streak } from './log';
import { useActivity } from './provider';

/** What to say of the run: an invitation, thanks for today, or what today's reading would reach. */
export function streakMessage(streak: Streak): string {
  if (!streak.total) return t('activity.message.start');
  if (streak.today) return t('activity.message.done', { reach: t('activity.reach', { count: streak.current + 1 }) });
  if (streak.current) return t('activity.message.keep', { reach: t('activity.reach', { count: streak.current + 1 }) });
  return t('activity.message.again');
}

/** The last seven days as beads, oldest first (to the right): filled where something was recorded, today ringed. */
export function WeekBeads({ days, today, palette: p }: { days: Record<string, number>; today: string; palette: ReaderPalette }) {
  const week = recentDays(days, today);
  return <View accessible accessibilityLabel={t('activity.week', { days: t('activity.days', { count: week.filter((d) => d.done).length }) })} style={s.week}>
    {week.map(({ date, done }) => <View key={date} style={{ alignItems: 'center', gap: 4 }}>
      <View style={[s.bead, { backgroundColor: done ? p.ornament : 'transparent', borderColor: done ? p.ornament : date === today ? p.primary : p.input, borderWidth: date === today && !done ? 2 : 1 }]}>
        {done && <ReaderIcon name="check" color={p.background} size={12} />}
      </View>
      <Text aria-hidden style={{ color: date === today ? p.foreground : p.mutedForeground, fontSize: 11, lineHeight: 16, fontWeight: date === today ? '700' : '400' }}>
        {t(`common.weekdays.letter.${new Date(`${date}T12:00:00Z`).getUTCDay() as 0 | 1 | 2 | 3 | 4 | 5 | 6}`)}
      </Text>
    </View>)}
  </View>;
}

/**
 * The run of days on the home screen: the flame and its count, the last seven days, and a word
 * to keep going. It opens the page of all the days.
 */
export function StreakCard() {
  const { palette: p } = useReadingPreferences();
  const { days, streak, ready, today } = useActivity();
  if (!ready) return null;
  const lit = streak.current > 0;
  const title = lit ? t('activity.run', { count: streak.current }) : t('activity.title');
  const message = streakMessage(streak);
  return <Pressable accessibilityRole="button" accessibilityLabel={formatList([t('activity.title'), ...(lit ? [title] : []), message])} accessibilityHint={t('activity.open')}
    onPress={() => router.push('/activity')}
    style={({ pressed }) => ({ opacity: pressed ? 0.65 : 1 })}><Surface palette={p}>
    <View style={s.head}>
      <ReaderIcon name="flame" color={lit ? p.ornament : p.mutedForeground} size={26} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={{ color: p.foreground, fontSize: 18, lineHeight: 30, fontFamily: 'ReaderNaskhBold' }}>{title}</Text>
        <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 21 }}>{message}</Text>
      </View>
      <ReaderIcon name="chevron" color={p.mutedForeground} size={16} />
    </View>
    <WeekBeads days={days} today={today} palette={p} />
  </Surface></Pressable>;
}

/** The same on the leather of the gilding design: a star for each of the last seven days, gilded where something was recorded; today's waits in outline. */
export function StreakStars() {
  const { palette: p } = useReadingPreferences();
  const { days, streak, ready, today } = useActivity();
  const { size, onLayout } = useSize();
  if (!ready) return null;
  const lit = streak.current > 0, title = lit ? t('activity.run', { count: streak.current }) : t('activity.title'), message = streakMessage(streak);
  const gap = 5, star = size ? Math.min(46, Math.floor((size.width - gap * 6) / 7)) : 0;
  return <Pressable accessibilityRole="button" accessibilityLabel={formatList([t('activity.title'), ...(lit ? [title] : []), message])} accessibilityHint={t('activity.open')} onPress={() => router.push('/activity')}
    style={({ pressed }) => ({ marginTop: 16, gap: 12, opacity: pressed ? 0.65 : 1 })}>
    <View style={{ alignItems: 'center' }}>
      <Text style={{ color: p.foreground, fontSize: 20, lineHeight: 32, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{title}</Text>
      <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 21, textAlign: 'center' }}>{message}</Text>
    </View>
    <View aria-hidden onLayout={onLayout} style={{ flexDirection: 'row', justifyContent: 'center', gap, minHeight: 63 }}>
      {star > 0 && recentDays(days, today).map(({ date, done }) => <View key={date} style={{ alignItems: 'center', gap: 1 }}>
        <Stamp name="star" on={done} size={star} palette={p} base={gild(p).leather.base}>{date === today && !done && <Picture source={pictures.khatam.gold} style={{ margin: star * 0.045 }} />}</Stamp>
        <Text style={{ color: date === today ? p.foreground : p.mutedForeground, fontSize: 12.5, lineHeight: 17, fontWeight: date === today ? '700' : '400' }}>{t(`common.weekdays.letter.${new Date(`${date}T12:00:00Z`).getUTCDay() as 0 | 1 | 2 | 3 | 4 | 5 | 6}`)}</Text>
      </View>)}
    </View>
  </Pressable>;
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  week: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 6 },
  bead: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
});
