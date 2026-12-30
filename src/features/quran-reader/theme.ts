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
 * The themes, as bindings: a leather in one of the dyes books are bound in, on a paper that suits it,
 * its clasp a jewel of the same family, its patterns in the metal that goes with it. Few, and each a
 * colour of its own: no two of a kind (light or dark) share a hue. Worked out in the `design-library`
 * branch (`gilding/source/themes.py`).
 */
const themeSeeds = {
  ivory: {
    background: '#FBF8F1', paper: '#FFFDFA', text: '#2F2115', muted: '#695A4F',
    accent: '#6E4927', accentSoft: '#ECE7DD', border: '#DCD7CC', ornament: '#7E5016',
    selected: '#E8E2D4', warning: '#A3382B',
    leather: '#E9DCC3', enamel: '#0F4F3C', metal: 'gold',
  },
  cedar: {
    background: '#F7F4EA', paper: '#FBFAF5', text: '#192822', muted: '#53625B',
    accent: '#123B2D', accentSoft: '#E8E3D5', border: '#D8D3C3', ornament: '#7E5016',
    selected: '#E5DFCA', warning: '#A3382B',
    leather: '#123B2D', enamel: '#1C6248', metal: 'gold',
  },
  jujube: {
    background: '#FAF5EE', paper: '#FEFBF8', text: '#351C1E', muted: '#715657',
    accent: '#561521', accentSoft: '#EBE4DA', border: '#DBD4C9', ornament: '#7E5016',
    selected: '#E9DFD0', warning: '#A3382B',
    leather: '#561521', enamel: '#8C2334', metal: 'gold',
  },
  manuscript: {
    background: '#F8F6F1', paper: '#FDFCFA', text: '#1C2435', muted: '#555E6F',
    accent: '#17284F', accentSoft: '#E9E5DD', border: '#D9D5CC', ornament: '#7E5016',
    selected: '#E5E0D4', warning: '#A3382B',
    leather: '#17284F', enamel: '#2A5296', metal: 'gold',
  },
  sand: {
    background: '#F4EADA', paper: '#F6F1E9', text: '#341E13', muted: '#6D554B',
    accent: '#83472A', accentSoft: '#E8D9C1', border: '#D8C9AF', ornament: '#7E5016',
    selected: '#E8D3B2', warning: '#A3382B',
    leather: '#83472A', enamel: '#4A251B', metal: 'gold',
  },
  rose: {
    background: '#FAF1ED', paper: '#FDF8F6', text: '#321D21', muted: '#6D575A',
    accent: '#7F4852', accentSoft: '#EDDFDA', border: '#DDCFC9', ornament: '#99482B',
    selected: '#ECD9D1', warning: '#A3382B',
    leather: '#87505A', enamel: '#6B2F3E', metal: 'copper',
  },
  olive: {
    background: '#F0F1E6', paper: '#F6F6F1', text: '#21261D', muted: '#595E55',
    accent: '#546048', accentSoft: '#E0E1D1', border: '#CFD1C0', ornament: '#7E5016',
    selected: '#DBDDC6', warning: '#A3382B',
    leather: '#56624A', enamel: '#7C4A2C', metal: 'gold',
  },
  cloud: {
    background: '#EDF0F3', paper: '#F4F6F7', text: '#1E252D', muted: '#575E67',
    accent: '#44566A', accentSoft: '#D9E0E7', border: '#C9D0D7', ornament: '#4F5D6E',
    selected: '#D2DCE5', warning: '#A3382B',
    leather: '#44566A', enamel: '#2F5F8A', metal: 'silver',
  },
  emerald: {
    background: '#0B1914', paper: '#152720', text: '#F3F0E7', muted: '#AABCB5',
    accent: '#E3CD8B', accentSoft: '#1E392F', border: '#2F4C41', ornament: '#F2CD70',
    selected: '#26473B', warning: '#F2B18C',
    leather: '#134332', enamel: '#1D6A4C', metal: 'gold',
  },
  garnet: {
    background: '#190C0E', paper: '#28171A', text: '#F8EDEB', muted: '#C5B2B4',
    accent: '#EFB9AE', accentSoft: '#3D2428', border: '#513539', ornament: '#F2CD70',
    selected: '#4D2F34', warning: '#F2B18C',
    leather: '#5E1824', enamel: '#96283B', metal: 'gold',
  },
  lapis: {
    background: '#0C142D', paper: '#162040', text: '#F3F0E7', muted: '#B1B7C6',
    accent: '#E9CF92', accentSoft: '#22305A', border: '#334270', ornament: '#F2CD70',
    selected: '#2B3C6F', warning: '#F2B18C',
    leather: '#1F3371', enamel: '#3560B4', metal: 'gold',
  },
  copper: {
    background: '#18110C', paper: '#261D17', text: '#F7EEE9', muted: '#C3B4AA',
    accent: '#EDBF9F', accentSoft: '#3A2C21', border: '#4D3D32', ornament: '#F2B9A1',
    selected: '#49382B', warning: '#F2B18C',
    leather: '#6A4027', enamel: '#1F5C62', metal: 'copper',
  },
  turquoise: {
    background: '#07181B', paper: '#102629', text: '#E8F3F2', muted: '#A8BCBF',
    accent: '#9ED6D4', accentSoft: '#17373D', border: '#284A50', ornament: '#F2B9A1',
    selected: '#1E454C', warning: '#F2B18C',
    leather: '#12525A', enamel: '#23808A', metal: 'copper',
  },
  mauve: {
    background: '#170F1A', paper: '#251B29', text: '#F4EEF5', muted: '#BDB3C1',
    accent: '#DDC0E2', accentSoft: '#37283D', border: '#4A3A50', ornament: '#DCE4EC',
    selected: '#46344D', warning: '#F2B18C',
    leather: '#4C2A50', enamel: '#85457F', metal: 'silver',
  },
  roseNight: {
    background: '#1B1416', paper: '#292023', text: '#F8EDEC', muted: '#C4B2B7',
    accent: '#F0BFB9', accentSoft: '#3D2E33', border: '#514045', ornament: '#F2B9A1',
    selected: '#4C3A3F', warning: '#F2B18C',
    leather: '#7C4753', enamel: '#9A4A5A', metal: 'copper',
  },
  silver: {
    background: '#14171B', paper: '#202429', text: '#EAF1F8', muted: '#AEB8C6',
    accent: '#C6D3DF', accentSoft: '#2D343D', border: '#3F4751', ornament: '#DCE4EC',
    selected: '#39414D', warning: '#F2B18C',
    leather: '#3B444E', enamel: '#4C6E90', metal: 'silver',
  },
} as const satisfies Record<string, ThemeSeed>;

