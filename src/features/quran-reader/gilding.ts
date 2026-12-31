import { contrastRatio, fromHex, isDarkColor, isWarm, mixColor, oklch } from './colors';
import type { ReaderPalette } from './theme';

/**
 * The colours («التذهيب»): the app as a Quran bound in tooled leather. Gold
 * leaf (in some themes silver, or rose gold), walnut and mother-of-pearl are pictures; the leather,
 * the paper and the enamel take the theme's colours, worked out here.
 */

/** What the patterns are laid in: gold leaf, silver or rose gold. */
export const metals = ['gold', 'silver', 'copper'] as const;
export type Metal = typeof metals[number];
type Run = readonly (readonly [string, string])[];
/** A metal as it is drawn: light over a rounded edge, over a plate, over a knob; flat, scratched, and where it glints; and as ink on leather, on a coloured page's leather and on paper. The pictures of it are in `metal-pictures.ts`. */
export const METALS: Record<Metal, { rim: Run; plate: Run; dome: Run; flat: string; line: string; glint: string; edge: string; foil: string; foilOnColour: string; onPaper: string }> = {
  gold: { rim: [['0', '#FFF6D8'], ['0.22', '#F2CD70'], ['0.5', '#B07D2E'], ['0.72', '#6F4A1C'], ['1', '#D9AE55']], plate: [['0', '#FBE7A8'], ['0.3', '#F0CB6C'], ['0.7', '#DDB053'], ['1', '#C6963C']], dome: [['0', '#FFF6D8'], ['0.35', '#F2CD70'], ['1', '#A8762B']],
    flat: '#E2B75A', line: '#7A5522', glint: '#FFF3CF', edge: '#FFF0C4', foil: '#F2CD70', foilOnColour: '#F8DC94', onPaper: '#7E5016' },
  silver: { rim: [['0', '#FFFFFF'], ['0.22', '#DDE4EB'], ['0.5', '#8D98A6'], ['0.72', '#4A5562'], ['1', '#BFC9D3']], plate: [['0', '#FAFCFD'], ['0.3', '#DFE5EB'], ['0.7', '#C2CBD4'], ['1', '#A0ABB7']], dome: [['0', '#FFFFFF'], ['0.35', '#DDE4EB'], ['1', '#7F8B99']],
    flat: '#CBD3DB', line: '#586473', glint: '#FFFFFF', edge: '#FFFFFF', foil: '#DCE4EC', foilOnColour: '#EDF2F7', onPaper: '#4F5D6E' },
  copper: { rim: [['0', '#FFEBE0'], ['0.22', '#EFAF93'], ['0.5', '#B0643F'], ['0.72', '#6B3420'], ['1', '#DB9675']], plate: [['0', '#FCD9C8'], ['0.3', '#F0B69D'], ['0.7', '#DC9878'], ['1', '#C27C5B']], dome: [['0', '#FFEBE0'], ['0.35', '#EFAF93'], ['1', '#A35A38']],
    flat: '#E3A387', line: '#7C4029', glint: '#FFEDE4', edge: '#FFE6DA', foil: '#F2B9A1', foilOnColour: '#FAD2C1', onPaper: '#99482B' },
};

/** A material as a body colour with what shades and lights it: the relief's pictures are tinted with the two. */
export interface Material { base: string; dark: string; light: string }
export interface Gilding {
  leather: Material; enamel: Material; silk: Material; metal: Metal;
  /** What is written on the leather, quieter on it, and in gold on it. */
  hide: string; hideMuted: string; foil: string;
  /** What is written on the enamel. */
  onEnamel: string;
  /** What is written on the walnut. */
  wood: string;
}

const BLACK = '#000000', WHITE = '#FFFFFF';

/** The theme's main colour as enamel: deepened, richer rather than greyer, until white reads on it. */
export function enamelBody(color: string): string {
  let [h, s, l] = toHsl(color);
  s = Math.min(s, 0.78);
  while (contrastRatio(WHITE, fromHsl(h, s, l)) < 5.7 && l > 0.02) l -= 0.01;
  return fromHsl(h, s, l);
}

/** Enamel of a colour: its body, and what shades and lights it. */
export function enamelOf(color: string): Material {
  const base = enamelBody(color);
  return { base, dark: mixColor(base, BLACK, 0.85), light: mixColor(base, WHITE, 0.8) };
}

