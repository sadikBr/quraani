import { isDarkColor, mixColor } from './colors';
import { boundIn, gildedPalette, type Metal } from './gilding';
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

const themeSeeds = {
  sand: {
    background: '#F3E3C3', paper: '#FBF1DC', text: '#3F2C17', muted: '#6E5637',
    accent: '#8A5420', accentSoft: '#EBD3A8', border: '#DDBF8C', ornament: '#8A5A1C',
    selected: '#E8CD9B', warning: '#A1392C',
    leather: '#8F531D', enamel: '#0F7A78', metal: 'gold',
  },
  rose: {
    background: '#FFE1EA', paper: '#FFF1F5', text: '#4F1530', muted: '#8A4763',
    accent: '#B01E5B', accentSoft: '#FFCFDD', border: '#F3B3C8', ornament: '#A3385F',
    selected: '#FBC3D5', warning: '#A8402E',
    leather: '#A81C58', enamel: '#5E1A4C', metal: 'copper',
  },
  olive: {
    background: '#E6EBCB', paper: '#F3F6E1', text: '#2B3712', muted: '#566230',
    accent: '#55681A', accentSoft: '#D6DFAE', border: '#C2CE93', ornament: '#7C6419',
    selected: '#CBD79D', warning: '#96412D',
    leather: '#4E5F17', enamel: '#7A4A12', metal: 'gold',
  },
  sea: {
    background: '#CFF3EE', paper: '#E6FAF7', text: '#06403D', muted: '#2E6A66',
    accent: '#00736C', accentSoft: '#AFE8E0', border: '#8CD6CC', ornament: '#1F7A72',
    selected: '#A0E2D9', warning: '#924A2F',
    leather: '#006C66', enamel: '#0B5FA8', metal: 'silver',
  },
  lavender: {
    background: '#EADCFB', paper: '#F6EEFF', text: '#35175A', muted: '#6A4A92',
    accent: '#6E35B0', accentSoft: '#DBC5F7', border: '#CDB0F0', ornament: '#7E4FB5',
    selected: '#D3B9F4', warning: '#983F2F',
    leather: '#6A34AC', enamel: '#A0357F', metal: 'silver',
  },
  porcelain: {
    background: '#F4F8FB', paper: '#FFFFFF', text: '#123650', muted: '#4C6D85',
    accent: '#1F7099', accentSoft: '#D3E9F5', border: '#B4D5E8', ornament: '#8A5A1C',
    selected: '#C6E2F2', warning: '#9A452D',
    leather: '#1E678F', enamel: '#16397A', metal: 'gold',
  },
  apricot: {
    background: '#FFDCC2', paper: '#FFEEDF', text: '#4F2410', muted: '#80492C',
    accent: '#A8440F', accentSoft: '#FFCBA6', border: '#F5B284', ornament: '#9A4A1A',
    selected: '#FFC297', warning: '#A02A2B',
    leather: '#A5430E', enamel: '#1E5F66', metal: 'gold',
  },
  manuscript: {
    background: '#F5EDDA', paper: '#FFFBF0', text: '#23264F', muted: '#5C5E7F',
    accent: '#3A3F93', accentSoft: '#E4DDEB', border: '#D6CBB4', ornament: '#8A5A1C',
    selected: '#D9D6EE', warning: '#97302E',
    leather: '#2E3480', enamel: '#8A1F2E', metal: 'gold',
  },
  marble: {
    background: '#E9ECED', paper: '#F8F9F9', text: '#2A2F33', muted: '#5A6166',
    accent: '#B8323A', accentSoft: '#F3D5D4', border: '#CCD2D4', ornament: '#8A4B44',
    selected: '#EFC9C7', warning: '#994A2E',
    leather: '#B4303A', enamel: '#2F5D63', metal: 'silver',
  },
  glacier: {
    background: '#CFEBFF', paper: '#E7F6FF', text: '#04254A', muted: '#2F5C80',
    accent: '#0A4BD0', accentSoft: '#AEDCFF', border: '#82C4F2', ornament: '#0A63A5',
    selected: '#A0D5FB', warning: '#92352D',
    leather: '#0A3FB5', enamel: '#0B7FA8', metal: 'silver',
  },
  coralMint: {
    background: '#FFF1B5', paper: '#FFF9DB', text: '#4A1A2C', muted: '#7C4A4E',
    accent: '#9C2A4E', accentSoft: '#FFE08A', border: '#F0D070', ornament: '#855600',
    selected: '#FFE59A', warning: '#9B3D2E',
    leather: '#7E1F45', enamel: '#C2500F', metal: 'gold',
  },
  emerald: {
    background: '#032018', paper: '#083527', text: '#F1F6E6', muted: '#A9CDB7',
    accent: '#F0C85A', accentSoft: '#0E4F39', border: '#1D6B4E', ornament: '#F0C85A',
    selected: '#17614A', warning: '#F3AD80',
    leather: '#0B6045', enamel: '#0E7A52', metal: 'gold',
  },
  midnight: {
    background: '#060D28', paper: '#0E1A42', text: '#EAF1FF', muted: '#A5B6DC',
    accent: '#9DB8FF', accentSoft: '#1B2F6B', border: '#2C437F', ornament: '#DCE4EC',
    selected: '#263F82', warning: '#F1B188',
    leather: '#1B357F', enamel: '#3A4BC0', metal: 'silver',
  },
  aurora: {
    background: '#120B2C', paper: '#1E1444', text: '#F1ECFF', muted: '#BBAEE0',
    accent: '#6FE7C8', accentSoft: '#2D2160', border: '#45337F', ornament: '#C8A9F0',
    selected: '#3C2C74', warning: '#F0B28D',
    leather: '#4E2C96', enamel: '#0C7C68', metal: 'silver',
  },
  copper: {
    background: '#1B0E08', paper: '#2C1810', text: '#FFEFE2', muted: '#D6B199',
    accent: '#F0A679', accentSoft: '#4E2A1A', border: '#6B3B25', ornament: '#F0B39A',
    selected: '#5F3420', warning: '#F5B48D',
    leather: '#5A2A18', enamel: '#1C6F63', metal: 'copper',
  },
  silver: {
    background: '#0D1014', paper: '#181D24', text: '#F2F4F8', muted: '#AEB8C7',
    accent: '#C9D8ED', accentSoft: '#2A323D', border: '#3F4A59', ornament: '#DCE4EC',
    selected: '#38434F', warning: '#EFB18B',
    leather: '#39434F', enamel: '#4A627F', metal: 'silver',
  },
  garnet: {
    background: '#1D050D', paper: '#320A18', text: '#FFE9EF', muted: '#DDA9B9',
    accent: '#FF9DB2', accentSoft: '#5A1229', border: '#7C2340', ornament: '#F2CD70',
    selected: '#6D1A35', warning: '#F5B296',
    leather: '#8F1233', enamel: '#C01F45', metal: 'gold',
  },
  pearl: {
    background: '#02191F', paper: '#08303A', text: '#E4F8F8', muted: '#9DC8CD',
    accent: '#7FE3E3', accentSoft: '#0F4B58', border: '#1E6473', ornament: '#F0B39A',
    selected: '#175B69', warning: '#F1B690',
    leather: '#0D5A6B', enamel: '#157F8A', metal: 'copper',
  },
  amber: {
    background: '#12140A', paper: '#1F2211', text: '#F8F0D5', muted: '#C6C199',
    accent: '#F0B93A', accentSoft: '#3A3512', border: '#5A5320', ornament: '#F2CD70',
    selected: '#4C4518', warning: '#EFB58D',
    leather: '#80500C', enamel: '#5A6A18', metal: 'gold',
  },
  andalus: {
    background: '#081A2A', paper: '#0F2A42', text: '#F3F5EF', muted: '#A5C0D0',
    accent: '#FFAE8C', accentSoft: '#1D4564', border: '#2F5F80', ornament: '#F2CD70',
    selected: '#28506E', warning: '#F1B38B',
    leather: '#A8421D', enamel: '#0C7C6E', metal: 'gold',
  },
  glacierNight: {
    background: '#03192B', paper: '#082C49', text: '#EAF8FF', muted: '#9FCDEA',
    accent: '#6CCBFF', accentSoft: '#0E4A74', border: '#1D6A99', ornament: '#DCE4EC',
    selected: '#135A8A', warning: '#F0AE82',
    leather: '#0B6391', enamel: '#0A7FB8', metal: 'silver',
  },
  coralMintNight: {
    background: '#1A0C2B', paper: '#2B1644', text: '#FFF0E0', muted: '#D6B3CF',
    accent: '#FF9B5E', accentSoft: '#4A2263', border: '#6B3688', ornament: '#F0B39A',
    selected: '#5A2C78', warning: '#F2B185',
    leather: '#8A2F6B', enamel: '#C4551A', metal: 'copper',
  },
  mint: {
    background: '#DAF4E1', paper: '#EEFBF2', text: '#0D3A20', muted: '#3B6B4C',
    accent: '#187040', accentSoft: '#BCE8CB', border: '#9BD6B0', ornament: '#7E5016',
    selected: '#ACE0BE', warning: '#9A402B',
    leather: '#19713C', enamel: '#8C4B10', metal: 'gold',
  },
  dates: {
    background: '#FAF2E6', paper: '#FFFCF6', text: '#3A2016', muted: '#74594A',
    accent: '#7A3F26', accentSoft: '#F0DFCB', border: '#DFCBB3', ornament: '#99482B',
    selected: '#EBD5BC', warning: '#A3382B',
    leather: '#4A2619', enamel: '#8C4527', metal: 'copper',
  },
  almond: {
    background: '#FCE8E6', paper: '#FFF6F5', text: '#2C3F34', muted: '#6A5F5C',
    accent: '#A63A5C', accentSoft: '#F7D3D3', border: '#EDBFC0', ornament: '#99482B',
    selected: '#F4C7CA', warning: '#9C3F2A',
    leather: '#41604E', enamel: '#A63A5C', metal: 'copper',
  },
  cloud: {
    background: '#E4EAF2', paper: '#F5F8FB', text: '#1F2C3B', muted: '#51627A',
    accent: '#2A63A8', accentSoft: '#CFDBEA', border: '#BAC8D9', ornament: '#4F5D6E',
    selected: '#C2D2E6', warning: '#97432E',
    leather: '#435871', enamel: '#2A63A8', metal: 'silver',
  },
  purple: {
    background: '#F9E4F6', paper: '#FFF3FD', text: '#421040', muted: '#7A4777',
    accent: '#85217F', accentSoft: '#F1C9EC', border: '#E3ABDD', ornament: '#7E5016',
    selected: '#EDBCE7', warning: '#A03A34',
    leather: '#7D1F78', enamel: '#3F2C94', metal: 'gold',
  },
  cedar: {
    background: '#F2EDDA', paper: '#FCF9EE', text: '#1B3329', muted: '#57665A',
    accent: '#1D5444', accentSoft: '#DDE3CB', border: '#CBCFAE', ornament: '#7E5016',
    selected: '#D0DBBE', warning: '#983A2C',
    leather: '#17473A', enamel: '#8E2433', metal: 'gold',
  },
  lapis: {
    background: '#060A22', paper: '#0E1540', text: '#F0F1FF', muted: '#AAB2E0',
    accent: '#A9B6FF', accentSoft: '#1B2566', border: '#303C8A', ornament: '#F2CD70',
    selected: '#28368C', warning: '#F1B188',
    leather: '#1E30A2', enamel: '#0E7686', metal: 'gold',
  },
  turquoise: {
    background: '#170D08', paper: '#271811', text: '#FBF1E6', muted: '#CDB6A3',
    accent: '#6FDEDC', accentSoft: '#43291C', border: '#64412E', ornament: '#F2CD70',
    selected: '#553625', warning: '#F5B48D',
    leather: '#006E73', enamel: '#A3461A', metal: 'gold',
  },
  ruby: {
    background: '#0A080A', paper: '#1A161A', text: '#F9F0F1', muted: '#BFAFB3',
    accent: '#FF9FB0', accentSoft: '#2F262C', border: '#473A42', ornament: '#F2B9A1',
    selected: '#42313A', warning: '#F5B296',
    leather: '#2A2328', enamel: '#B3173C', metal: 'copper',
  },
  mauve: {
    background: '#120F1A', paper: '#1F1A2C', text: '#F3EFFA', muted: '#BBB1CC',
    accent: '#CDBBF0', accentSoft: '#352D49', border: '#4F4468', ornament: '#DCE4EC',
    selected: '#473C60', warning: '#F0B28D',
    leather: '#625080', enamel: '#8C3F78', metal: 'silver',
  },
  forest: {
    background: '#0A120C', paper: '#152117', text: '#F1F4E6', muted: '#B4C3A6',
    accent: '#C5DB8C', accentSoft: '#293A24', border: '#435A38', ornament: '#F2B9A1',
    selected: '#3A5030', warning: '#F0B08A',
    leather: '#3E5427', enamel: '#8A4F14', metal: 'copper',
  },
  dunes: {
    background: '#0D0F27', paper: '#191C40', text: '#F8F1E4', muted: '#BDB7CE',
    accent: '#F2BFA6', accentSoft: '#2E3063', border: '#474A85', ornament: '#DCE4EC',
    selected: '#3D4080', warning: '#F1B38B',
    leather: '#85503F', enamel: '#3D42A6', metal: 'silver',
  },
} as const satisfies Record<string, ThemeSeed>;

