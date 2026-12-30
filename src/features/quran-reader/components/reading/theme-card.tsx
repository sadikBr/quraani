import { View } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { MetalContext } from '@/components/gilding/context';
import { Clasp } from '@/components/gilding/metal';
import { COVER, Picture, Relief, Rosette } from '@/components/gilding/pieces';
import { pictures } from '@/components/gilding/pictures';
import { withAlpha } from '../../design';
import { gild } from '../../gilding';
import { useQuranFont } from '../../hooks/use-quran-font';
import type { ReaderPalette } from '../../theme';
import { calligraphyStyle, surahNameGlyph } from '../../utils/reader-typography';

/** Al-Kahf, half way through the mushaf, as the cover is gilded. */
const SURAH = 18;
/** The width the card was drawn at; a narrower one is the same, smaller. */
const DRAWN = 172;
export const cardHeight = (w: number) => Math.round(w * 1.36);

/**
 * A theme as «اليوم» looks in it, small: the cover hanging from the head of the page, in its
 * leather and half gilded in its metal, the clasp in its enamel, and a goal on its paper.
 */
export function ThemeCard({ width: w, palette: p }: { width: number; palette: ReaderPalette }) {
  const { loaded } = useQuranFont(), k = w / DRAWN, c = w / COVER.width, { leather, foil, enamel, metal } = gild(p), r = COVER.window.radius * c;
  return <MetalContext.Provider value={metal}>
    <View pointerEvents="none" aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: w, height: cardHeight(w), overflow: 'hidden', backgroundColor: p.background }}>
      <View style={{ direction: 'ltr', width: w, height: COVER.height * c, marginTop: -10 * c }}>
        <Picture source={pictures.cover.skin} tint={leather.base} />
        <Relief pair={pictures.cover} material={leather} />
        <Picture source={pictures.cover.half} />
        <View style={{ position: 'absolute', left: COVER.window.x * c - r, top: COVER.window.y * c - r, width: r * 2, height: r * 2, alignItems: 'center', justifyContent: 'center', direction: 'rtl' }}>
          {loaded && <Text style={[calligraphyStyle(46 * c), { color: foil, textAlign: 'center' }]}>{surahNameGlyph(SURAH)}</Text>}
        </View>
      </View>
      <View style={{ alignSelf: 'center', width: w * 0.56, height: 27 * k, marginTop: -21 * c - 6 * k }}><Clasp enamel={enamel} /></View>
      <View style={{ paddingHorizontal: 12 * k, paddingTop: 9 * k }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 * k }}>
          <Rosette value={1} size={24 * k} palette={p} />
          <View style={{ gap: 4 * k }}>
            <View style={{ height: 5 * k, width: 64 * k, borderRadius: 3, backgroundColor: withAlpha(p.foreground, 0.6) }} />
            <View style={{ height: 3.5 * k, width: 42 * k, borderRadius: 2, backgroundColor: withAlpha(p.foreground, 0.3) }} />
          </View>
        </View>
      </View>
    </View>
  </MetalContext.Provider>;
}
