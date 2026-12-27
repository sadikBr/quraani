import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { useSize, Stone } from '@/components/gilding/metal';
import { Band, Picture, Stamp } from '@/components/gilding/pieces';
import { pictures } from '@/components/gilding/pictures';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-chrome';
import { gild } from '@/features/quran-reader/gilding';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { t } from '@/i18n';
import type { GoalKind, GoalProgressProps, TrailState } from './goal-card';

/**
 * A goal in the gilding design: its name, today's portion, and how far along it is in gold; under
 * them, a band of leather the width of the page with the pattern of its kind, gilded that far. A
 * recurring reading has a star for each of its last days instead.
 */
export function GildedGoal({ name, kind, detail, done, progress, start, muted, label, hint, onPress, palette: p }: {
  name: string; kind: GoalKind; detail: string; done: boolean; progress?: GoalProgressProps; start?: { label: string; ready: boolean; onPress: () => void };
  muted: boolean; label: string; hint?: string; onPress: () => void; palette: ReaderPalette;
}) {
  const trail = progress?.trail, read = trail?.filter((x) => x === 'done').length ?? 0;
  const value = trail ? trail.length > 1 ? t('plans.card.doneOf', { done: read, total: trail.length }) : undefined : progress?.value;
  return <View style={{ marginBottom: 10, opacity: muted ? 0.6 : 1 }}>
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityHint={hint} onPress={onPress} style={({ pressed }) => ({ gap: 8, opacity: pressed ? 0.7 : 1 })}>
      <View style={s.head}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text numberOfLines={2} style={{ color: p.foreground, fontSize: 20, lineHeight: 33, fontFamily: 'ReaderNaskhBold' }}>{name}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            {done && <ReaderIcon name="check" color={p.ornament} size={15} />}
            <Text numberOfLines={2} style={{ flexShrink: 1, color: p.mutedForeground, fontSize: 14, lineHeight: 21 }}>{detail}</Text>
          </View>
        </View>
        {!!value && <Text style={{ color: p.ornament, fontSize: trail ? 19 : 23, lineHeight: 34, fontWeight: '600' }}>{value}</Text>}
        {/* Room for the start button laid over the end. */}
        {start && <View style={{ width: 46 }} />}
      </View>
      {trail ? <Stars trail={trail} palette={p} /> : progress && kind !== 'recurring' && <Band kind={kind} value={progress.share ?? (progress.done ?? 0) / Math.max(1, progress.count ?? 1)} palette={p} style={{ marginHorizontal: -16 }} />}
    </Pressable>
    {start && <Pressable accessibilityRole="button" accessibilityLabel={start.label} disabled={!start.ready} onPress={start.onPress} hitSlop={6} style={({ pressed }) => [s.start, { opacity: pressed ? 0.85 : 1 }]}>
      <Stone size={46} enamel={gild(p).enamel}>{start.ready ? <ReaderIcon name="play" color="#FFFFFF" size={18} /> : <ActivityIndicator size="small" color="#FFFFFF" />}</Stone>
    </Pressable>}
  </View>;
}

/** Days as strikes of the star tool, from the reading start: gilded when read, outlined in gold while today waits, blind when missed. */
function Stars({ trail, palette: p }: { trail: TrailState[]; palette: ReaderPalette }) {
  const { size, onLayout } = useSize();
  const gap = 4, star = size ? Math.min(52, (size.width - gap * (trail.length - 1)) / trail.length) : 0;
  return <View onLayout={onLayout} style={{ flexDirection: 'row', gap, height: star || 52 }}>
    {star > 0 && trail.map((state, i) => <Stamp key={i} name="star" size={star} on={state === 'done'} palette={p}>
      {(state === 'today' || state === 'partial') && <Picture source={pictures.khatam.gold} style={{ margin: star * 0.045 }} />}
      {state === 'partial' && <View style={{ width: star * 0.4, height: star * 0.4 }}><Picture source={pictures.flower} /></View>}
    </Stamp>)}
  </View>;
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 },
  start: { position: 'absolute', top: 5, end: 0 },
});
