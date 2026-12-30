import { type ReactNode } from 'react';
import Svg, { Path } from 'react-native-svg';
import { withAlpha } from '@/features/quran-reader/colors';
import { gild } from '@/features/quran-reader/gilding';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { BoardTile } from '@/components/gilding/boards';
import { Stamp } from '@/components/gilding/pieces';

/**
 * The app's craft: the forms of the Maghrib's mosques and manuscripts that its screens are drawn
 * with. Arches (doors into a feature, niches holding a choice), the patterns of zellige and
 * mashrabiya inside them, the eight-pointed star (khatam) that holds a number, the frame of a
 * surah's title, and a few marks. Each one stands for something on the screen it is on.
 */

/** The patterns an arch can be drawn with (see `Pattern`). */
export type Motif = 'ripple' | 'khatam' | 'rosette' | 'lattice' | 'crescent' | 'arches' | 'circle';
/** The marks a saved selection or a collection can be drawn with (see `Emblem`). */
export type EmblemName = 'star' | 'crescent' | 'arch' | 'lantern' | 'drop' | 'leaf' | 'sun' | 'knot' | 'circle';

/**
 * The colours of the arched cards: on a light page, a deep tile (the theme's primary darkened
 * with its ink) written in the page's paper; on a dark page, the card warmed by the gold. The
 * patterns are drawn in the gold.
 */
export function artColors(p: ReaderPalette) {
  const { leather, hide, hideMuted, foil } = gild(p);
  return { surface: leather.base, ink: hide, gold: foil, soft: hideMuted, line: withAlpha(foil, 0.45), edge: withAlpha(foil, 0.8) };
}

/**
 * A pointed arch over a panel, as the doors and niches of the Maghrib: straight sides rising to
 * `rise`, two curves meeting at a point at the top, and rounded corners at the foot.
 */
function archPath(w: number, h: number, rise: number, x = 0, y = 0, corner = 16) {
  const r = Math.min(corner, w / 4, (h - rise) / 2);
  return [
    `M ${x} ${y + h - r}`, `V ${y + rise}`,
    `C ${x} ${y + rise * 0.45} ${x + w * 0.26} ${y + rise * 0.07} ${x + w / 2} ${y}`,
    `C ${x + w * 0.74} ${y + rise * 0.07} ${x + w} ${y + rise * 0.45} ${x + w} ${y + rise}`,
    `V ${y + h - r}`, `Q ${x + w} ${y + h} ${x + w - r} ${y + h}`, `H ${x + r}`, `Q ${x} ${y + h} ${x} ${y + h - r}`, 'Z',
  ].join(' ');
}

/** The outline of what stands in an arch, as a board of the binding. */
export function nichePath(w: number, h: number, x = 0, y = 0, corner = 16) {
  const r = Math.min(corner, 5);
  return `M ${x + r} ${y} H ${x + w - r} Q ${x + w} ${y} ${x + w} ${y + r} V ${y + h - r} Q ${x + w} ${y + h} ${x + w - r} ${y + h} H ${x + r} Q ${x} ${y + h} ${x} ${y + h - r} V ${y + r} Q ${x} ${y} ${x + r} ${y} Z`;
}

/** An eight-pointed star (the khatam): a square and the same square turned by an eighth. */
export function khatam(cx: number, cy: number, a: number) {
  const d = a * Math.SQRT2;
  return `M ${cx - a} ${cy - a} H ${cx + a} V ${cy + a} H ${cx - a} Z M ${cx} ${cy - d} L ${cx + d} ${cy} L ${cx} ${cy + d} L ${cx - d} ${cy} Z`;
}
/** A star of `n` points between two radii. */
export function star(cx: number, cy: number, n: number, outer: number, inner: number, turn = 0) {
  const points = Array.from({ length: n * 2 }, (_, i) => {
    const r = i % 2 ? inner : outer, a = turn + (Math.PI * i) / n - Math.PI / 2;
    return `${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`;
  });
  return `M ${points.join(' L ')} Z`;
}

