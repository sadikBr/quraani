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

/** shadcn/ui neutral, exactly; alpha borders are flattened over the card. */
const neutralLight: ReaderPalette = {
  background: '#FFFFFF', foreground: '#0A0A0A', card: '#FFFFFF', popover: '#FFFFFF',
  primary: '#171717', primaryForeground: '#FAFAFA', secondary: '#F5F5F5', secondaryForeground: '#171717',
  muted: '#F5F5F5', mutedForeground: '#737373', accent: '#F5F5F5', accentForeground: '#171717',
  destructive: '#E7000B', destructiveForeground: '#FFFFFF', success: '#008236', warning: '#FFB900',
  border: '#E5E5E5', input: '#E5E5E5', ring: '#A1A1A1', overlay: '#00000080',
  ornament: '#9A7A3A', highlight: '#EDEDED',
};
const neutralDark: ReaderPalette = {
  background: '#0A0A0A', foreground: '#FAFAFA', card: '#171717', popover: '#171717',
  primary: '#E5E5E5', primaryForeground: '#171717', secondary: '#262626', secondaryForeground: '#FAFAFA',
  muted: '#262626', mutedForeground: '#A1A1A1', accent: '#262626', accentForeground: '#FAFAFA',
  destructive: '#FF6467', destructiveForeground: '#0A0A0A', success: '#05DF72', warning: '#FFB900',
  border: '#2E2E2E', input: '#383838', ring: '#737373', overlay: '#00000080',
  ornament: '#D8B875', highlight: '#2A2A2A',
};

/**
 * The themes, as bindings: a leather in the colour of a jewel, on a paper barely tinted with it, its
 * clasp a stone that sets it off, its patterns in the metal that goes with them. Few, and each a
 * colour of its own: no two of a kind (light or dark) share a hue. Worked out in the `design-library`
 * branch (`gilding/source/themes.py`).
 */
