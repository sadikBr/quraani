import { View } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { ON_GOLD, useSize } from '@/components/gilding/metal';
import { InlaidBorder, Picture, Walnut } from '@/components/gilding/pieces';
import { pictures } from '@/components/gilding/pictures';
import { gild, METALS } from '@/features/quran-reader/gilding';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { formatList, formatNumber, t } from '@/i18n';

/** Runs shown whole; past them, the first ones and then the last. */
const ROWS = 5;
/** Ayahs shown of a run on each side; a longer run shows its last ones. */
const MOST = 5;

/**
 * The talqin as it will go, inlaid in walnut: a run to a row, growing from the top. To the right
 * of the middle are the ayahs the reciter gives, in gold; to the left the same ones, in
 * mother-of-pearl, for one's own turn. What does not fit is left as empty places in the wood.
 * Under way it is followed on it: what was heard and said is lit, the rest waits, dim.
 */
export function InlaidSteps({ count, window, pause, now, palette: p }: { count: number; window: number; pause: boolean; /** Under way: the run it is at, and whose turn it is. */ now?: { run: number; yours: boolean }; palette: ReaderPalette }) {
  const { size, onLayout } = useSize();
  const { wood, metal } = gild(p);
  const width = size?.width ?? 0;
  const first = now ? Math.max(1, Math.min(now.run - 2, count - ROWS + 1)) : 1;
  const runs = count <= ROWS || now ? Array.from({ length: ROWS }, (_, i) => first + i) : [1, 2, 3, null, count];
  const cell = Math.min(35, (width - 28) / (MOST * 2)), gap = 8, height = ROWS * cell;
  const sides = pause ? [1, -1] : [1];
  const middle = pause ? width / 2 : width / 2 - MOST * cell / 2 - gap / 2;
  // The column `i` (from the middle) of a side: to the right for the reciter, to the left for one's own turn.
  const x = (side: number, i: number) => side > 0 ? middle + gap / 2 + i * cell : middle - gap / 2 - (i + 1) * cell;
  const label = (side: number, text: string) => <Text key={text} style={{ position: 'absolute', left: Math.min(x(side, 0), x(side, MOST - 1)), top: 0, width: MOST * cell, color: wood, fontSize: 18, lineHeight: 30, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{text}</Text>;
  return <View style={{ marginHorizontal: -16, marginTop: -4 }}>
    <Walnut />
    <View style={{ paddingTop: 12, paddingBottom: 14, gap: 10 }}>
      {now ? <View accessibilityLiveRegion="polite" style={{ alignItems: 'center' }}>
        <Text accessibilityRole="header" style={{ color: METALS[metal].foil, fontSize: 34, lineHeight: 54, fontFamily: 'ReaderNaskhBold' }}>{now.yours ? t('talqin.repeat') : t('talqin.listen')}</Text>
        <Text style={{ color: wood, fontSize: 15, lineHeight: 22 }}>{t('talqin.step', { step: now.run, steps: count })}</Text>
      </View> : <Text style={{ color: wood, fontSize: 14, lineHeight: 22, paddingHorizontal: 18 }}>{t('talqin.gilded.subtitle')}</Text>}
      <View onLayout={onLayout} accessible accessibilityLabel={formatList([t('talqin.drawing.runs', { count }), t('talqin.drawing.reciter'), ...(pause ? [t('talqin.drawing.you')] : [])])} style={{ height: height + 34, direction: 'ltr' }}>
        {width > 0 && <>
          {label(1, t('talqin.drawing.reciter'))}{pause && label(-1, t('talqin.drawing.you'))}
          {runs.flatMap((run, row) => sides.flatMap((side) => {
            // Under way, what is still to come lies dim in the wood.
            const dim = !!now && run !== null && (run > now.run || (run === now.run && pause && now.yours !== side < 0));
            const top = 34 + row * cell, whole = run === null ? 0 : window ? Math.min(window, run) : run, shown = Math.min(MOST, run !== null && run <= count ? whole : 0);
            return Array.from({ length: MOST }, (_, i) => {
              // The reciter's run reads from its start at the right; one's own from the middle outwards.
              const at = side > 0 ? shown - 1 - i : i, filled = i < shown, ayah = run === null ? 0 : run - shown + at + 1;
              if (run === null && i > 0) return null;
              return <View key={`${row}.${side}.${i}`} style={{ position: 'absolute', left: x(side, i), top, width: cell, height: cell, alignItems: 'center', justifyContent: 'center', opacity: dim && filled ? 0.32 : 1 }}>
                {run === null ? <Text style={{ color: wood, fontSize: 20, lineHeight: 28, textAlign: 'center' }}>⋮</Text>
                  : filled ? <><Picture source={side > 0 ? pictures.goldStar : pictures.pearlStars[(row + i) % 3]} /><Text style={{ color: side > 0 ? ON_GOLD : '#122539', fontSize: ayah > 9 ? 13 : 15.5, lineHeight: 22, fontWeight: '700', textAlign: 'center' }}>{formatNumber(ayah)}</Text></>
                  : <Picture source={pictures.emptyStar} tint="#000000" />}
              </View>;
            });
          }))}
        </>}
      </View>
    </View>
    <InlaidBorder />
  </View>;
}
