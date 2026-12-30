import { isDarkColor, mixColor } from './colors';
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
interface ThemeSeed {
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
    background: '#07150F', paper: '#10221B', text: '#F3F0E7', muted: '#ABBCB4',
    accent: '#EBCF7E', accentSoft: '#193429', border: '#2A473A', ornament: '#F2CD70',
    selected: '#224235', warning: '#F2B18C',
    leather: '#08633F', enamel: '#12925F', metal: 'gold',
  },
  lapis: {
    background: '#090F2A', paper: '#131B3D', text: '#F3F0E7', muted: '#B2B7C6',
    accent: '#F0D27E', accentSoft: '#1F2A58', border: '#2F3C6D', ornament: '#F2CD70',
    selected: '#28366D', warning: '#F2B18C',
    leather: '#1E3FA6', enamel: '#3160D0', metal: 'gold',
  },
  garnet: {
    background: '#190709', paper: '#291114', text: '#F8EDEC', muted: '#C5B2B3',
    accent: '#FFB9B4', accentSoft: '#3F1D21', border: '#532E32', ornament: '#F2CD70',
    selected: '#50272C', warning: '#F2B18C',
    leather: '#8E1230', enamel: '#C42645', metal: 'gold',
  },
  turquoise: {
    background: '#041518', paper: '#0B2226', text: '#E8F3F2', muted: '#A8BCBF',
    accent: '#8FE3DC', accentSoft: '#113439', border: '#23474D', ornament: '#F2B9A1',
    selected: '#184249', warning: '#F2B18C',
    leather: '#00646C', enamel: '#C74A31', metal: 'copper',
  },
  mauve: {
    background: '#120A22', paper: '#1F1534', text: '#F2EEF7', muted: '#B8B5C4',
    accent: '#D9BDFB', accentSoft: '#30224C', border: '#413460', ornament: '#DCE4EC',
    selected: '#3D2D5F', warning: '#F2B18C',
    leather: '#5527A0', enamel: '#B5348A', metal: 'silver',
  },
  roseNight: {
    background: '#1C0A14', paper: '#2C1521', text: '#F7EDF0', muted: '#C3B2BA',
    accent: '#FFB4CE', accentSoft: '#412133', border: '#553245', ornament: '#F2CD70',
    selected: '#522B40', warning: '#F2B18C',
    leather: '#9E2A60', enamel: '#7A2A9A', metal: 'gold',
  },
  copper: {
    background: '#1A0F07', paper: '#291B10', text: '#F6EFE8', muted: '#C3B4AA',
    accent: '#FFC38A', accentSoft: '#3D2919', border: '#513A2A', ornament: '#F2B9A1',
    selected: '#4D3422', warning: '#F2B18C',
    leather: '#8A3914', enamel: '#0D6E76', metal: 'copper',
  },
  silver: {
    background: '#101318', paper: '#1C2026', text: '#EAF1F8', muted: '#AFB8C6',
    accent: '#BFD8F0', accentSoft: '#29303A', border: '#3A424E', ornament: '#DCE4EC',
    selected: '#343C4A', warning: '#F2B18C',
    leather: '#38424F', enamel: '#2E78B8', metal: 'silver',
  },
} as const satisfies Record<string, ThemeSeed>;

export const readerThemes = {
  light: boundIn(neutralLight, { leather: '#141414', enamel: '#0E6B50', metal: 'gold' }),
  dark: boundIn(neutralDark, { leather: '#1D1C1B', enamel: '#0E6B50', metal: 'gold' }),
  ...Object.fromEntries(Object.entries(themeSeeds).map(([id, seed]) => [id, boundIn(fromSeed(seed), seed)])) as Record<keyof typeof themeSeeds, ReaderPalette>,
};


export type ReaderThemeId = keyof typeof readerThemes;
export type ReaderAppearance = 'system' | ReaderThemeId;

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
export const themeOf = (value: unknown): ReaderAppearance | undefined => isReaderAppearance(value) ? value
  : typeof value === 'string' && Object.hasOwn(formerThemes, value) ? formerThemes[value] : undefined;

function isReaderAppearance(value: unknown): value is ReaderAppearance {
  return value === 'system' || (typeof value === 'string' && Object.hasOwn(readerThemes, value));
}

/** What the patterns are laid in: what each theme was made with, or one metal in them all. */
export const metalChoices = ['theme', ...metals] as const;
export type MetalChoice = typeof metalChoices[number];
export const isMetalChoice = (value: unknown): value is MetalChoice => (metalChoices as readonly unknown[]).includes(value);

/** The themes the app moves between when it follows the device: one for its light setting, one for its dark. */
export interface AutoThemes { light: ReaderThemeId; dark: ReaderThemeId }
export const defaultAutoThemes: AutoThemes = { light: 'light', dark: 'dark' };
export const isDarkTheme = (id: ReaderThemeId) => readerThemeOptions.some((option) => option.id === id && option.dark);
/** The theme shown for what was chosen. */
export const shownTheme = (appearance: ReaderAppearance, systemTheme: string | null | undefined, auto: AutoThemes): ReaderThemeId => appearance === 'system' ? auto[systemTheme === 'dark' ? 'dark' : 'light'] : appearance;

export function resolveReaderTheme(appearance: ReaderAppearance, systemTheme: string | null | undefined, metal: MetalChoice = 'theme', auto: AutoThemes = defaultAutoThemes) {
  const id = shownTheme(appearance, systemTheme, auto);
  return { palette: gildedPalette(readerThemes[id], metal === 'theme' ? undefined : metal), dark: isDarkTheme(id) };
}

export const READER_FONT_MIN = 24;
export const READER_FONT_MAX = 48;
export const READER_FONT_DEFAULT = 32;
