import { isDarkColor, mixColor, withAlpha } from '@/features/quran-reader/design';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import type { Strength } from './strength';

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
