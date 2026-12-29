import { ActivityIndicator, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { Band, Leather, Rosette } from '@/components/gilding/pieces';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-chrome';
import { withAlpha } from '@/features/quran-reader/design';
import { gild } from '@/features/quran-reader/gilding';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { t } from '@/i18n';
import type { GoalKind, GoalProgressProps, TrailState } from './goal-card';

/** The bands' size on the list: 60 high as they were made. */
const SCALE = 1.2;

/**
 * A goal in the gilding design: a band of leather the width of the page with the pattern of its
 * kind, gilded as far along as it is (a recurring reading has a rosette for each of its last days),
 * then its name and today's portion under it, and at the end, in gold, the way into today's reading
 * over how far along it is.
 */
export function GildedGoal({ name, kind, detail, done, progress, start, muted, label, hint, onPress, palette: p }: {
  name: string; kind: GoalKind; detail: string; done: boolean; progress?: GoalProgressProps; start?: { label: string; ready: boolean; onPress: () => void };
  muted: boolean; label: string; hint?: string; onPress: () => void; palette: ReaderPalette;
}) {
  const trail = progress?.trail, read = trail?.filter((x) => x === 'done').length ?? 0;
  const value = trail ? trail.length > 1 ? t('plans.card.doneOf', { done: read, total: trail.length }) : undefined : progress?.value;
  return <View style={{ opacity: muted ? 0.6 : 1 }}>
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityHint={hint} onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}>
      {trail || kind === 'recurring' ? <DaysBand trail={trail ?? []} palette={p} />
        : <Band kind={kind} scale={SCALE} value={progress?.share ?? (progress?.done ?? 0) / Math.max(1, progress?.count ?? 1)} palette={p} />}
      <View style={s.words}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text numberOfLines={2} style={{ color: p.foreground, fontSize: 21, lineHeight: 34, fontFamily: 'ReaderNaskhBold' }}>{name}</Text>
          <Text numberOfLines={2} style={{ color: p.mutedForeground, fontSize: 14.5, lineHeight: 21 }}>{detail}</Text>
        </View>
        <View style={s.end}>
          {/* Room for the way in, which is laid over it. */}
          {start ? <View style={{ height: 30 }} /> : done ? <ReaderIcon name="check" color={p.ornament} size={22} /> : null}
          {!!value && <Text style={{ color: start || done ? p.mutedForeground : p.ornament, fontSize: start || done ? 14 : 18, lineHeight: start || done ? 21 : 30, fontWeight: start || done ? '400' : '600' }}>{value}</Text>}
        </View>
      </View>
    </Pressable>
    {start && <Pressable accessibilityRole="button" accessibilityLabel={start.label} disabled={!start.ready} onPress={start.onPress} hitSlop={{ top: 8, bottom: 22, left: 16, right: 16 }} style={({ pressed }) => [s.start, { opacity: pressed ? 0.6 : 1 }]}>
      {start.ready ? <Text style={{ color: p.ornament, fontSize: 18, lineHeight: 30, fontWeight: '600' }}>{t('home.now.begin')}</Text> : <ActivityIndicator size="small" color={p.ornament} />}
    </Pressable>}
  </View>;
}

/** A band with the last days as rosettes, from the reading start: gilded when read, half when begun, ringed while today waits. */
function DaysBand({ trail, palette: p }: { trail: TrailState[]; palette: ReaderPalette }) {
  const size = useWindowDimensions().width < 350 ? 34 : 40, { leather, foil } = gild(p), line = (at: 'top' | 'bottom') => <View style={{ position: 'absolute', left: 0, right: 0, [at]: 5, height: 1.2, backgroundColor: withAlpha(foil, 0.75) }} />;
  return <View style={s.days}>
    <Leather palette={p} />{line('top')}{line('bottom')}
    {(trail.length ? trail : ['today' as const]).map((state, i) => <View key={i} style={s.day}>
      <Rosette value={state === 'done' ? 1 : state === 'partial' ? 0.5 : 0} size={size} palette={p} base={leather.base} />
      {state === 'today' && <View style={{ position: 'absolute', width: size + 4, height: size + 4, borderRadius: size, borderWidth: 1.6, borderColor: foil }} />}
    </View>)}
  </View>;
}

const s = StyleSheet.create({
  words: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 8 },
  end: { minWidth: 48, alignItems: 'center' },
  start: { position: 'absolute', top: 60 * SCALE + 10, end: 16, minWidth: 48, height: 30, alignItems: 'center', justifyContent: 'center' },
  days: { height: 60 * SCALE, flexDirection: 'row', justifyContent: 'center', paddingHorizontal: 16 },
  day: { flex: 1, maxWidth: 58, alignItems: 'center', justifyContent: 'center' },
});