const themeSeeds = {
  ivory: {
    background: '#FCF9F1', paper: '#FFFDF9', text: '#2F2115', muted: '#695A4F',
    accent: '#6E4927', accentSoft: '#EDE8DC', border: '#DDD8CB', ornament: '#7E5016',
    selected: '#EAE3D3', warning: '#A3382B',
    leather: '#EBDCBC', enamel: '#00704A', metal: 'gold',
  },
  cedar: {
    background: '#F5F8EF', paper: '#FCFDF9', text: '#102A1E', muted: '#4C6457',
    accent: '#07593B', accentSoft: '#E4E8DB', border: '#D3D8CA', ornament: '#7E5016',
    selected: '#DEE4D1', warning: '#A3382B',
    leather: '#07593B', enamel: '#0F8A5B', metal: 'gold',
  },
  manuscript: {
    background: '#F5F6FC', paper: '#FCFCFE', text: '#1B2438', muted: '#545E73',
    accent: '#1B3A97', accentSoft: '#E4E5EE', border: '#D3D5DE', ornament: '#7E5016',
    selected: '#DEE0EC', warning: '#A3382B',
    leather: '#1B3A97', enamel: '#B01C3A', metal: 'gold',
  },
  jujube: {
    background: '#FDF5F0', paper: '#FFFCFB', text: '#351C1E', muted: '#715657',
    accent: '#8A1030', accentSoft: '#EFE4DC', border: '#E0D3CB', ornament: '#7E5016',
    selected: '#EEDED3', warning: '#A3382B',
    leather: '#8A1030', enamel: '#1E3F8F', metal: 'gold',
  },
  sea: {
    background: '#EFF8F7', paper: '#F8FDFC', text: '#0B292C', muted: '#496366',
    accent: '#00646C', accentSoft: '#DBE9E7', border: '#CAD8D7', ornament: '#99482B',
    selected: '#D2E5E3', warning: '#A3382B',
    leather: '#00646C', enamel: '#C2452D', metal: 'copper',
  },
  purple: {
    background: '#F8F4FD', paper: '#FDFBFE', text: '#262035', muted: '#5F5A70',
    accent: '#55289A', accentSoft: '#E8E2F0', border: '#D8D2E0', ornament: '#7E5016',
    selected: '#E5DCEF', warning: '#A3382B',
    leather: '#55289A', enamel: '#B0307F', metal: 'gold',
  },
  rose: {
    background: '#FDF2F4', paper: '#FEFAFB', text: '#341C23', muted: '#70555C',
    accent: '#9C2655', accentSoft: '#F0E0E3', border: '#E0CFD2', ornament: '#7E5016',
    selected: '#F0D9DD', warning: '#A3382B',
    leather: '#A8325F', enamel: '#6C1A4B', metal: 'gold',
  },
  sand: {
    background: '#FBF0DE', paper: '#FCF7EE', text: '#341D14', muted: '#70574E',
    accent: '#913A14', accentSoft: '#EFDFC4', border: '#DFCEB2', ornament: '#7E5016',
    selected: '#F0D9B3', warning: '#A3382B',
    leather: '#913A14', enamel: '#0A6068', metal: 'gold',
  },
  emerald: {
    background: '#06251A', paper: '#0F3124', text: '#F8F3E8', muted: '#ADC4B9',
    accent: '#EBCF7E', accentSoft: '#1E4234', border: '#335547', ornament: '#F2CD70',
    selected: '#274F3F', warning: '#F2B18C',
    leather: '#065A39', enamel: '#1D58C2', metal: 'gold',
  },
  lapis: {
    background: '#0B1542', paper: '#132052', text: '#F8F3E8', muted: '#B6BDD2',
    accent: '#F0D27E', accentSoft: '#213068', border: '#33447B', ornament: '#F2CD70',
    selected: '#2A3C7A', warning: '#F2B18C',
    leather: '#1A38A8', enamel: '#B91E42', metal: 'gold',
  },
  garnet: {
    background: '#2B0911', paper: '#39121B', text: '#F8F3E8', muted: '#D0B6B9',
    accent: '#FFB9B4', accentSoft: '#4C212A', border: '#5F343C', ornament: '#F2CD70',
    selected: '#5B2B34', warning: '#F2B18C',
    leather: '#8C0A2A', enamel: '#0D6674', metal: 'gold',
  },
  turquoise: {
    background: '#04292F', paper: '#0D353B', text: '#E8F7F6', muted: '#A9C3C9',
    accent: '#8FE3DC', accentSoft: '#1D464E', border: '#325960', ornament: '#F2B9A1',
    selected: '#25535B', warning: '#F2B18C',
    leather: '#005962', enamel: '#D24A2E', metal: 'copper',
  },
  mauve: {
    background: '#1D103B', paper: '#281A4A', text: '#F6F1FC', muted: '#BEBBD0',
    accent: '#D9BDFB', accentSoft: '#382A5F', border: '#4A3E72', ornament: '#DCE4EC',
    selected: '#443570', warning: '#F2B18C',
    leather: '#4F229F', enamel: '#CC2F8E', metal: 'silver',
  },
  roseNight: {
    background: '#2E0D24', paper: '#3B1630', text: '#F8F3E8', muted: '#CCB7C3',
    accent: '#FFB4CE', accentSoft: '#4F2641', border: '#623954', ornament: '#F2CD70',
    selected: '#5E304E', warning: '#F2B18C',
    leather: '#8F1657', enamel: '#6A35C4', metal: 'gold',
  },
  copper: {
    background: '#29170C', paper: '#362115', text: '#FBF1E9', muted: '#CEB9AD',
    accent: '#FFC38A', accentSoft: '#483123', border: '#5B4436', ornament: '#F2B9A1',
    selected: '#563C2D', warning: '#F2B18C',
    leather: '#642C14', enamel: '#0A7F86', metal: 'copper',
  },
  silver: {
    background: '#14181F', paper: '#1E232A', text: '#EBF5FE', muted: '#B3BED2',
    accent: '#BFD8F0', accentSoft: '#2D333C', border: '#40454E', ornament: '#DCE4EC',
    selected: '#383E48', warning: '#F2B18C',
    leather: '#2C343F', enamel: '#1C6FD0', metal: 'silver',
  },
} as const satisfies Record<string, ThemeSeed>;

