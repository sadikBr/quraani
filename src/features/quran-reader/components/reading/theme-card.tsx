import { View } from 'react-native';
import { Picture } from '@/components/gilding/pieces';
import { themePictures } from '@/components/gilding/theme-pictures';
import type { Metal } from '../../gilding';
import type { ReaderThemeId } from '../../theme';

export const cardHeight = (w: number) => Math.round(w * 1.36);

/**
 * A theme as «اليوم» looks in it, small: the cover hanging from the head of the page, in its
 * leather and half gilded in its metal, the clasp in its enamel, and a goal on its paper. One
 * picture, corners and all: drawn from its pieces, nine of them made the page heavy to scroll.
 */
export function ThemeCard({ width: w, id, metal }: { width: number; id: ReaderThemeId; metal: Metal }) {
  return <View pointerEvents="none" aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: w, height: cardHeight(w) }}><Picture source={themePictures[id][metal]} /></View>;
}
