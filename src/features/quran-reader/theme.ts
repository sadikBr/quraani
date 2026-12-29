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

const themeSeeds = {
  sand: {
    background: '#F8EBD4', paper: '#FAF3E8', text: '#372010', muted: '#6D5545',
    accent: '#73471A', accentSoft: '#EED8B1', border: '#E0C79C', ornament: '#7E5016',
    selected: '#EDD09C', warning: '#A3382B',
    leather: '#73471A', enamel: '#04686B', metal: 'gold',
  },
  rose: {
    background: '#FCECEE', paper: '#FEF6F7', text: '#391D23', muted: '#6F5258',
    accent: '#831335', accentSoft: '#F4D6DA', border: '#E7C4C9', ornament: '#99482B',
    selected: '#F5CCD2', warning: '#A3382B',
    leather: '#831335', enamel: '#1E5A38', metal: 'copper',
  },
  olive: {
    background: '#EFF2DB', paper: '#F6F8EC', text: '#242A0F', muted: '#585E45',
    accent: '#45501D', accentSoft: '#DDE1BA', border: '#CDD1A5', ornament: '#7E5016',
    selected: '#D7DCA7', warning: '#A3382B',
    leather: '#45501D', enamel: '#7D2322', metal: 'gold',
  },
  sea: {
    background: '#E5F5F4', paper: '#F2FAFA', text: '#012D2F', muted: '#3F6264',
    accent: '#005C5A', accentSoft: '#C6E6E5', border: '#B3D7D6', ornament: '#4F5D6E',
    selected: '#B7E2E1', warning: '#A3382B',
    leather: '#005C5A', enamel: '#194D8A', metal: 'silver',
  },
  lavender: {
    background: '#F3EDFA', paper: '#F9F6FC', text: '#2A2139', muted: '#5E566E',
    accent: '#552D88', accentSoft: '#E3D9F1', border: '#D3C8E3', ornament: '#4F5D6E',
    selected: '#DED0F1', warning: '#A3382B',
    leather: '#552D88', enamel: '#96306C', metal: 'silver',
  },
  porcelain: {
    background: '#F7FBFE', paper: '#FDFDFE', text: '#12283B', muted: '#485E70',
    accent: '#1E5A86', accentSoft: '#DEEAF3', border: '#CCDAE4', ornament: '#7E5016',
    selected: '#D4E4F0', warning: '#A3382B',
    leather: '#1E5A86', enamel: '#193583', metal: 'gold',
  },
  apricot: {
    background: '#FFEAD9', paper: '#FEF4EB', text: '#391F13', muted: '#6E5448',
    accent: '#004447', accentSoft: '#F8D5B7', border: '#EBC4A2', ornament: '#7E5016',
    selected: '#FBCBA3', warning: '#A3382B',
    leather: '#004447', enamel: '#B45018', metal: 'gold',
  },
  manuscript: {
    background: '#F7EEDA', paper: '#FAF5EB', text: '#20243C', muted: '#545972',
    accent: '#2B3077', accentSoft: '#EBDBB8', border: '#DDCAA3', ornament: '#7E5016',
    selected: '#EAD3A5', warning: '#A3382B',
    leather: '#2B3077', enamel: '#8B1C2A', metal: 'gold',
  },
  marble: {
    background: '#F1F3F4', paper: '#F9FAFB', text: '#21272E', muted: '#535C65',
    accent: '#9C1A20', accentSoft: '#D9E2E8', border: '#C8D2D9', ornament: '#4F5D6E',
    selected: '#D0DCE4', warning: '#A3382B',
    leather: '#9C1A20', enamel: '#2E3339', metal: 'silver',
  },
  glacier: {
    background: '#E9F4FB', paper: '#F5FAFE', text: '#14283C', muted: '#4A5D71',
    accent: '#073E93', accentSoft: '#CEE3F2', border: '#BBD3E4', ornament: '#4F5D6E',
    selected: '#C1DEF1', warning: '#A3382B',
    leather: '#073E93', enamel: '#036E8B', metal: 'silver',
  },
  coralMint: {
    background: '#FEF5D2', paper: '#FFFCF1', text: '#3A1E19', muted: '#70534E',
    accent: '#973008', accentSoft: '#EEE3B9', border: '#DFD2A3', ornament: '#7E5016',
    selected: '#EBDCA3', warning: '#A3382B',
    leather: '#973008', enamel: '#5A2D83', metal: 'gold',
  },
  mint: {
    background: '#EAF6ED', paper: '#F5FCF7', text: '#122D1D', muted: '#496251',
    accent: '#175F2F', accentSoft: '#CFE8D6', border: '#BDD8C5', ornament: '#7E5016',
    selected: '#C3E3CD', warning: '#A3382B',
    leather: '#175F2F', enamel: '#8F520D', metal: 'gold',
  },
  dates: {
    background: '#FCF7F1', paper: '#FFFDFB', text: '#391F13', muted: '#6E5448',
    accent: '#3F2316', accentSoft: '#EFE4D5', border: '#E0D3C3', ornament: '#99482B',
    selected: '#EBDDC9', warning: '#A3382B',
    leather: '#3F2316', enamel: '#8D4D27', metal: 'copper',
  },
  almond: {
    background: '#FEECEC', paper: '#FFF6F5', text: '#152D1A', muted: '#4B614F',
    accent: '#3F5A4A', accentSoft: '#F7D5D5', border: '#E9C4C4', ornament: '#99482B',
    selected: '#F8CCCC', warning: '#A3382B',
    leather: '#3F5A4A', enamel: '#9A3353', metal: 'copper',
  },
  cloud: {
    background: '#E7ECF0', paper: '#F0F3F5', text: '#14283C', muted: '#495C70',
    accent: '#3C4959', accentSoft: '#CFDAE6', border: '#BECAD8', ornament: '#4F5D6E',
    selected: '#C6D4E4', warning: '#A3382B',
    leather: '#3C4959', enamel: '#225B90', metal: 'silver',
  },
  purple: {
    background: '#F7EDF6', paper: '#FBF6FB', text: '#321E33', muted: '#675367',
    accent: '#601960', accentSoft: '#EBD8E9', border: '#DDC6DA', ornament: '#7E5016',
    selected: '#E9CFE6', warning: '#A3382B',
    leather: '#601960', enamel: '#00563C', metal: 'gold',
  },
  cedar: {
    background: '#F3F1E2', paper: '#F9F8F0', text: '#0D2D21', muted: '#466255',
    accent: '#144130', accentSoft: '#E4DFC3', border: '#D5CFAF', ornament: '#7E5016',
    selected: '#E0D8B3', warning: '#A3382B',
    leather: '#144130', enamel: '#861C2C', metal: 'gold',
  },
  ivory: {
    background: '#FDFBF6', paper: '#FEFDFB', text: '#36210E', muted: '#6C5644',
    accent: '#6E4927', accentSoft: '#EEE8DB', border: '#DED8C9', ornament: '#7E5016',
    selected: '#E9E2D0', warning: '#A3382B',
    leather: '#EBDCBF', enamel: '#03563A', metal: 'gold',
  },
  ink: {
    background: '#F0E5D3', paper: '#F2EDE4', text: '#36210E', muted: '#685241',
    accent: '#221D19', accentSoft: '#E5D1B3', border: '#D7C19F', ornament: '#7E5016',
    selected: '#E4CAA1', warning: '#A3382B',
    leather: '#221D19', enamel: '#AA2D18', metal: 'gold',
  },
  jujube: {
    background: '#F9F2E2', paper: '#FDF9F2', text: '#3A1D1D', muted: '#705251',
    accent: '#5D131E', accentSoft: '#EDDFC3', border: '#DECEAF', ornament: '#7E5016',
    selected: '#EAD8B2', warning: '#A3382B',
    leather: '#5D131E', enamel: '#204569', metal: 'gold',
  },
  emerald: {
    background: '#041C14', paper: '#082D21', text: '#F6F4EB', muted: '#A9C1B7',
    accent: '#E5D183', accentSoft: '#004130', border: '#175844', ornament: '#F2CD70',
    selected: '#05523D', warning: '#F2B18C',
    leather: '#035C3D', enamel: '#007346', metal: 'gold',
  },
  garnet: {
    background: '#23090D', paper: '#381319', text: '#FBF0F1', muted: '#CDB3B5',
    accent: '#FBAFBA', accentSoft: '#531C26', border: '#6D303A', ornament: '#F2CD70',
    selected: '#672732', warning: '#F2B18C',
    leather: '#760F29', enamel: '#B41B39', metal: 'gold',
  },
  midnight: {
    background: '#0B1125', paper: '#161F3B', text: '#EFF4FC', muted: '#B2BACF',
    accent: '#ACC5F2', accentSoft: '#212F59', border: '#334473', ornament: '#DCE4EC',
    selected: '#2C3C6E', warning: '#F2B18C',
    leather: '#1D3363', enamel: '#305CB1', metal: 'silver',
  },
  andalus: {
    background: '#091D2E', paper: '#102D44', text: '#FBF1EC', muted: '#ABBDCD',
    accent: '#FBBA96', accentSoft: '#103F61', border: '#23557C', ornament: '#F2CD70',
    selected: '#184E76', warning: '#F2B18C',
    leather: '#903517', enamel: '#006758', metal: 'gold',
  },
  aurora: {
    background: '#140D29', paper: '#221940', text: '#ECF6F2', muted: '#BAB7CD',
    accent: '#8AE7C7', accentSoft: '#34255E', border: '#493979', ornament: '#DCE4EC',
    selected: '#423174', warning: '#F2B18C',
    leather: '#472B87', enamel: '#017558', metal: 'silver',
  },
  copper: {
    background: '#1E120D', paper: '#2F1F18', text: '#FBF1ED', muted: '#CCB5AC',
    accent: '#F4B79C', accentSoft: '#482C21', border: '#604034', ornament: '#F2B9A1',
    selected: '#5A392C', warning: '#F2B18C',
    leather: '#5C2F21', enamel: '#256A63', metal: 'copper',
  },
  turquoise: {
    background: '#1C130C', paper: '#2D2017', text: '#EBF6F6', muted: '#CBB6A9',
    accent: '#90E2E1', accentSoft: '#452E1F', border: '#5D4231', ornament: '#F2CD70',
    selected: '#563B29', warning: '#F2B18C',
    leather: '#016569', enamel: '#9F440F', metal: 'gold',
  },
  lapis: {
    background: '#080C27', paper: '#12193E', text: '#F0F3FC', muted: '#B3BACE',
    accent: '#B0C2F9', accentSoft: '#1E275E', border: '#303C7A', ornament: '#F2CD70',
    selected: '#293475', warning: '#F2B18C',
    leather: '#182F9A', enamel: '#036E77', metal: 'gold',
  },
  pearl: {
    background: '#021A1F', paper: '#062931', text: '#EBF6F7', muted: '#A6C0C7',
    accent: '#A3DDE4', accentSoft: '#023D48', border: '#105361', ornament: '#F2B9A1',
    selected: '#014C5A', warning: '#F2B18C',
    leather: '#0E4451', enamel: '#9C3D5D', metal: 'copper',
  },
  ruby: {
    background: '#0F0C0E', paper: '#1E1A1C', text: '#FBF0F1', muted: '#CAB3BD',
    accent: '#F8ACB7', accentSoft: '#33272D', border: '#493B41', ornament: '#F2B9A1',
    selected: '#43353B', warning: '#F2B18C',
    leather: '#261F22', enamel: '#A1012C', metal: 'copper',
  },
  coralMintNight: {
    background: '#1D0B23', paper: '#2F1637', text: '#FBF1EC', muted: '#C3B5C7',
    accent: '#FDB48C', accentSoft: '#462051', border: '#5E346A', ornament: '#F2B9A1',
    selected: '#582C65', warning: '#F2B18C',
    leather: '#781D59', enamel: '#AF4803', metal: 'copper',
  },
  forest: {
    background: '#0E160E', paper: '#19261A', text: '#F2F5EC', muted: '#AFC0AF',
    accent: '#CAD99E', accentSoft: '#243924', border: '#374F37', ornament: '#F2B9A1',
    selected: '#2F4830', warning: '#F2B18C',
    leather: '#344625', enamel: '#8A560C', metal: 'copper',
  },
  mauve: {
    background: '#19151E', paper: '#28232F', text: '#F5F2FA', muted: '#BFB6CA',
    accent: '#D2C3E5', accentSoft: '#3B3247', border: '#51465F', ornament: '#DCE4EC',
    selected: '#4A3F58', warning: '#F2B18C',
    leather: '#614B6E', enamel: '#923768', metal: 'silver',
  },
  glacierNight: {
    background: '#061B2A', paper: '#0D2B3F', text: '#ECF5FA', muted: '#AABDCD',
    accent: '#A2DAF6', accentSoft: '#0B3D5C', border: '#1F5376', ornament: '#DCE4EC',
    selected: '#134C71', warning: '#F2B18C',
    leather: '#0A5C81', enamel: '#0F3A90', metal: 'silver',
  },
  dunes: {
    background: '#0D1028', paper: '#191D3E', text: '#FBF1EC', muted: '#B5B9CE',
    accent: '#EDC8B4', accentSoft: '#262C5D', border: '#384078', ornament: '#DCE4EC',
    selected: '#323973', warning: '#F2B18C',
    leather: '#744B3B', enamel: '#3D429D', metal: 'silver',
  },
  amber: {
    background: '#151307', paper: '#242111', text: '#F7F3EB', muted: '#BFBBA6',
    accent: '#F5CB70', accentSoft: '#373215', border: '#4C4727', ornament: '#F2CD70',
    selected: '#46401E', warning: '#F2B18C',
    leather: '#4F4D0C', enamel: '#985602', metal: 'gold',
  },
  silver: {
    background: '#101317', paper: '#1D2127', text: '#EDF5FB', muted: '#AEBCCE',
    accent: '#C1D4E4', accentSoft: '#29323F', border: '#3C4756', ornament: '#DCE4EC',
    selected: '#354150', warning: '#F2B18C',
    leather: '#2F363D', enamel: '#466175', metal: 'silver',
  },
  saffron: {
    background: '#1E0D1A', paper: '#30182B', text: '#F9F2EB', muted: '#C7B4C2',
    accent: '#FCC687', accentSoft: '#482441', border: '#613758', ornament: '#F2CD70',
    selected: '#5B2F52', warning: '#F2B18C',
    leather: '#8F4E00', enamel: '#652777', metal: 'gold',
  },
  fig: {
    background: '#10140B', paper: '#1D2316', text: '#F1F5ED', muted: '#B5BFAA',
    accent: '#C0DCA5', accentSoft: '#2B361E', border: '#3F4B30', ornament: '#F2CD70',
    selected: '#384529', warning: '#F2B18C',
    leather: '#511F48', enamel: '#4B682A', metal: 'gold',
  },
  kohl: {
    background: '#090B11', paper: '#151921', text: '#FBF1ED', muted: '#B2BACF',
    accent: '#F4BCA9', accentSoft: '#222839', border: '#353D50', ornament: '#F2B9A1',
    selected: '#2E364A', warning: '#F2B18C',
    leather: '#1C2A43', enamel: '#984929', metal: 'copper',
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
  { id: 'manuscript', get label() { return t('themes.manuscript'); }, dark: false },
  { id: 'apricot', get label() { return t('themes.apricot'); }, dark: false },
  { id: 'rose', get label() { return t('themes.rose'); }, dark: false },
  { id: 'glacier', get label() { return t('themes.glacier'); }, dark: false },
  { id: 'mint', get label() { return t('themes.mint'); }, dark: false },
  { id: 'jujube', get label() { return t('themes.jujube'); }, dark: false },
  { id: 'lavender', get label() { return t('themes.lavender'); }, dark: false },
  { id: 'dates', get label() { return t('themes.dates'); }, dark: false },
  { id: 'sea', get label() { return t('themes.sea'); }, dark: false },
  { id: 'coralMint', get label() { return t('themes.coralMint'); }, dark: false },
  { id: 'cloud', get label() { return t('themes.cloud'); }, dark: false },
  { id: 'olive', get label() { return t('themes.olive'); }, dark: false },
  { id: 'marble', get label() { return t('themes.marble'); }, dark: false },
  { id: 'porcelain', get label() { return t('themes.porcelain'); }, dark: false },
  { id: 'sand', get label() { return t('themes.sand'); }, dark: false },
  { id: 'purple', get label() { return t('themes.purple'); }, dark: false },
  { id: 'almond', get label() { return t('themes.almond'); }, dark: false },
  { id: 'cedar', get label() { return t('themes.cedar'); }, dark: false },
  { id: 'ink', get label() { return t('themes.ink'); }, dark: false },
  { id: 'dark', get label() { return t('themes.dark'); }, dark: true },
  { id: 'emerald', get label() { return t('themes.emerald'); }, dark: true },
  { id: 'garnet', get label() { return t('themes.garnet'); }, dark: true },
  { id: 'midnight', get label() { return t('themes.midnight'); }, dark: true },
  { id: 'saffron', get label() { return t('themes.saffron'); }, dark: true },
  { id: 'aurora', get label() { return t('themes.aurora'); }, dark: true },
  { id: 'copper', get label() { return t('themes.copper'); }, dark: true },
  { id: 'turquoise', get label() { return t('themes.turquoise'); }, dark: true },
  { id: 'lapis', get label() { return t('themes.lapis'); }, dark: true },
  { id: 'ruby', get label() { return t('themes.ruby'); }, dark: true },
  { id: 'andalus', get label() { return t('themes.andalus'); }, dark: true },
  { id: 'fig', get label() { return t('themes.fig'); }, dark: true },
  { id: 'pearl', get label() { return t('themes.pearl'); }, dark: true },
  { id: 'coralMintNight', get label() { return t('themes.coralMintNight'); }, dark: true },
  { id: 'forest', get label() { return t('themes.forest'); }, dark: true },
  { id: 'glacierNight', get label() { return t('themes.glacierNight'); }, dark: true },
  { id: 'kohl', get label() { return t('themes.kohl'); }, dark: true },
  { id: 'mauve', get label() { return t('themes.mauve'); }, dark: true },
  { id: 'amber', get label() { return t('themes.amber'); }, dark: true },
  { id: 'dunes', get label() { return t('themes.dunes'); }, dark: true },
  { id: 'silver', get label() { return t('themes.silver'); }, dark: true },
] as const satisfies readonly { id: ReaderAppearance; label: string; dark: boolean }[];

export function isReaderAppearance(value: unknown): value is ReaderAppearance {
  return value === 'system' || (typeof value === 'string' && Object.hasOwn(readerThemes, value));
}

/** How the app is drawn, apart from its colours: with the arches of the Maghrib, or as a gilded leather binding. */
export const appDesigns = ['gilding', 'arches'] as const;
export type AppDesign = typeof appDesigns[number];
export const isAppDesign = (value: unknown): value is AppDesign => (appDesigns as readonly unknown[]).includes(value);

/** What the gilding design's patterns are laid in: what each theme was made with, or one metal in them all. */
export const metalChoices = ['theme', ...metals] as const;
export type MetalChoice = typeof metalChoices[number];
export const isMetalChoice = (value: unknown): value is MetalChoice => (metalChoices as readonly unknown[]).includes(value);

/** The themes the app moves between when it follows the device: one for its light setting, one for its dark. */
export interface AutoThemes { light: ReaderThemeId; dark: ReaderThemeId }
export const defaultAutoThemes: AutoThemes = { light: 'light', dark: 'dark' };
export const isDarkTheme = (id: ReaderThemeId) => readerThemeOptions.some((option) => option.id === id && option.dark);
/** The theme shown for what was chosen. */
export const shownTheme = (appearance: ReaderAppearance, systemTheme: string | null | undefined, auto: AutoThemes): ReaderThemeId => appearance === 'system' ? auto[systemTheme === 'dark' ? 'dark' : 'light'] : appearance;

export function resolveReaderTheme(appearance: ReaderAppearance, systemTheme: string | null | undefined, design: AppDesign = 'arches', metal: MetalChoice = 'theme', auto: AutoThemes = defaultAutoThemes) {
  const id = shownTheme(appearance, systemTheme, auto);
  return { palette: design === 'gilding' ? gildedPalette(readerThemes[id], metal === 'theme' ? undefined : metal) : readerThemes[id], dark: isDarkTheme(id) };
}

export const READER_FONT_MIN = 24;
export const READER_FONT_MAX = 48;
export const READER_FONT_DEFAULT = 32;
