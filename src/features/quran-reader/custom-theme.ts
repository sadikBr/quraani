import { contrastRatio, fromHex, isDarkColor, isWarm, oklch, strongest } from './colors';
import { METALS, metals, type Metal } from './gilding';
import type { ThemeSeed } from './theme';

/**
 * A theme of the user's own: the colours of its page, its leather and its clasp, and its metal. The
 * rest (text, lines, surfaces) is worked out from them. Each colour is picked by its hue, how strong
 * it is and how deep, or by its code, and is shown as it was picked: it is what is written on it
 * that follows, in ink or in white, until it reads. Only a page of a middle depth cannot be picked:
 * neither ink nor white reads on it for long.
 */
export interface CustomTheme { id: CustomThemeId; name: string; page: string; leather: string; clasp: string; metal: Metal }
export type CustomThemeId = `my-${string}`;
export const MAX_CUSTOM_THEMES = 6;
export const MAX_THEME_NAME = 24;
export const themeParts = ['page', 'leather', 'clasp'] as const;
export type ThemePart = typeof themeParts[number];
/** Hue in degrees; strength and depth from 0 to 1. */
export interface Pick { hue: number; strength: number; depth: number }

const between = ([from, to]: readonly [number, number], share: number) => from + (to - from) * share;
const shareOf = ([from, to]: readonly [number, number], value: number) => Math.max(0, Math.min(1, (value - from) / (to - from)));

// ---- How light each colour is, from the least deep to the deepest.
type Bounds = readonly [number, number];
/** The light pages take the first half of the way, the dark ones the second. */
const PAGE: Record<'light' | 'dark', Bounds> = { light: [1, 0.83], dark: [0.35, 0] };
const DEPTH: Record<'leather' | 'clasp', Bounds> = { leather: [0.97, 0.06], clasp: [0.95, 0.12] };
const INK = { light: '#2A2119', dark: '#F7F1E6' };

/** A colour made deeper (or paler, toward `end`) until what is written on it, or with it, reads. */
function deepened(L: number, C: number, hue: number, reads: (color: string) => boolean, end = 0.05) {
  const color = oklch(L, C, hue);
  if (reads(color)) return color;
  let low = end, high = L;
  for (let i = 0; i < 8; i++) { const mid = (low + high) / 2; if (reads(oklch(mid, C, hue))) low = mid; else high = mid; }
  return oklch(low, C, hue);
}

const lightness = (part: ThemePart, depth: number) => part !== 'page' ? between(DEPTH[part], depth) : depth < 0.5 ? between(PAGE.light, depth * 2) : between(PAGE.dark, depth * 2 - 1);
/** The colour picked for a part of a theme. */
export function colourOf(part: ThemePart, { hue, strength, depth }: Pick): string {
  const L = lightness(part, depth);
  return oklch(L, strongest(L, hue) * strength, hue);
}
/** Where a colour lies on the rails it is picked with. */
export function pickOf(part: ThemePart, color: string): Pick {
  const { L, C, hue } = fromHex(color), depth = part !== 'page' ? shareOf(DEPTH[part], L) : L > 0.6 ? Math.min(0.499, shareOf(PAGE.light, L) / 2) : 0.5 + shareOf(PAGE.dark, L) / 2;
  return { hue, strength: shareOf([0, strongest(L, hue) || 1], C), depth };
}
/** White, black and grey have hardly a hue: once one or a strength is picked for them, they move to a depth where it shows. */
const isGrey = (part: ThemePart, pick: Pick) => fromHex(colourOf(part, pick)).C < 0.02;
function shownDepth(part: ThemePart, depth: number) {
  const [from, to] = part !== 'page' ? [0.08, 0.84] : depth < 0.5 ? [0.22, 0.499] : [0.5, 0.68];
  return Math.max(from, Math.min(to, depth));
}
/** The same colour made as strong as `strength`. */
export function strengthened(part: ThemePart, pick: Pick, strength: number): Pick {
  const next = { ...pick, strength };
  return strength > 0 && isGrey(part, { ...next, strength: 1 }) ? { ...next, depth: shownDepth(part, pick.depth) } : next;
}
/** The same colour in another hue, as strong to the eye (`chroma`) where the hue can be: some go much further than others. */
export function turned(part: ThemePart, pick: Pick, chroma: number, hue: number): Pick {
  const grey = isGrey(part, pick) && chroma < 0.02, depth = grey ? shownDepth(part, pick.depth) : pick.depth;
  return { hue, depth, strength: shareOf([0, strongest(lightness(part, depth), hue) || 1], grey ? 0.09 : chroma) };
}