export const readerThemes = {
  light: neutralLight,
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
  { id: 'jujube', get label() { return t('themes.jujube'); }, dark: false },
  { id: 'manuscript', get label() { return t('themes.manuscript'); }, dark: false },
  { id: 'sand', get label() { return t('themes.sand'); }, dark: false },
  { id: 'rose', get label() { return t('themes.rose'); }, dark: false },
  { id: 'olive', get label() { return t('themes.olive'); }, dark: false },
  { id: 'cloud', get label() { return t('themes.cloud'); }, dark: false },
  { id: 'dark', get label() { return t('themes.dark'); }, dark: true },
  { id: 'emerald', get label() { return t('themes.emerald'); }, dark: true },
  { id: 'garnet', get label() { return t('themes.garnet'); }, dark: true },
  { id: 'lapis', get label() { return t('themes.lapis'); }, dark: true },
  { id: 'copper', get label() { return t('themes.copper'); }, dark: true },
  { id: 'turquoise', get label() { return t('themes.turquoise'); }, dark: true },
  { id: 'mauve', get label() { return t('themes.mauve'); }, dark: true },
  { id: 'roseNight', get label() { return t('themes.roseNight'); }, dark: true },
  { id: 'silver', get label() { return t('themes.silver'); }, dark: true },
] as const satisfies readonly { id: ReaderAppearance; label: string; dark: boolean }[];

/** Themes there were until 1.16, each with the one nearest to it now: whoever had chosen one is moved to that. */
const formerThemes: Record<string, ReaderThemeId> = {
  apricot: 'sand', coralMint: 'sand', dates: 'sand', ink: 'sand', mint: 'cedar', sea: 'cedar', almond: 'olive', lavender: 'rose', purple: 'jujube', marble: 'jujube', glacier: 'manuscript', porcelain: 'manuscript',
  forest: 'emerald', ruby: 'garnet', midnight: 'lapis', glacierNight: 'lapis', amber: 'copper', saffron: 'copper', andalus: 'copper', dunes: 'copper', pearl: 'turquoise', aurora: 'mauve', fig: 'mauve', coralMintNight: 'roseNight', kohl: 'silver',
};
/** A saved theme as it is named now, or nothing when there never was one of that name. */
export const themeOf = (value: unknown): ReaderAppearance | undefined => isReaderAppearance(value) ? value
  : typeof value === 'string' && Object.hasOwn(formerThemes, value) ? formerThemes[value] : undefined;

export function isReaderAppearance(value: unknown): value is ReaderAppearance {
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