interface Binding { leather: string; enamel: string; metal: Metal; /** The user's own colours: laid as they were picked, whatever is written on them following. */ exact?: boolean }
/** Leather dyed no colour, or a pale one: it is written on in ink. */
const isPale = (leather: string) => contrastRatio(leather, '#FFFFFF') < 3;
/** What lies in the hollows of a pale leather. */
function shadeOf(leather: string) { const { C, hue } = fromHex(leather); return isWarm(hue) || C < 0.012 ? '#5A3410' : oklch(0.37, 0.065, hue); }
const bindings = new WeakMap<ReaderPalette, Binding>();
/** Says what a theme is bound in, apart from the colours of its page. */
export const boundIn = (p: ReaderPalette, { leather, enamel, metal, exact }: Binding) => { bindings.set(p, { leather, enamel, metal, exact }); return p; };

/** White or ink, whichever reads on a colour. */
const inkOn = (ground: string) => contrastRatio(WHITE, ground) >= 4.5 ? WHITE : '#1F1408';
/** A colour taken toward white or black, whichever reads on `ground`, only as far as it has to be. */
function readable(color: string, ground: string, least = 4.7) {
  const toward = contrastRatio(WHITE, ground) >= contrastRatio(BLACK, ground) ? WHITE : BLACK;
  let made = color;
  for (let share = 0.04; contrastRatio(made, ground) < least && share <= 1; share += 0.04) made = mixColor(color, toward, share);
  return made;
}

const made = new WeakMap<ReaderPalette, Gilding>();
/** The materials of a gilded palette. */
export const gild = (p: ReaderPalette): Gilding => made.get(p) ?? made.get(gildedPalette(p))!;

/** The materials of a theme `p`, whose page as `page` is made over for the design. */
function materials(p: ReaderPalette, page: ReaderPalette, metal: Metal): Gilding {
  const bound = bindings.get(p);
  if (bound) {
    const { leather, enamel } = bound;
    if (bound.exact) {
      const hide = inkOn(leather), ink = hide !== WHITE, night = isDarkColor(p.background);
      const jewel = { base: enamel, dark: mixColor(enamel, BLACK, 0.85), light: mixColor(enamel, WHITE, 0.8) };
      return {
        leather: ink ? { base: leather, dark: mixColor(leather, shadeOf(leather), 0.86), light: WHITE } : { base: leather, dark: mixColor(leather, BLACK, night ? 0.92 : 0.86), light: mixColor(leather, WHITE, night ? 0.6 : 0.7) },
        enamel: jewel, silk: jewel, onEnamel: inkOn(enamel), hide, hideMuted: readable(mixColor(leather, hide, 0.8), leather), foil: readable(METALS[metal][ink ? 'onPaper' : night ? 'foil' : 'foilOnColour'], leather), metal, wood: '#F2E3C4',
      };
    }
    if (isPale(leather)) return {
      leather: { base: leather, dark: mixColor(leather, shadeOf(leather), 0.86), light: WHITE }, enamel: enamelOf(enamel),
      silk: enamelOf(enamel),
      hide: p.foreground, hideMuted: p.mutedForeground, foil: METALS[metal].onPaper, onEnamel: WHITE, metal, wood: '#F2E3C4',
    };
    // By night the light on the leather keeps its colour, and is not a white dust over it.
    const night = isDarkColor(p.background);
    return {
      leather: { base: leather, dark: mixColor(leather, BLACK, night ? 0.92 : 0.86), light: mixColor(leather, WHITE, night ? 0.6 : 0.7) }, enamel: enamelOf(enamel),
      silk: { base: mixColor(leather, BLACK, 0.12), dark: mixColor(leather, BLACK, 0.85), light: mixColor(leather, WHITE, 0.5) },
      hide: night ? p.foreground : WHITE, hideMuted: mixColor(leather, night ? p.foreground : WHITE, night ? 0.8 : 0.84), foil: METALS[metal][night ? 'foil' : 'foilOnColour'], onEnamel: WHITE, metal, wood: '#F2E3C4',
    };
  }
  const dark = isDarkColor(p.background);
  // Yellow deepens into olive: a theme whose main colour is its gold gives the enamel its own soft colour instead.
  const [hue, saturation] = toHsl(p.primary);
  const stone = hue > 38 && hue < 70 && saturation > 0.3 ? p.accent : p.primary;
  const leather: Material = dark
    ? { base: page.secondary, dark: mixColor(page.background, BLACK, 0.8), light: mixColor(p.primary, p.foreground, 0.55) }
    : { base: mixColor(p.primary, BLACK, 0.22), dark: mixColor(p.primary, BLACK, 0.86), light: mixColor(p.primary, WHITE, 0.72) };
  return {
    leather, enamel: enamelOf(stone),
    silk: { base: mixColor(p.primary, BLACK, 0.3), dark: mixColor(p.primary, BLACK, 0.85), light: mixColor(p.primary, WHITE, 0.5) },
    hide: dark ? p.foreground : WHITE,
    hideMuted: dark ? p.mutedForeground : mixColor(leather.base, WHITE, 0.84),
    foil: dark ? METALS[metal].foil : METALS[metal].foilOnColour, onEnamel: WHITE, metal,
    wood: '#F2E3C4',
  };
}

