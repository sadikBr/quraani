import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { ArabicText as Text } from '@/components/arabic-text';
import { withAlpha } from '@/features/quran-reader/design';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { formatList, t } from '@/i18n';

/** Runs drawn: the first ones, then (past a gap) the last. */
const DRAWN = 6;
const ROW = 27;

/**
 * The talqin as it will go: a run to a line. The ayahs the reciter gives
 * are gold beads, the one added in the run bright; the hollow ones after them are one's own turn.
 */
export function StepsDrawing({ count, window, pause, palette: p }: { count: number; window: number; pause: boolean; palette: ReaderPalette }) {
  const [width, setWidth] = useState(0);
  const runs = Array.from({ length: count }, (_, i) => i + 1);
  const shown: (number | null)[] = count <= DRAWN ? runs : [...runs.slice(0, DRAWN - 2), null, count];
  const most = window ? Math.min(window, count) : count;
  // As large as the longest run, twice over, lets them be.
  const pitch = Math.min(24, (width - 20) / Math.max(1, most * (pause ? 2 : 1) + (pause ? 1 : 0))), r = Math.min(7.5, pitch * 0.36);
  const height = shown.length * ROW, edge = width - 10;
  return <View style={{ gap: 14 }}>
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} accessible accessibilityLabel={formatList([t('talqin.drawing.runs', { count }), t('talqin.drawing.reciter'), ...(pause ? [t('talqin.drawing.you')] : [])])} style={{ height }}>
      {width > 0 && <Svg width={width} height={height} aria-hidden>
        {shown.map((run, row) => {
          const y = row * ROW + ROW / 2;
          if (run === null) return [-5, 0, 5].map((d) => <Circle key={`gap${d}`} cx={edge} cy={y + d} r={1.6} fill={p.ornament} />);
          const length = window ? Math.min(window, run) : run, x = (i: number) => edge - i * pitch;
          return [
            ...Array.from({ length }, (_, i) => <Circle key={`g${run}.${i}`} cx={x(i)} cy={y} r={r} fill={i === length - 1 ? p.ornament : withAlpha(p.ornament, 0.5)} stroke={p.background} strokeWidth={1} />),
            ...(pause ? Array.from({ length }, (_, i) => <Circle key={`y${run}.${i}`} cx={x(length + i + 0.6)} cy={y} r={r - 0.8} fill={p.background} stroke={p.primary} strokeWidth={1.5} />) : []),
          ];
        })}
      </Svg>}
    </View>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 18, rowGap: 4 }} aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Key palette={p} color={p.ornament} full text={t('talqin.drawing.reciter')} />
      {pause && <Key palette={p} color={p.primary} text={t('talqin.drawing.you')} />}
      <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 20 }}>{t('talqin.drawing.runs', { count })}</Text>
    </View>
  </View>;
}

function Key({ color, full = false, text, palette: p }: { color: string; full?: boolean; text: string; palette: ReaderPalette }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
    <View style={{ width: 11, height: 11, borderRadius: 6, borderWidth: 1.5, borderColor: color, backgroundColor: full ? color : 'transparent' }} />
    <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 20 }}>{text}</Text>
  </View>;
}
