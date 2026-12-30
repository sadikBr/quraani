import { contrastRatio, isDarkColor } from './colors';
import { METALS, metals, type Metal } from './gilding';
import type { ThemeSeed } from './theme';

/**
 * A theme of the user's own: the colours of its page, its leather and its clasp, and its metal. The
 * rest (text, lines, surfaces) is worked out from them. Each colour is picked by its hue, how strong
 * it is and how deep, within the bounds where what is written on it can be read: whatever is
 * chosen makes a theme that reads as well as the app's own.
 */
export interface CustomTheme { id: CustomThemeId; name: string; page: string; leather: string; clasp: string; metal: Metal }
export type CustomThemeId = `my-${string}`;
export const MAX_CUSTOM_THEMES = 6;
export const MAX_THEME_NAME = 24;
export const themeParts = ['page', 'leather', 'clasp'] as const;
export type ThemePart = typeof themeParts[number];
/** Hue in degrees; strength and depth from 0 to 1. */
export interface Pick { hue: number; strength: number; depth: number }

// ---- OKLCH: steps of lightness and strength that look even whatever the hue.
const linear = (v: number) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const gamma = (v: number) => v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055;
function toLinear(L: number, C: number, hue: number): [number, number, number] {
  const a = C * Math.cos(hue * Math.PI / 180), b = C * Math.sin(hue * Math.PI / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}
/** The strongest a hue can be at a lightness on a screen. */
function strongest(L: number, hue: number) {
  let low = 0, high = 0.4;
  for (let i = 0; i < 14; i++) { const mid = (low + high) / 2; if (toLinear(L, mid, hue).every((v) => v > -0.0005 && v < 1.0005)) low = mid; else high = mid; }
  return low;
}
export function oklch(L: number, C: number, hue: number) {
  return `#${toLinear(L, Math.min(C, strongest(L, hue)), hue).map((v) => Math.round(gamma(Math.max(0, Math.min(1, v))) * 255).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}
export function fromHex(color: string) {
  const [r, g, b] = [1, 3, 5].map((i) => linear(parseInt(color.slice(i, i + 2), 16) / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { L: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, C: Math.hypot(A, B), hue: (Math.atan2(B, A) * 180 / Math.PI + 360) % 360 };
}
const between = ([from, to]: readonly [number, number], share: number) => from + (to - from) * share;
const shareOf = ([from, to]: readonly [number, number], value: number) => Math.max(0, Math.min(1, (value - from) / (to - from)));

// ---- The bounds each colour is picked within, from the least deep to the deepest.
type Bounds = readonly [number, number];
const PAGE: Record<'light' | 'dark', Bounds> = { light: [0.985, 0.93], dark: [0.27, 0.14] }, PAGE_STRENGTH = { light: 0.05, dark: 0.085 };
const LEATHER: Bounds = [0.48, 0.25], CLASP: Bounds = [0.56, 0.3];
/** On a light page leather may be undyed too, written on in ink: the first part of its depth. */
const PALE = { share: 0.22, L: [0.945, 0.89] as Bounds, strength: 0.075 };
const INK = { light: '#2A2119', dark: '#F7F1E6' };

/** A colour made deeper (or paler, toward `end`) until what is written on it, and each metal laid on it, reads. */
function deepened(L: number, C: number, hue: number, reads: (color: string) => boolean, end = 0.05) {
  const color = oklch(L, C, hue);
  if (reads(color)) return color;
  let low = end, high = L;
  for (let i = 0; i < 8; i++) { const mid = (low + high) / 2; if (reads(oklch(mid, C, hue))) low = mid; else high = mid; }
  return oklch(low, C, hue);
}

/** The colour picked for a part of a theme. */
export function colourOf(part: ThemePart, dark: boolean, { hue, strength, depth }: Pick): string {
  if (part === 'page') { const shade = dark ? 'dark' : 'light', L = between(PAGE[shade], depth); return oklch(L, Math.min(strongest(L, hue), PAGE_STRENGTH[shade]) * strength, hue); }
  if (part === 'clasp') { const L = between(CLASP, depth); return oklch(L, strongest(L, hue) * strength, hue); }
  if (!dark && depth < PALE.share) { const L = between(PALE.L, depth / PALE.share); return deepened(L, PALE.strength * strength, hue, (c) => metals.every((metal) => contrastRatio(METALS[metal].onPaper, c) >= 4.6), 0.985); }
  const L = between(LEATHER, dark ? depth : (depth - PALE.share) / (1 - PALE.share)), foil = dark ? 'foil' : 'foilOnColour';
  return deepened(L, strongest(L, hue) * strength, hue, (c) => contrastRatio('#FFFFFF', c) >= 7 && metals.every((metal) => contrastRatio(METALS[metal][foil], c) >= 4.6));
}
/** Where a colour lies on the rails it is picked with. */
export function pickOf(part: ThemePart, dark: boolean, color: string): Pick {
  const { L, C, hue } = fromHex(color), most = strongest(L, hue);
  if (part === 'page') { const shade = dark ? 'dark' : 'light'; return { hue, strength: shareOf([0, Math.min(most, PAGE_STRENGTH[shade]) || 1], C), depth: shareOf(PAGE[shade], L) }; }
  if (part === 'clasp') return { hue, strength: shareOf([0, most || 1], C), depth: shareOf(CLASP, L) };
  if (!dark && L > 0.7) return { hue, strength: shareOf([0, PALE.strength], C), depth: shareOf(PALE.L, L) * (PALE.share - 0.01) };
  const depth = shareOf(LEATHER, L);
  return { hue, strength: shareOf([0, most || 1], C), depth: dark ? depth : PALE.share + depth * (1 - PALE.share) };
}

/** The nearest colour to one that can be picked for a part. */
export const within = (part: ThemePart, dark: boolean, color: string) => {
  const made = colourOf(part, dark, pickOf(part, dark, color));
  // One already in its bounds is left as it is: read back and forth it would drift.
  return distance(made, color) < 0.02 ? color.toUpperCase() : made;
};

/** The whole theme, worked out as the app's own were (`gilding/source/themes.py` in the `design-library` branch). */
export function seedOf({ page, leather, clasp, metal }: Omit<CustomTheme, 'id' | 'name'>): ThemeSeed {
  const { L, C, hue: h } = fromHex(page), side = fromHex(leather), made = { background: page, leather, enamel: clasp, metal };
  if (isDarkColor(page)) return {
    ...made, paper: oklch(L + 0.045, C * 1.08, h), text: INK.dark, muted: oklch(0.8, 0.03, h),
    accent: oklch(0.86, Math.min(side.C, 0.1), side.hue), accentSoft: oklch(L + 0.11, C * 1.15, h), border: oklch(L + 0.18, C * 1.1, h), ornament: METALS[metal].foil,
    selected: oklch(L + 0.155, C * 1.25, h), warning: '#F2B18C',
  };
  const pale = side.L > 0.7, tint = pale ? 60 : side.hue, tinted = pale ? 0.03 : Math.min(0.04, side.C * 0.45), quiet = oklch(L - 0.05, Math.max(C, 0.008), h);
  const until = (l: number, c: number, hue: number, ground: string, least: number) => deepened(l, c, hue, (color) => contrastRatio(color, ground) >= least && (!pale || contrastRatio(color, leather) >= 4.7));
  return {
    ...made, paper: oklch(Math.min(0.995, L + 0.018), C * 0.5, h), text: oklch(0.26, tinted, tint), muted: until(0.48, tinted * 0.9, tint, quiet, 5),
    accent: pale ? until(0.44, 0.07, 62, page, 5.6) : until(Math.min(side.L, 0.47), side.C, side.hue, page, 5.6), accentSoft: oklch(L - 0.05, C * 1.5, h), border: oklch(L - 0.1, C * 1.6, h), ornament: METALS[metal].onPaper,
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
    const dark = isDarkColor(x.page);
    return [{ id: x.id as CustomThemeId, name: typeof x.name === 'string' ? x.name.trim().slice(0, MAX_THEME_NAME) : '', page: within('page', dark, x.page), leather: within('leather', dark, x.leather), clasp: within('clasp', dark, x.clasp), metal: (metals as readonly unknown[]).includes(x.metal) ? x.metal as Metal : 'gold' }];
  }).slice(0, MAX_CUSTOM_THEMES);
}
function distance(a: string, b: string) {
  const [x, y] = [fromHex(a), fromHex(b)], at = ({ C, hue }: typeof x) => [C * Math.cos(hue * Math.PI / 180), C * Math.sin(hue * Math.PI / 180)] as const, [p, q] = [at(x), at(y)];
  return Math.hypot(x.L - y.L, p[0] - q[0], p[1] - q[1]);
}
export const newThemeId = (): CustomThemeId => `my-${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