export const readerThemes = {
  light: neutralLight,
  dark: neutralDark,
  ...Object.fromEntries(Object.entries(themeSeeds).map(([id, seed]) => [id, boundIn(fromSeed(seed), seed)])) as Record<keyof typeof themeSeeds, ReaderPalette>,
};


export type ReaderThemeId = keyof typeof readerThemes;
export type ReaderAppearance = 'system' | ReaderThemeId;

export const readerThemeOptions = [
  { id: 'system', get label() { return t('themes.system'); }, dark: false },
  { id: 'light', get label() { return t('themes.light'); }, dark: false },
  { id: 'dark', get label() { return t('themes.dark'); }, dark: true },
  { id: 'glacier', get label() { return t('themes.glacier'); }, dark: false },
  { id: 'apricot', get label() { return t('themes.apricot'); }, dark: false },
  { id: 'lavender', get label() { return t('themes.lavender'); }, dark: false },
  { id: 'mint', get label() { return t('themes.mint'); }, dark: false },
  { id: 'rose', get label() { return t('themes.rose'); }, dark: false },
  { id: 'porcelain', get label() { return t('themes.porcelain'); }, dark: false },
  { id: 'dates', get label() { return t('themes.dates'); }, dark: false },
  { id: 'coralMint', get label() { return t('themes.coralMint'); }, dark: false },
  { id: 'cloud', get label() { return t('themes.cloud'); }, dark: false },
  { id: 'olive', get label() { return t('themes.olive'); }, dark: false },
  { id: 'marble', get label() { return t('themes.marble'); }, dark: false },
  { id: 'manuscript', get label() { return t('themes.manuscript'); }, dark: false },
  { id: 'sea', get label() { return t('themes.sea'); }, dark: false },
  { id: 'sand', get label() { return t('themes.sand'); }, dark: false },
  { id: 'purple', get label() { return t('themes.purple'); }, dark: false },
  { id: 'almond', get label() { return t('themes.almond'); }, dark: false },
  { id: 'cedar', get label() { return t('themes.cedar'); }, dark: false },
  { id: 'emerald', get label() { return t('themes.emerald'); }, dark: true },
  { id: 'garnet', get label() { return t('themes.garnet'); }, dark: true },
  { id: 'midnight', get label() { return t('themes.midnight'); }, dark: true },
  { id: 'andalus', get label() { return t('themes.andalus'); }, dark: true },
  { id: 'aurora', get label() { return t('themes.aurora'); }, dark: true },
  { id: 'copper', get label() { return t('themes.copper'); }, dark: true },
  { id: 'turquoise', get label() { return t('themes.turquoise'); }, dark: true },
  { id: 'lapis', get label() { return t('themes.lapis'); }, dark: true },
  { id: 'pearl', get label() { return t('themes.pearl'); }, dark: true },
  { id: 'ruby', get label() { return t('themes.ruby'); }, dark: true },
  { id: 'coralMintNight', get label() { return t('themes.coralMintNight'); }, dark: true },
  { id: 'forest', get label() { return t('themes.forest'); }, dark: true },
  { id: 'mauve', get label() { return t('themes.mauve'); }, dark: true },
  { id: 'glacierNight', get label() { return t('themes.glacierNight'); }, dark: true },
  { id: 'dunes', get label() { return t('themes.dunes'); }, dark: true },
  { id: 'amber', get label() { return t('themes.amber'); }, dark: true },
  { id: 'silver', get label() { return t('themes.silver'); }, dark: true },
] as const satisfies readonly { id: ReaderAppearance; label: string; dark: boolean }[];

export function isReaderAppearance(value: unknown): value is ReaderAppearance {
  return value === 'system' || (typeof value === 'string' && Object.hasOwn(readerThemes, value));
}

/** How the app is drawn, apart from its colours: with the arches of the Maghrib, or as a gilded leather binding. */
export const appDesigns = ['gilding', 'arches'] as const;
export type AppDesign = typeof appDesigns[number];
export const isAppDesign = (value: unknown): value is AppDesign => (appDesigns as readonly unknown[]).includes(value);

export function resolveReaderTheme(appearance: ReaderAppearance, systemTheme: string | null | undefined, design: AppDesign = 'arches') {
  const id = appearance === 'system' ? (systemTheme === 'dark' ? 'dark' : 'light') : appearance;
  return { palette: design === 'gilding' ? gildedPalette(readerThemes[id]) : readerThemes[id], dark: readerThemeOptions.some((option) => option.id === id && option.dark) };
}

export const READER_FONT_MIN = 24;
export const READER_FONT_MAX = 48;
export const READER_FONT_DEFAULT = 32;
