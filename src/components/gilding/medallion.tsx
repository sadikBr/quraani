import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { gild, type Material } from '@/features/quran-reader/gilding';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { GroundProvider } from './context';
import { medallionParts, type MedallionSheet } from './medallion-parts';
import { Leaf, Picture, Relief } from './pieces';
import { pictures } from './pictures';

const ltr = { direction: 'ltr' } as const;
const hidden = { pointerEvents: 'none', 'aria-hidden': true, accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' } as const;

/** How strongly a part is gilded: whole gold when it is done, a wash of it as far as it has come. */
const strength = (share: number) => share >= 0.999 ? 1 : share > 0 ? 0.42 + 0.4 * share : 0;

/** The gold of a medallion's parts, laid one after another from the top toward the right. Each is cut from one sheet along the pattern's own pieces. */
function Gold({ sheet, source, scale: k, shares }: { sheet: MedallionSheet; source: number; scale: number; shares: readonly number[] }) {
  return <>{sheet.parts.map(([x, y, w, h, sx, sy], i) => (shares[i] ?? 0) > 0 && <Leaf key={i} order={Math.min(i, 14)} style={{ position: 'absolute', left: x * k, top: y * k, width: w * k, height: h * k, overflow: 'hidden' }}>
    <View style={{ position: 'absolute', left: -sx * k, top: -sy * k, width: sheet.sheet[0] * k, height: sheet.sheet[1] * k, opacity: strength(shares[i]) }}><Picture source={source} /></View>
  </Leaf>)}</>;
}

/** The large medallions' numbers of parts: the adhkar's, the days of a week, and the thirty ajza'. */
const LARGE = pictures.medallion.large;
type Large = keyof typeof LARGE;
const SIZE = 350;
/** The width of its window, as a share of the medallion's. */
export const WINDOW = 0.5;

/**
 * A round medallion of tooled leather lying on the page, its pattern in as many parts as `shares`
 * has: each is gilded as its share (0 to 1) is done. `children` lie in its window, coloured for
 * leather. A number of parts no medallion was made for is shown on the one of thirty, in proportion.
 */
export function Medal({ width, shares, palette: p, children }: { width: number; shares: readonly number[]; palette: ReaderPalette; children: ReactNode }) {
  const { leather } = gild(p), k = width / SIZE;
  const exact = shares.length in LARGE, n = (exact ? shares.length : 30) as Large, done = shares.reduce((sum, share) => sum + share, 0) / Math.max(1, shares.length) * 30;
  const parts = exact ? shares : Array.from({ length: 30 }, (_, i) => Math.max(0, Math.min(1, done - i)));
  const art = LARGE[n];
  return <View style={{ width, height: width, alignItems: 'center', justifyContent: 'center' }}>
    <View {...hidden} style={[StyleSheet.absoluteFill, ltr]}>
      <Picture source={art.skin} tint={leather.base} />
      <Relief pair={art} material={leather} />
      <Picture source={pictures.medallion.rim} />
      <Gold sheet={medallionParts.large[n]} source={art.gold} scale={k} shares={parts} />
    </View>
    <GroundProvider value="leather"><View style={{ width: width * WINDOW, alignItems: 'center' }}>{children}</View></GroundProvider>
  </View>;
}

const SMALL = 110;
/** A small medallion struck into the leather it is on (`material`): ten parts for how far along something is, or seven for the last seven times. */
export function Mark({ size, shares, palette: p, material = gild(p).leather, children }: { size: number; shares: readonly number[]; palette: ReaderPalette; material?: Material; children?: ReactNode }) {
  const n = shares.length === 7 ? 7 : 10, art = pictures.medallion.small[n];
  return <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View {...hidden} style={[StyleSheet.absoluteFill, ltr]}>
      <Relief pair={art} material={material} />
      <Picture source={pictures.medallion.smallRim} />
      <Gold sheet={medallionParts.small[n]} source={art.gold} scale={size / SMALL} shares={shares} />
    </View>
    {children}
  </View>;
}
/** `value` (0 to 1) over the ten parts of a `Mark`: what has begun shows in its first part at once. */
export const tenths = (value: number) => Array.from({ length: 10 }, (_, i) => Math.max(!i && value > 0 ? 0.05 : 0, Math.min(1, value * 10 - i)));
