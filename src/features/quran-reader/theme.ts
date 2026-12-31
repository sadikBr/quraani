import { isDarkColor, mixColor } from './colors';
import { seedOf, type CustomTheme, type CustomThemeId } from './custom-theme';
import { boundIn, gildedPalette, metals, type Metal } from './gilding';
import { t } from '@/i18n';

/**
 * Colour roles follow the Universal UI (shadcn/ui) design system, so every
 * component reads the same names in every theme. `ornament` (gold) and
 * `highlight` (selected ayah) are the reader's own additions.
 */
export interface ReaderPalette {
  background: string; foreground: string;
  card: string; popover: string;
  primary: string; primaryForeground: string;
  secondary: string; secondaryForeground: string;
  muted: string; mutedForeground: string;
  accent: string; accentForeground: string;
  destructive: string; destructiveForeground: string;
  success: string; warning: string;
  border: string; input: string; ring: string; overlay: string;
  ornament: string; highlight: string;
  /** Set on a palette made over for the gilding design (see `gilding.ts`): what draws with it draws in leather and gold leaf. */
  gilding?: true;
}

/** The palette each colour theme was designed with; roles are derived from it. */
export interface ThemeSeed {
  background: string; paper: string; text: string; muted: string;
  accent: string; accentSoft: string; border: string; ornament: string;
  selected: string; warning: string;
  /** In the gilding design: what it is bound in, the jewel its buttons are set with, and the metal its patterns are laid in. */
  leather: string; enamel: string; metal: Metal;
}