/**
 * An arched tile: the arch filled with `surface`, its pattern fading out towards the foot, and a
 * line of gold just inside its edge. `children` are laid over it by the caller.
 */
export function ArchTile({ w, h, palette: p, focus, medallion, cartouche }: {
  w: number; h: number; rise: number; motif: Motif; palette: ReaderPalette; faded?: number;
  /** Where the arch's figure is centred, for the patterns drawn round it. */
  focus?: number;
  /** A round medallion at `focus` for a figure (a number), of this radius. */
  medallion?: number;
  /** A surah title's frame at `focus`, of this size. */
  cartouche?: { width: number; height: number };
}) {
  return <BoardTile w={w} h={h} palette={p} focus={focus} medallion={medallion} cartouche={cartouche} />;
}

/** The marks a saved selection is drawn with, in a 24-unit square. */
const emblems: Record<EmblemName, string> = {
  star: khatam(12, 12, 6),
  crescent: 'M 15 3.5 A 9 9 0 1 0 15 20.5 A 7 7 0 1 1 15 3.5 Z',
  arch: `${archPath(14, 18, 9, 5, 3, 2)} M 9 21 V 13.5 C 9 11 10.5 10 12 9.5 C 13.5 10 15 11 15 13.5 V 21`,
  lantern: 'M 12 2 V 4.5 M 9 4.5 H 15 L 17 8 H 7 Z M 7 8 L 6 15 L 9 19.5 H 15 L 18 15 L 17 8 M 12 8 V 19.5 M 10 21.5 H 14',
  drop: 'M 12 3 C 9 8 6 11 6 15 A 6 6 0 0 0 18 15 C 18 11 15 8 12 3 Z M 9.5 15.5 A 2.5 2.5 0 0 0 12 18',
  leaf: 'M 5 19 C 5 10 10 5 19 5 C 19 14 14 19 5 19 Z M 5 19 L 14 10',
  sun: `${star(12, 12, 8, 9.5, 6.5)} M 15 12 A 3 3 0 1 1 9 12 A 3 3 0 1 1 15 12 Z`,
  // A halaqa: eight seats round a star.
  circle: `${khatam(12, 12, 3)} ${Array.from({ length: 8 }, (_, i) => {
    const a = (Math.PI * i) / 4 - Math.PI / 2, x = 12 + 8.6 * Math.cos(a), y = 12 + 8.6 * Math.sin(a);
    return `M ${(x - 1.7).toFixed(2)} ${y.toFixed(2)} a 1.7 1.7 0 1 0 3.4 0 a 1.7 1.7 0 1 0 -3.4 0`;
  }).join(' ')}`,
  knot: 'M 12 3.5 C 15 3.5 15.5 8.5 12 8.5 C 8.5 8.5 9 3.5 12 3.5 Z M 12 15.5 C 15 15.5 15.5 20.5 12 20.5 C 8.5 20.5 9 15.5 12 15.5 Z M 3.5 12 C 3.5 9 8.5 8.5 8.5 12 C 8.5 15.5 3.5 15 3.5 12 Z M 20.5 12 C 20.5 9 15.5 8.5 15.5 12 C 15.5 15.5 20.5 15 20.5 12 Z M 9.5 9.5 H 14.5 V 14.5 H 9.5 Z',
};

/** A saved selection's mark. */
export function Emblem({ name, size = 24, color }: { name: EmblemName; size?: number; color: string }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
    <Path d={emblems[name]} stroke={color} strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" fill="none" />
  </Svg>;
}

/**
 * A niche: an arch drawn in gold line on the page, its pattern showing faintly at the top. A
 * light counterpart to `ArchTile`, for what waits to be filled (an empty list) or a quiet figure.
 * `children` (an icon) sit in its middle.
 */
export function Niche({ w = 64, h = 78, palette: p, children }: { w?: number; h?: number; motif?: Motif; palette: ReaderPalette; children?: ReactNode }) {
  return <Stamp name="ring" on size={Math.round(Math.max(w, h) * 1.25)} palette={p}>{children}</Stamp>;
}
