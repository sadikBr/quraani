import { memo } from 'react';
import Svg, { Circle, Path } from 'react-native-svg';
import { isDarkColor, mixColor, withAlpha } from '@/features/quran-reader/design';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { star } from '@/components/craft/art';
import type { PageStrength, Strength } from './strength';

/** A petal's colour: mastered, green; waiting for its revision, pale gold; a hesitation, amber; a mistake, rose. */
export function petalColor(strength: Strength, p: ReaderPalette) {
  switch (strength) {
    case 'strong': return mixColor(p.success, p.ornament, 0.18);
    case 'due': return mixColor(p.card, p.ornament, isDarkColor(p.background) ? 0.5 : 0.42);
    case 'shaky': return mixColor(p.warning, p.ornament, 0.25);
    case 'weak': return mixColor(mixColor(p.destructive, p.ornament, 0.2), p.card, 0.14);
    default: return withAlpha(p.ornament, 0.13);
  }
}
/** Where a petal lies: its angle, from the top, going round to the left as Arabic is read. */
export const petalAngle = (i: number, count: number) => -Math.PI / 2 - (2 * Math.PI * i) / count;

/** A petal of `length` from `inner`, at `angle`, as wide as its share of the ring allows. */
export function petal(c: number, inner: number, outer: number, angle: number, count: number) {
  const width = Math.min(((Math.PI * (inner + outer * 1.4)) / 2.4 / count) * 1.32, outer * 0.3);
  const at = (r: number, side: number) => `${(c + r * Math.cos(angle) - side * Math.sin(angle)).toFixed(2)} ${(c + r * Math.sin(angle) + side * Math.cos(angle)).toFixed(2)}`;
  const waist = inner + (outer - inner) * 0.3;
  return `M ${at(inner, 0)} C ${at(waist, width * 0.7)} ${at(outer, width)} ${at(outer, 0)} C ${at(outer, -width)} ${at(waist, -width * 0.7)} ${at(inner, 0)} Z`;
}

/**
 * A juz' as a flower: a petal for each page, open once the page is memorized (a bud's before), in
 * the colour of how well it is known; the heart gold once the juz' is whole. `only`: the petals of
 * one kind stand out.
 */
export const FlowerDrawing = memo(function FlowerDrawing({ pages, size, complete, palette: p, only = null, chosen }: {
  pages: readonly PageStrength[]; size: number; complete: boolean; palette: ReaderPalette; only?: Strength | null; chosen?: number;
}) {
  const c = size / 2, heart = size * 0.17, inner = heart * 0.8, n = pages.length;
  return <Svg width={size} height={size} aria-hidden>
    {complete && <Path d={star(c, c, n, c * 0.99, c * 0.8, Math.PI / n)} fill={withAlpha(p.ornament, 0.16)} />}
    {pages.map((x, i) => {
      const open = x.strength !== 'none', on = x.page === chosen;
      return <Path key={x.page} d={petal(c, inner, c * (on ? 0.98 : open ? 0.9 : 0.62), petalAngle(i, n), n)} fill={petalColor(x.strength, p)}
        opacity={only && x.strength !== only ? 0.18 : 1} stroke={on ? p.foreground : p.background} strokeWidth={on ? 1.8 : 0.8} />;
    })}
    <Circle cx={c} cy={c} r={heart} fill={complete ? p.ornament : p.card} stroke={withAlpha(p.ornament, 0.75)} strokeWidth={1.2} />
  </Svg>;
});
