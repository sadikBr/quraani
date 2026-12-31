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
 * The themes, as bindings: one leather to each, a page tinted to go with it, its patterns in the
 * metal nearest to it, and one jewel for its clasp. The clasp is never as strong as the leather:
 * on a deep leather it is lighter, on a pale one deeper. By day three are pale, the others deep, on warm
 * paper; by night the leathers are deeper, each on a page of its own colour near black. All the
 * rest is worked out from these four (`seedOf`).
 */
const THEMES = {
  light: ['#FFFFFF', '#141414', '#0E6B50', 'gold'],
  blush: ['#EFFAF6', '#F0DDE2', '#5B2BB5', 'copper'],
  sage: ['#FFF9F0', '#BFD3B8', '#7A2E46', 'gold'],
  manuscript: ['#FBF5E9', '#1B3A8C', '#2FB3A6', 'gold'],
  jujube: ['#FBF4EC', '#6E1226', '#F3E9D6', 'gold'],
  cedar: ['#FAF6E8', '#1E4D36', '#F0E4C8', 'gold'],
  purple: ['#FCF9EC', '#D3C4EC', '#4B2A8C', 'gold'],
  sea: ['#F0F8F6', '#0B5E66', '#F09A72', 'copper'],
  rose: ['#FEF2F2', '#A8325F', '#F8D3DA', 'gold'],
  dark: ['#121212', '#0A0A0B', '#D9AC45', 'gold'],
  lapis: ['#0B1122', '#142A5E', '#35B6A9', 'gold'],
  garnet: ['#160C0F', '#5A1022', '#E8B04B', 'gold'],
  emerald: ['#0B1511', '#0F4433', '#E9DCC0', 'gold'],
  mauve: ['#130E1A', '#3B1D52', '#E58FB0', 'copper'],
  turquoise: ['#0A1518', '#0C4450', '#F08A5D', 'copper'],
  roseNight: ['#170D15', '#641B45', '#F3C6CF', 'gold'],
  indigo: ['#0F0E1E', '#2B2470', '#B79CF2', 'silver'],
  silver: ['#101317', '#2C343F', '#8EC5F0', 'silver'],
} as const satisfies Record<string, readonly [page: string, leather: string, clasp: string, metal: Metal]>;

type Colours = Omit<CustomTheme, 'id' | 'name'>;
/** The palette worked out for a theme, afresh: while one is being made, each step is one of its own. */
export function themePalette(theme: Colours): ReaderPalette { const seed = seedOf(theme); return boundIn(fromSeed(seed), seed); }
export const readerThemes = {
  ...Object.fromEntries(Object.entries(THEMES).map(([id, [page, leather, clasp, metal]]) => [id, themePalette({ page, leather, clasp, metal })])) as Record<keyof typeof THEMES, ReaderPalette>,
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
  { id: 'sage', get label() { return t('themes.sage'); }, dark: false },
  { id: 'manuscript', get label() { return t('themes.manuscript'); }, dark: false },
  { id: 'jujube', get label() { return t('themes.jujube'); }, dark: false },
  { id: 'cedar', get label() { return t('themes.cedar'); }, dark: false },
  { id: 'purple', get label() { return t('themes.purple'); }, dark: false },
  { id: 'sea', get label() { return t('themes.sea'); }, dark: false },
  { id: 'rose', get label() { return t('themes.rose'); }, dark: false },
  { id: 'dark', get label() { return t('themes.dark'); }, dark: true },
  { id: 'lapis', get label() { return t('themes.lapis'); }, dark: true },
  { id: 'garnet', get label() { return t('themes.garnet'); }, dark: true },
  { id: 'emerald', get label() { return t('themes.emerald'); }, dark: true },
  { id: 'mauve', get label() { return t('themes.mauve'); }, dark: true },
  { id: 'turquoise', get label() { return t('themes.turquoise'); }, dark: true },
  { id: 'roseNight', get label() { return t('themes.roseNight'); }, dark: true },
  { id: 'indigo', get label() { return t('themes.indigo'); }, dark: true },
  { id: 'silver', get label() { return t('themes.silver'); }, dark: true },
] as const satisfies readonly { id: ReaderAppearance; label: string; dark: boolean }[];

/** Themes that are no more, each with the one nearest to it now: whoever had chosen one is moved to that. */
const formerThemes: Record<string, ReaderThemeId> = {
  mint: 'sage', olive: 'sage', almond: 'sage', ivory: 'sage', sand: 'sage', apricot: 'sage', coralMint: 'sage', dates: 'jujube', ink: 'light', marble: 'jujube', lavender: 'purple', glacier: 'manuscript', porcelain: 'manuscript', cloud: 'manuscript',
  forest: 'emerald', ruby: 'garnet', midnight: 'lapis', glacierNight: 'lapis', amber: 'garnet', saffron: 'garnet', andalus: 'garnet', dunes: 'garnet', copper: 'roseNight', pearl: 'turquoise', aurora: 'indigo', fig: 'mauve', coralMintNight: 'roseNight', kohl: 'silver',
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
