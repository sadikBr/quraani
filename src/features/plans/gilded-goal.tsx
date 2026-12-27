import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { LeatherPanel, OnLeather } from '@/components/gilding/boards';
import { Mark, tenths } from '@/components/gilding/medallion';
import { Picture } from '@/components/gilding/pieces';
import { pictures } from '@/components/gilding/pictures';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-chrome';
import { gild } from '@/features/quran-reader/gilding';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { t } from '@/i18n';
import type { GoalProgressProps, TrailState } from './goal-card';

/** How much gold a time of a recurring reading has: today's, while it waits, is only washed with it. */
const DAY: Record<TrailState, number> = { done: 1, partial: 0.5, today: 0.02, missed: 0, off: 0 };
/** A recurring reading's last times over the seven parts of its medallion, the oldest first. */
export const trailShares = (trail: readonly TrailState[]) => Array.from({ length: 7 }, (_, i) => i < trail.length ? DAY[trail[i]] : 0);

/**
 * A goal on the leather of its page: a medallion struck into it, gilded as far as the goal has
 * come, with that written in its middle (a recurring reading has a part for each of its last seven
 * times); beside it the goal's name, what it asks for, and how it stands.
 */
export function GildedGoal(props: {
  name: string; /** What it asks for today, or when it comes next. */ detail: string; /** How it stands, in gold, where `detail` does not say it. */ status?: string; done: boolean; progress?: GoalProgressProps;
  muted: boolean; label: string; hint?: string; onPress: () => void;
}) {
  return <OnLeather><Goal {...props} /></OnLeather>;
}
function Goal({ name, detail, status, done, progress, muted, label, hint, onPress }: Parameters<typeof GildedGoal>[0]) {
  const { palette: p } = useReadingPreferences(), { foil } = gild(p);
  const trail = progress?.trail, read = trail?.filter((x) => x === 'done').length ?? 0, narrow = useWindowDimensions().width < 350;
  const shares = trail ? trailShares(trail) : tenths(progress?.share ?? 0);
  const value = trail ? trail.length > 1 ? t('plans.card.doneOf', { done: read, total: trail.length }) : undefined : progress?.value;
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityHint={hint} onPress={onPress} style={({ pressed }) => [s.goal, { gap: narrow ? 12 : 16, opacity: pressed ? 0.7 : muted ? 0.6 : 1 }]}>
    <Mark size={narrow ? 98 : 122} shares={shares} palette={p}>
      {value ? <Text maxFontSizeMultiplier={1.1} numberOfLines={1} style={{ color: foil, fontSize: trail ? 13.5 : narrow ? 17 : 20, lineHeight: 28, fontWeight: '700', textAlign: 'center' }}>{value}</Text>
        : <View style={{ width: 26, height: 26 }}><Picture source={pictures.flower} /></View>}
    </Mark>
    <View style={{ flex: 1, minWidth: 0 }}>
      <Text numberOfLines={2} style={{ color: p.foreground, fontSize: 22, lineHeight: 36, fontFamily: 'ReaderNaskhBold' }}>{name}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        {done && <ReaderIcon name="check" color={foil} size={17} />}
        <Text numberOfLines={2} style={{ flexShrink: 1, color: p.mutedForeground, fontSize: 15, lineHeight: 22 }}>{detail}</Text>
      </View>
      {!!status && <Text numberOfLines={1} style={{ color: foil, fontSize: 14.5, lineHeight: 22, marginTop: 2, fontWeight: '600' }}>{status}</Text>}
    </View>
    <ReaderIcon name="chevron" color={foil} size={18} />
  </Pressable>;
}

/** The goals in the gilding design, on the leather that goes on from the page's head: the choice of what is listed (`tabs`), then the goals themselves. */
export function GoalsPanel({ tabs, children, palette }: { tabs: ReactNode; children?: ReactNode; palette: ReaderPalette }) {
  return <LeatherPanel palette={palette} flush fill={!!children} style={{ paddingTop: 14, paddingBottom: children ? 24 : 16, paddingHorizontal: 16 }}>
    {tabs}
    {children && <View style={{ marginTop: 14 }}>{children}</View>}
  </LeatherPanel>;
}

const s = StyleSheet.create({
  goal: { flexDirection: 'row', alignItems: 'center', minHeight: 124, paddingVertical: 8 },
});