export const readerThemes = {
  light: boundIn(neutralLight, { leather: '#141414', enamel: '#0E6B50', metal: 'gold' }),
  dark: boundIn(neutralDark, { leather: '#2B2622', enamel: '#0E7A58', metal: 'gold' }),
  ...Object.fromEntries(Object.entries(themeSeeds).map(([id, seed]) => [id, boundIn(fromSeed(seed), seed)])) as Record<keyof typeof themeSeeds, ReaderPalette>,
};


export type ReaderThemeId = keyof typeof readerThemes;
/** A theme of the app's, or one the user made. */
export type ThemeId = ReaderThemeId | CustomThemeId;
export type ReaderAppearance = 'system' | ThemeId;

const custom = new Map<string, ReaderPalette>();
/** The palette worked out for a theme, afresh: while it is being made, each step is one of its own. */
export function themePalette(theme: Omit<CustomTheme, 'id' | 'name'>): ReaderPalette { const seed = seedOf(theme); return boundIn(fromSeed(seed), seed); }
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
export function paletteOf(id: ThemeId, made: readonly CustomTheme[] = []): ReaderPalette | undefined {
  if (Object.hasOwn(readerThemes, id)) return readerThemes[id as ReaderThemeId];
  const theme = made.find((x) => x.id === id);
  return theme && customPalette(theme);
}

export const readerThemeOptions = [
  { id: 'system', get label() { return t('themes.system'); }, dark: false },
  { id: 'light', get label() { return t('themes.light'); }, dark: false },
  { id: 'ivory', get label() { return t('themes.ivory'); }, dark: false },
  { id: 'cedar', get label() { return t('themes.cedar'); }, dark: false },
  { id: 'manuscript', get label() { return t('themes.manuscript'); }, dark: false },
  { id: 'jujube', get label() { return t('themes.jujube'); }, dark: false },
  { id: 'sea', get label() { return t('themes.sea'); }, dark: false },
  { id: 'purple', get label() { return t('themes.purple'); }, dark: false },
  { id: 'rose', get label() { return t('themes.rose'); }, dark: false },
  { id: 'sand', get label() { return t('themes.sand'); }, dark: false },
  { id: 'dark', get label() { return t('themes.dark'); }, dark: true },
  { id: 'emerald', get label() { return t('themes.emerald'); }, dark: true },
  { id: 'lapis', get label() { return t('themes.lapis'); }, dark: true },
  { id: 'garnet', get label() { return t('themes.garnet'); }, dark: true },
  { id: 'turquoise', get label() { return t('themes.turquoise'); }, dark: true },
  { id: 'mauve', get label() { return t('themes.mauve'); }, dark: true },
  { id: 'roseNight', get label() { return t('themes.roseNight'); }, dark: true },
  { id: 'copper', get label() { return t('themes.copper'); }, dark: true },
  { id: 'silver', get label() { return t('themes.silver'); }, dark: true },
] as const satisfies readonly { id: ReaderAppearance; label: string; dark: boolean }[];

/** Themes that are no more, each with the one nearest to it now: whoever had chosen one is moved to that. */
const formerThemes: Record<string, ReaderThemeId> = {
  mint: 'cedar', olive: 'cedar', almond: 'cedar', apricot: 'sand', coralMint: 'sand', dates: 'sand', ink: 'sand', marble: 'jujube', lavender: 'purple', glacier: 'manuscript', porcelain: 'manuscript', cloud: 'manuscript',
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
