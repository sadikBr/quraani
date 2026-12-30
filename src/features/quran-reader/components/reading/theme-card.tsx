import { View } from 'react-native';
import { cardPictures } from '@/components/gilding/card-pictures';
import { Picture } from '@/components/gilding/pieces';
import { themePictures } from '@/components/gilding/theme-pictures';
import { withAlpha } from '../../design';
import { gild, gildedPalette, type Metal } from '../../gilding';
import type { ReaderPalette, ReaderThemeId } from '../../theme';

export const cardHeight = (w: number) => Math.round(w * 1.36);
const hidden = { pointerEvents: 'none', 'aria-hidden': true, accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' } as const;

/**
 * A theme as «اليوم» looks in it, small: the cover hanging from the head of the page, in its
 * leather and half gilded in its metal, the clasp in its enamel, and a goal on its paper. One
 * picture, corners and all: drawn from its pieces, nine of them made the page heavy to scroll.
 */
export function ThemeCard({ width: w, id, metal }: { width: number; id: ReaderThemeId; metal: Metal }) {
  return <View {...hidden} style={{ width: w, height: cardHeight(w) }}><Picture source={themePictures[id][metal]} /></View>;
}

/** The width the card was drawn at. */
const DRAWN = 172;
/** The same card of a theme the user made, whose colours are not known beforehand: its layers, tinted. */
export function MadeCard({ width: w, palette, metal }: { width: number; palette: ReaderPalette; metal?: Metal }) {
  const k = w / DRAWN, p = gildedPalette(palette, metal), { leather, enamel, foil, metal: laid } = gild(p);
  const line = (top: number, width: number, height: number, alpha: number) => <View style={{ position: 'absolute', right: 44 * k, top: top * k, width: width * k, height: height * k, borderRadius: 3, backgroundColor: withAlpha(p.foreground, alpha) }} />;
  return <View {...hidden} style={{ width: w, height: cardHeight(w), borderRadius: 12.8 * k, backgroundColor: p.background, direction: 'ltr' }}>
    <Picture source={cardPictures.skin} tint={leather.base} /><Picture source={cardPictures.shade} tint={leather.dark} /><Picture source={cardPictures.light} tint={leather.light} />
    <Picture source={cardPictures.name} tint={foil} /><Picture source={cardPictures.clasp} tint={enamel.base} /><Picture source={cardPictures.metal[laid]} />
    {line(207.5, 64, 5, 0.6)}{line(216.5, 42, 3.5, 0.3)}
  </View>;
}
