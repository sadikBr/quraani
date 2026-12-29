import { Pressable, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { useGroundPalette } from '@/components/gilding/context';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-chrome';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { formatList, t } from '@/i18n';
import type { Streak } from './log';

/** What to say of the run: an invitation, thanks for today, or what today's reading would reach. */
export function streakMessage(streak: Streak): string {
  if (!streak.total) return t('activity.message.start');
  if (streak.today) return t('activity.message.done', { reach: t('activity.reach', { count: streak.current + 1 }) });
  if (streak.current) return t('activity.message.keep', { reach: t('activity.reach', { count: streak.current + 1 }) });
  return t('activity.message.again');
}

/** In the head of the home screen: the flame and the run of days, which open the page of all the days. */
export function StreakLink({ streak, size, palette }: { streak: Streak; size: number; palette: ReaderPalette }) {
  const p = useGroundPalette(palette);
  // A single day is no run yet: the page's name says more than «يوم واحد».
  const run = streak.current > 1 ? t('activity.run', { count: streak.current }) : t('activity.title');
  return <Pressable accessibilityRole="link" accessibilityLabel={formatList([t('activity.title'), ...(streak.current > 1 ? [run] : []), streakMessage(streak)])} accessibilityHint={t('activity.open')}
    onPress={() => router.push('/activity')} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }} style={({ pressed }) => [s.link, { opacity: pressed ? 0.6 : 1 }]}>
    <ReaderIcon name="flame" color={p.ornament} size={size + 2} />
    <Text numberOfLines={1} style={{ flexShrink: 1, color: p.ornament, fontSize: size, lineHeight: size + 6 }}>{run}</Text>
    <ReaderIcon name="chevron" color={p.ornament} size={size - 2} />
  </Pressable>;
}

const s = StyleSheet.create({ link: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', maxWidth: '100%', gap: 5 } });