function contrast(a: string, b: string) {
  const lum = (hex: string) => {
    const c = hex.slice(1, 7).match(/../g)!.map(x => { const v = parseInt(x, 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
const onFill = (fill: string, candidates: string[]) => candidates.reduce((best, c) => contrast(fill, c) > contrast(fill, best) ? c : best);

function fromSeed(seed: ThemeSeed): ReaderPalette {
  const dark = isDarkColor(seed.background);
  // Fills must read against both the page and cards: step away from the darker
  // surface on light themes and from the lighter one on dark themes.
  const fill = dark ? mixColor(seed.paper, seed.text, 0.09) : mixColor(seed.background, seed.text, 0.06);
  return {
    background: seed.background, foreground: seed.text,
    card: seed.paper, popover: seed.paper,
    primary: seed.accent, primaryForeground: onFill(seed.accent, [seed.background, seed.text]),
    secondary: fill, secondaryForeground: seed.text,
    muted: fill, mutedForeground: seed.muted,
    accent: seed.accentSoft, accentForeground: seed.text,
    destructive: seed.warning, destructiveForeground: onFill(seed.warning, [seed.background, '#FFFFFF']),
    success: dark ? '#05DF72' : '#008236', warning: '#FFB900',
    border: seed.border, input: dark ? mixColor(seed.border, seed.text, 0.12) : seed.border,
    ring: mixColor(seed.text, seed.background, 0.5), overlay: '#00000080',
    ornament: seed.ornament, highlight: seed.selected,
  };
}

/** White paper and black ink, with nothing of a colour in them. */
const neutralLight: ReaderPalette = {
  background: '#FFFFFF', foreground: '#0A0A0A', card: '#FFFFFF', popover: '#FFFFFF',
  primary: '#171717', primaryForeground: '#FAFAFA', secondary: '#F5F5F5', secondaryForeground: '#171717',
  muted: '#F5F5F5', mutedForeground: '#737373', accent: '#F5F5F5', accentForeground: '#171717',
  destructive: '#E7000B', destructiveForeground: '#FFFFFF', success: '#008236', warning: '#FFB900',
  border: '#E5E5E5', input: '#E5E5E5', ring: '#A1A1A1', overlay: '#00000080',
  ornament: '#9A7A3A', highlight: '#EDEDED',
};
/**
 * The themes, as bindings: a leather, on a page faintly tinted, its patterns in the metal that goes
 * with it, and one jewel for its clasp. No two of a kind share a hue: by day six leathers are deep and
 * three pale, written on in ink; by night most are the same leathers, on a page near black with only
 * a breath of their colour. All the rest is worked out from these four (`seedOf`).
 */
const THEMES = {
  light: ['#FFFFFF', '#141414', '#0E6B50', 'gold'],
  blush: ['#EFFAF6', '#F0DDE2', '#5B2BB5', 'copper'],
  manuscript: ['#F5F6FC', '#1B3A97', '#B01C3A', 'gold'],
  jujube: ['#FDF5F0', '#8A1030', '#1E3F8F', 'gold'],
  rose: ['#FDF2F4', '#A8325F', '#6C1A4B', 'gold'],
  cedar: ['#F6F8EF', '#07593B', '#93152F', 'gold'],
  purple: ['#F7F4FD', '#4B2391', '#0B6B78', 'silver'],
  sea: ['#FFF5F0', '#C9E9E8', '#C0432B', 'copper'],
  ivory: ['#F3F6FC', '#F1E3C4', '#00704A', 'gold'],
  dark: ['#19191B', '#0B0B0D', '#0E7A58', 'gold'],
  lapis: ['#0D1016', '#1B3A97', '#C2274A', 'gold'],
  garnet: ['#111014', '#8A1030', '#2A55B8', 'gold'],
  roseNight: ['#120F14', '#922858', '#7A3A9E', 'gold'],
  emerald: ['#0C110F', '#07593B', '#B0203C', 'gold'],
  mauve: ['#100F15', '#4B2391', '#0F8391', 'silver'],
  turquoise: ['#0B1112', '#20595E', '#C9482E', 'copper'],
  copper: ['#120F13', '#724355', '#7A45D6', 'copper'],
  silver: ['#0E1014', '#475261', '#2F6FD8', 'silver'],
} as const satisfies Record<string, readonly [page: string, leather: string, clasp: string, metal: Metal]>;

type Colours = Omit<CustomTheme, 'id' | 'name'>;
const paletteFrom = (theme: Colours, exact: boolean) => { const seed = seedOf(theme); return boundIn(fromSeed(seed), { ...seed, exact }); };
/** The palette worked out for a theme of the user's, afresh: while one is being made, each step is one of its own. */
export const themePalette = (theme: Colours): ReaderPalette => paletteFrom(theme, true);
export const readerThemes = {
  ...Object.fromEntries(Object.entries(THEMES).map(([id, [page, leather, clasp, metal]]) => [id, paletteFrom({ page, leather, clasp, metal }, false)])) as Record<keyof typeof THEMES, ReaderPalette>,
  light: boundIn(neutralLight, { leather: THEMES.light[1], enamel: THEMES.light[2], metal: THEMES.light[3] }),
};

export type ReaderThemeId = keyof typeof readerThemes;
/** A theme of the app's, or one the user made. */
export type ThemeId = ReaderThemeId | CustomThemeId;
export type ReaderAppearance = 'system' | ThemeId;

const custom = new Map<string, ReaderPalette>();
/** The palette of a theme the user made: the same one for the same colours, as what is worked out from it is kept by it. */
export function customPalette(theme: Omit<CustomTheme, 'id' | 'name'>): ReaderPalette {
  const key = [theme.page, theme.leather, theme.clasp, theme.metal].join();
  let palette = custom.get(key);
  if (!palette) {
    custom.set(key, palette = themePalette(theme));
  }
  return palette;
}
/** A theme by its id, in its colours; nothing when it was one of the user's and is gone. */
function paletteOf(id: ThemeId, made: readonly CustomTheme[] = []): ReaderPalette | undefined {
  if (Object.hasOwn(readerThemes, id)) return readerThemes[id as ReaderThemeId];
  const theme = made.find((x) => x.id === id);
  return theme && customPalette(theme);
}

export const readerThemeOptions = [
  { id: 'system', get label() { return t('themes.system'); }, dark: false },
  { id: 'light', get label() { return t('themes.light'); }, dark: false },
  { id: 'blush', get label() { return t('themes.blush'); }, dark: false },
  { id: 'manuscript', get label() { return t('themes.manuscript'); }, dark: false },
  { id: 'jujube', get label() { return t('themes.jujube'); }, dark: false },
  { id: 'rose', get label() { return t('themes.rose'); }, dark: false },
  { id: 'cedar', get label() { return t('themes.cedar'); }, dark: false },
  { id: 'purple', get label() { return t('themes.purple'); }, dark: false },
  { id: 'sea', get label() { return t('themes.sea'); }, dark: false },
  { id: 'ivory', get label() { return t('themes.ivory'); }, dark: false },
  { id: 'dark', get label() { return t('themes.dark'); }, dark: true },
  { id: 'lapis', get label() { return t('themes.lapis'); }, dark: true },
  { id: 'garnet', get label() { return t('themes.garnet'); }, dark: true },
  { id: 'roseNight', get label() { return t('themes.roseNight'); }, dark: true },
  { id: 'emerald', get label() { return t('themes.emerald'); }, dark: true },
  { id: 'mauve', get label() { return t('themes.mauve'); }, dark: true },
  { id: 'turquoise', get label() { return t('themes.turquoise'); }, dark: true },
  { id: 'copper', get label() { return t('themes.copper'); }, dark: true },
  { id: 'silver', get label() { return t('themes.silver'); }, dark: true },
] as const satisfies readonly { id: ReaderAppearance; label: string; dark: boolean }[];

/** Themes that are no more, each with the one nearest to it now: whoever had chosen one is moved to that. */
const formerThemes: Record<string, ReaderThemeId> = {
  mint: 'cedar', olive: 'cedar', almond: 'cedar', sand: 'ivory', apricot: 'ivory', coralMint: 'ivory', dates: 'ivory', ink: 'ivory', marble: 'jujube', lavender: 'purple', glacier: 'manuscript', porcelain: 'manuscript', cloud: 'manuscript',
  forest: 'emerald', ruby: 'garnet', midnight: 'lapis', glacierNight: 'lapis', amber: 'copper', saffron: 'copper', andalus: 'copper', dunes: 'copper', pearl: 'turquoise', aurora: 'mauve', fig: 'mauve', coralMintNight: 'roseNight', kohl: 'silver',
};
/** A saved theme as it is named now, or nothing when there never was one of that name. */
export const themeOf = (value: unknown, made: readonly CustomTheme[] = []): ReaderAppearance | undefined => isReaderAppearance(value) ? value
  : made.find((theme) => theme.id === value)?.id
  ?? (typeof value === 'string' && Object.hasOwn(formerThemes, value) ? formerThemes[value] : undefined);

function isReaderAppearance(value: unknown): value is 'system' | ReaderThemeId {
  return value === 'system' || (typeof value === 'string' && Object.hasOwn(readerThemes, value));
}

/** What the patterns are laid in: what each theme was made with, or one metal in them all. */
export const metalChoices = ['theme', ...metals] as const;
export type MetalChoice = typeof metalChoices[number];
export const isMetalChoice = (value: unknown): value is MetalChoice => (metalChoices as readonly unknown[]).includes(value);

/** The themes the app moves between when it follows the device: one for its light setting, one for its dark. */
export interface AutoThemes { light: ThemeId; dark: ThemeId }
export const defaultAutoThemes: AutoThemes = { light: 'light', dark: 'dark' };
export const isDarkTheme = (id: ThemeId, made: readonly CustomTheme[] = []) => readerThemeOptions.some((option) => option.id === id && option.dark) || made.some((theme) => theme.id === id && isDarkColor(theme.page));
/** The theme shown for what was chosen. */
export const shownTheme = (appearance: ReaderAppearance, systemTheme: string | null | undefined, auto: AutoThemes): ThemeId => appearance === 'system' ? auto[systemTheme === 'dark' ? 'dark' : 'light'] : appearance;

export function resolveReaderTheme(appearance: ReaderAppearance, systemTheme: string | null | undefined, metal: MetalChoice = 'theme', auto: AutoThemes = defaultAutoThemes, made: readonly CustomTheme[] = []) {
  const wanted = shownTheme(appearance, systemTheme, auto), id = paletteOf(wanted, made) ? wanted : systemTheme === 'dark' ? 'dark' : 'light';
  return { palette: gildedPalette(paletteOf(id, made)!, metal === 'theme' ? undefined : metal), dark: isDarkTheme(id, made) };
}

export const READER_FONT_MIN = 24;
export const READER_FONT_MAX = 48;
export const READER_FONT_DEFAULT = 32;
