import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text as NativeText, View, useWindowDimensions } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { Clasp } from '@/components/gilding/metal';
import { Rosette, Volume, VOLUME } from '@/components/gilding/pieces';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-chrome';
import { SurahName } from '@/features/quran-reader/components/ui/surah-name';
import { gild } from '@/features/quran-reader/gilding';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { surahNameWidth } from '@/features/quran-reader/utils/reader-typography';
import { t } from '@/i18n';
import type { GoalKind, GoalProgressProps } from './goal-card';

/** The surahs a recurring reading returns to, for its volume's title frame. */
export interface VolumeSurahs { numbers: number[]; /** The first one's name. */ name?: string }

/** What a volume has in its middle: how far along the goal is, or the surah it returns to. */
function Title({ width, percent, surahs, palette: p }: { width: number; percent?: string; surahs?: VolumeSurahs; palette: ReaderPalette }) {
  const k = width / VOLUME.width, { foil } = gild(p);
  if (surahs?.numbers.length === 1 && surahs.name) {
    const [number] = surahs.numbers, room = VOLUME.title.width * k;
    return <SurahName number={number} name={surahs.name} size={Math.min(30, Math.floor(40 * room / Math.max(1, surahNameWidth(number, 40))))} color={foil} align="center" />;
  }
  if (surahs) return <Text numberOfLines={1} style={{ color: foil, fontSize: 14, lineHeight: 20, fontWeight: '600' }}>{t('reader.jump.surahCount', { count: surahs.numbers.length })}</Text>;
  return percent ? <NativeText accessible={false} style={{ color: foil, fontSize: 38 * k, lineHeight: 46 * k, fontFamily: 'MarkaziSemiBold' }}>{percent}</NativeText> : null;
}

/**
 * A goal in the gilding design: its volume, gilded as far along as it is, and beside it its name,
 * today's portion, and how it goes (a recurring reading's last days as rosettes); at the end, in
 * gold, the way into today's reading.
 */
export function GildedGoal({ name, kind, detail, done, progress, start, muted, label, hint, surahs, onPress, palette: p }: {
  name: string; kind: GoalKind; detail: string; done: boolean; progress?: GoalProgressProps; start?: { label: string; ready: boolean; onPress: () => void };
  muted: boolean; label: string; hint?: string; surahs?: VolumeSurahs; onPress: () => void; palette: ReaderPalette;
}) {
  const width = useWindowDimensions().width < 350 ? 124 : 146;
  const trail = progress?.trail, read = trail?.filter((x) => x === 'done').length ?? 0;
  const value = trail ? read / Math.max(1, trail.length) : progress?.share ?? (progress?.done ?? 0) / Math.max(1, progress?.count ?? 1);
  let way: ReactNode = null;
  if (trail && trail.length > 1) way = <View style={{ flexDirection: 'row', gap: 3, marginTop: 5 }}>{trail.map((state, i) => <Rosette key={i} value={state === 'done' ? 1 : state === 'partial' ? 0.5 : 0} size={21} palette={p} />)}</View>;
  else if (progress?.label) way = <Text numberOfLines={2} style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 21 }}>{progress.label}</Text>;
  return <View style={[s.row, { opacity: muted ? 0.55 : 1 }]}>
    <Pressable onPress={onPress} accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden aria-hidden tabIndex={-1} style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}>
      <Volume kind={kind} width={width} value={value} palette={p}><Title width={width} percent={progress?.value} surahs={surahs} palette={p} /></Volume>
    </Pressable>
    <View style={{ flex: 1, minWidth: 0, gap: 8, paddingVertical: 10 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityHint={hint} onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
        <Text numberOfLines={2} style={{ color: p.foreground, fontSize: 22, lineHeight: 35, fontFamily: 'ReaderNaskhBold' }}>{name}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {done && <ReaderIcon name="check" color={p.ornament} size={16} />}
          <Text numberOfLines={2} style={{ flexShrink: 1, color: done ? p.ornament : p.foreground, fontSize: 15.5, lineHeight: 23 }}>{detail}</Text>
        </View>
        {way}
      </Pressable>
      {start && <Pressable accessibilityRole="button" accessibilityLabel={start.label} disabled={!start.ready} onPress={start.onPress} hitSlop={6} style={({ pressed }) => [s.start, { opacity: pressed ? 0.85 : 1 }]}>
        <Clasp enamel={gild(p).enamel} />
        {start.ready ? <Text style={{ color: '#FFFFFF', fontSize: 16, lineHeight: 24, fontWeight: '600' }}>{t('home.now.begin')}</Text> : <ActivityIndicator size="small" color="#FFFFFF" />}
      </Pressable>}
    </View>
  </View>;
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingEnd: 16 },
  start: { alignSelf: 'flex-start', height: 38, minWidth: 104, paddingHorizontal: 26, alignItems: 'center', justifyContent: 'center' },
});
