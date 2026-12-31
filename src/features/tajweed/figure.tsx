import { Pressable, StyleSheet, Text as NativeText, View } from 'react-native';
import { Knob, Stone } from '@/components/gilding/metal';
import { Picture } from '@/components/gilding/pieces';
import { pictures } from '@/components/gilding/pictures';
import { gild } from '@/features/quran-reader/gilding';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { formatNumber, t } from '@/i18n';
import type { FigureId, PlaceId } from './lessons';

/**
 * Where the letters come from, in solid gold with teeth of mother-of-pearl: the head cut down its
 * middle (facing left), the same mouth close to at the front teeth, and the tongue from above,
 * its tip upward, within the upper teeth. Drawn by `gilding/source/mouth.py` in the
 * `design-library` branch; sizes and places in its own points.
 */
const FIGURES: Record<FigureId, { width: number; height: number; teeth: { x: number; y: number; w: number; h: number }; places: Partial<Record<PlaceId, readonly [number, number][]>> }> = {
  head: { width: 290, height: 290, teeth: { x: 50, y: 110.88, w: 25.59, h: 79.41 }, places: {
    jawf: [[146, 93]], halq: [[246, 158]], lisan: [[146, 162]], shafatan: [[30, 143]], khayshum: [[214, 48]],
    aqsaHalq: [[224, 258]], wasatHalq: [[247, 204]], adnaHalq: [[247, 146]],
    qaf: [[206, 119]], kaf: [[176, 99]], wasatLisan: [[126, 94]],
  } },
  front: { width: 346, height: 250, teeth: { x: 89.41, y: 87.06, w: 57.35, h: 162.94 }, places: {
    nun: [[171, 99]], ra: [[212, 60]], tah: [[134, 122]], sad: [[136, 186]], zah: [[104, 166]], fa: [[84, 180]], ba: [[36, 166]],
  } },
  tongue: { width: 300, height: 262, teeth: { x: 40.59, y: 16.76, w: 218.82, h: 162.06 }, places: {
    dad: [[78, 138], [222, 138]], lam: [[108, 74], [150, 54], [192, 74]],
  } },
};
const SOURCES = {
  head: { gold: pictures.mouth.head.gold, shade: pictures.mouth.head.shade, teeth: pictures.mouth.head.teeth },
  front: { gold: pictures.mouth.front.gold, shade: pictures.mouth.front.shade, teeth: pictures.mouth.front.teeth },
  tongue: { gold: pictures.mouth.tongue.gold, shade: pictures.mouth.tongue.shade, teeth: pictures.mouth.tongue.teeth },
};
export const figureHeight = (figure: FigureId, width: number) => width * FIGURES[figure].height / FIGURES[figure].width;

/** A figure on the leather, `width` wide, with a pin at each place, numbered as in the list under it; the chosen one is a stone. */
export function MouthFigure({ figure, places, chosen, onChoose, width, palette: p }: { figure: FigureId; places: readonly PlaceId[]; chosen: PlaceId; onChoose: (place: PlaceId) => void; width: number; palette: ReaderPalette }) {
  const { width: w, teeth, places: spots } = FIGURES[figure], k = width / w, { enamel, onEnamel } = gild(p), several = places.length > 1;
  return <View style={{ width, height: figureHeight(figure, width), direction: 'ltr', overflow: 'hidden' }}>
    <View pointerEvents="none" aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
      <Picture source={SOURCES[figure].shade} tint="#000000" />
      <Picture source={SOURCES[figure].gold} />
      <View style={{ position: 'absolute', left: teeth.x * k, top: teeth.y * k, width: teeth.w * k, height: teeth.h * k }}><Picture source={SOURCES[figure].teeth} /></View>
    </View>
    {places.flatMap((place, i) => (spots[place] ?? []).map(([x, y], j) => {
      const on = place === chosen, size = on ? 34 : 24, at = { position: 'absolute' as const, left: x * k - 22, top: y * k - 22, zIndex: on ? 1 : 0 };
      return <Pressable key={`${place}${j}`} accessibilityRole="button" accessibilityElementsHidden={j > 0} accessibilityState={{ selected: on }} accessibilityLabel={t('tajweed.lesson.figurePlace', { place: t(`tajweed.places.${place}.name`), letters: t(`tajweed.places.${place}.letters`) })}
        onPress={() => onChoose(place)} style={[at, s.spot]}>
        {on ? <Stone size={size} enamel={enamel}>{several && <NativeText style={[s.number, { color: onEnamel }]}>{formatNumber(i + 1)}</NativeText>}</Stone>
          : <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}><View style={StyleSheet.absoluteFill}><Knob size={size} /></View><NativeText style={[s.number, { color: '#2B1A08', fontSize: 13 }]}>{formatNumber(i + 1)}</NativeText></View>}
      </Pressable>;
    }))}
  </View>;
}

const s = StyleSheet.create({
  spot: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  number: { fontSize: 16, lineHeight: 22, fontFamily: 'UiNumericSemiBold', textAlign: 'center' },
});