/** Whether the head of a page is dark, so that the phone's clock is written on it in white: it is the leather, whatever the page. */
export const darkHead = (p: ReaderPalette, dark: boolean) => p.gilding ? contrastRatio(WHITE, gild(p).leather.base) >= 4.5 : dark;

/** Lets a palette made from a gilded one (for what lies on its leather) keep its materials. */
export const shareGilding = (from: ReaderPalette, to: ReaderPalette) => { made.set(to, gild(from)); return to; };

const INK_ON_METAL = '#2B1A08';

/** What a group lies on, on paper: the page tinted with the theme's main colour, as far as its quiet text still reads on it. */
function surfaceOn(page: string, p: ReaderPalette): string {
  let share = 0.055;
  while (share > 0.015 && contrastRatio(p.mutedForeground, mixColor(page, p.primary, share)) < 4.55) share -= 0.005;
  return mixColor(page, p.primary, share);
}

const pages = new WeakMap<ReaderPalette, ReaderPalette>();
/** The palette of the mushaf's own page: it stays as its theme has it, so that the eye reads what it is used to; only what is laid over it is gilded. */
export function readingPalette(p: ReaderPalette): ReaderPalette {
  return pages.get(p) ?? p;
}

const palettes = new WeakMap<ReaderPalette, Partial<Record<Metal, ReaderPalette>>>();
/**
 * A theme's palette for the gilding design. On a dark theme the page is its leather, a little
 * lighter than the theme's page so that what is pressed into it shows; on a light one it is paper,
 * and the bindings on it are the leather the theme names, its patterns laid in the theme's metal,
 * or in `metal` when the user chose one for every theme.
 */
export function gildedPalette(p: ReaderPalette, metal: Metal = bindings.get(p)?.metal ?? 'gold'): ReaderPalette {
  let inMetals = palettes.get(p);
  if (!inMetals) palettes.set(p, inMetals = {});
  let palette = inMetals[metal];
  if (!palette) {
    const dark = isDarkColor(p.background), exact = bindings.get(p)?.exact, on = (color: string) => exact ? readable(color, p.accent) : color;
    const FOIL = on(METALS[metal].foil), FOIL_ON_PAPER = on(METALS[metal].onPaper);
    const background = dark && !exact ? mixColor(p.background, p.card, 0.45) : p.background;
    const body = mixColor(p.card, p.accent, 0.42);
    palette = {
      ...p, gilding: true, background,
      card: dark ? mixColor(p.card, p.accent, 0.22) : surfaceOn(background, p),
      popover: dark ? mixColor(p.card, p.accent, 0.12) : WHITE,
      secondary: dark ? body : p.secondary, muted: dark ? body : p.muted,
      ornament: dark ? FOIL : FOIL_ON_PAPER,
      border: dark ? mixColor(body, p.foreground, 0.12) : p.border,
      input: dark ? mixColor(body, FOIL, 0.3) : mixColor(p.border, FOIL_ON_PAPER, 0.35),
      // On the dark leather what is chosen or pressed is gold; the theme's main colour is kept for the enamel.
      ...(dark ? { primary: FOIL, primaryForeground: INK_ON_METAL, ring: FOIL } : {}),
    };
    inMetals[metal] = palette;
    made.set(palette, materials(p, palette, metal));
    pages.set(palette, shareGilding(palette, { ...p, gilding: true, ornament: palette.ornament }));
  }
  return palette;
}

function toHsl(color: string): [number, number, number] {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
function fromHsl(h: number, s: number, l: number): string {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return `#${[r, g, b].map((v) => Math.round((v + m) * 255).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}