/** The nearest colour to one that can be picked for a part. */
export const within = (part: ThemePart, color: string) => {
  const made = colourOf(part, pickOf(part, color));
  // One already in its bounds is left as it is: read back and forth it would drift.
  return part !== 'page' || distance(made, color) < 0.02 ? color.toUpperCase() : made;
};

/** The whole theme, worked out as the app's own were (`gilding/source/themes.py` in the `design-library` branch). */
export function seedOf({ page, leather, clasp, metal }: Omit<CustomTheme, 'id' | 'name'>): ThemeSeed {
  const { L, C, hue: h } = fromHex(page), side = fromHex(leather), made = { background: page, leather, enamel: clasp, metal };
  if (isDarkColor(page)) return {
    ...made, paper: oklch(L + 0.045, C * 1.08, h), text: INK.dark, muted: deepened(0.8, 0.03, h, (color) => contrastRatio(color, oklch(L + 0.11, C * 1.15, h)) >= 5, 0.99),
    accent: oklch(0.86, Math.min(side.C, 0.1), side.hue), accentSoft: oklch(L + 0.11, C * 1.15, h), border: oklch(L + 0.18, C * 1.1, h), ornament: METALS[metal].foil,
    selected: oklch(Math.min(0.46, L + 0.155), C * 1.25, h), warning: '#F2B18C',
  };
  const pale = side.L > 0.88, tint = pale && isWarm(side.hue) ? 60 : side.hue, tinted = pale ? 0.03 : Math.min(0.04, side.C * 0.45), quiet = oklch(L - 0.05, Math.max(C, 0.008), h);
  const until = (l: number, c: number, hue: number, ground: string, least: number) => deepened(l, c, hue, (color) => contrastRatio(color, ground) >= least && (!pale || contrastRatio(color, leather) >= 4.7));
  return {
    ...made, paper: oklch(Math.min(0.995, L + 0.018), C * 0.5, h), text: deepened(0.26, tinted, tint, (color) => contrastRatio(color, quiet) >= 7.2), muted: until(0.48, tinted * 0.9, tint, quiet, 5),
    accent: pale ? until(0.44, 0.07, tint, page, 5.6) : until(Math.min(side.L, 0.47), side.C, side.hue, page, 5.6), accentSoft: oklch(L - 0.05, C * 1.5, h), border: oklch(L - 0.1, C * 1.6, h), ornament: METALS[metal].onPaper,
    selected: oklch(L - 0.065, C * 2.1, h), warning: '#A3382B',
  };
}

const isColour = (value: unknown): value is string => typeof value === 'string' && /^#[0-9A-F]{6}$/i.test(value);
/** Themes read back from storage: only whole ones, each brought within the bounds it is picked in. */
export function decodeCustomThemes(value: unknown): CustomTheme[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  return value.flatMap((x: Partial<CustomTheme> | null): CustomTheme[] => {
    if (!x || typeof x.id !== 'string' || !/^my-[a-z0-9]{1,24}$/.test(x.id) || seen.has(x.id) || !isColour(x.page) || !isColour(x.leather) || !isColour(x.clasp)) return [];
    seen.add(x.id);
    return [{ id: x.id as CustomThemeId, name: typeof x.name === 'string' ? x.name.trim().slice(0, MAX_THEME_NAME) : '', page: within('page', x.page), leather: within('leather', x.leather), clasp: within('clasp', x.clasp), metal: (metals as readonly unknown[]).includes(x.metal) ? x.metal as Metal : 'gold' }];
  }).slice(0, MAX_CUSTOM_THEMES);
}
function distance(a: string, b: string) {
  const [x, y] = [fromHex(a), fromHex(b)], at = ({ C, hue }: typeof x) => [C * Math.cos(hue * Math.PI / 180), C * Math.sin(hue * Math.PI / 180)] as const, [p, q] = [at(x), at(y)];
  return Math.hypot(x.L - y.L, p[0] - q[0], p[1] - q[1]);
}
export const newThemeId = (): CustomThemeId => `my-${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
