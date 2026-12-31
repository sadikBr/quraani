import { memo, useState } from 'react';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { Line } from '@/components/gilding/lines';
import { customPalette, isDarkTheme, readerThemeOptions, readerThemes, shownTheme, type AutoThemes, type MetalChoice, type ReaderAppearance, type ReaderPalette, type ReaderThemeId, type ThemeId } from '../../theme';
import { MAX_CUSTOM_THEMES, type CustomTheme } from '../../custom-theme';
import { readerLayout, withAlpha } from '../../design';
import { gild } from '../../gilding';
import { ReaderIcon } from '../ui/reader-icon';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { t } from '@/i18n';
import { Stone } from '@/components/gilding/metal';
import { stoneOf } from './colour-rail';
import { SwitchLine } from './settings-ui';
import { WordChoice } from '../ui/library-chrome';
import { MadeCard, ThemeCard } from './theme-card';

interface Props {
  appearance: ReaderAppearance;
  /** The two themes it moves between when it follows the device. */
  auto: AutoThemes;
  /** What the patterns are laid in. */
  metal: MetalChoice;
  /** Those the user made. */
  themes: readonly CustomTheme[];
  onChange: (changes: { appearance?: ReaderAppearance; auto?: AutoThemes }) => void;
  palette: ReaderPalette;
}

const GAP = 8;
/** Between a card and the outside of the ring round the chosen one. */
const RING = 5;
type Shade = keyof AutoThemes;
const SHADES: readonly { value: Shade; label: string }[] = [{ value: 'light', get label() { return t('settings.appearance.lightShades'); } }, { value: 'dark', get label() { return t('settings.appearance.darkShades'); } }];
/** What a theme's patterns are laid in: its own metal, or the one chosen for them all. */
const metalOf = (id: ReaderThemeId, metal: MetalChoice) => metal === 'theme' ? gild(readerThemes[id]).metal : metal;
const nameOf = (id: ThemeId, themes: readonly CustomTheme[]) => (readerThemeOptions.find((option) => option.id === id)?.label ?? themes.find((theme) => theme.id === id)?.name) || t('themes.mine.nameLabel');
/** A theme's card: the app's own are pictures, the user's are drawn in their colours. */
function Card({ id, theme, metal, width }: { id: ThemeId; theme?: CustomTheme; metal: MetalChoice; width: number }) {
  return theme ? <MadeCard width={width} palette={customPalette(theme)} metal={metal === 'theme' ? undefined : metal} /> : <ThemeCard width={width} id={id as ReaderThemeId} metal={metalOf(id as ReaderThemeId, metal)} />;
}

/**
 * The themes, as a gallery: each one painted in its own colours, so a theme is seen before it is
 * chosen; the light ones under one word, the dark under the other, opened where the theme shown is.
 * Under them, following the device: then a theme is chosen under each word, one for its light
 * setting and one for its dark; and making one's own.
 */
export function ReaderThemePicker({ appearance, auto, metal, themes, onChange, palette: p }: Props) {
  const { width } = useWindowDimensions(), scheme = useColorScheme();
  const inner = Math.min(width, readerLayout.maxWidth) - 32;
  const columns = inner >= 600 ? 6 : inner >= 440 ? 4 : 3;
  const tile = Math.floor((inner - GAP * (columns - 1)) / columns);
  const system = appearance === 'system', shown = shownTheme(appearance, scheme, auto);
  const [shade, setShade] = useState<Shade>(() => isDarkTheme(shown, themes) ? 'dark' : 'light');
  const mine = themes.filter((theme) => isDarkTheme(theme.id, themes) === (shade === 'dark')), full = themes.length >= MAX_CUSTOM_THEMES;
  const chosen = system ? auto[shade] : appearance;
  const tileProps = { width: tile, metal, ring: p.ornament, ink: p.foreground, muted: p.mutedForeground };
  const choose = (id: ThemeId) => onChange(system ? { auto: { ...auto, [shade]: id } } : { appearance: id });
  // It starts from the theme in use, and leaves the one it is showing.
  const follow = () => onChange(system ? { appearance: shown } : { appearance: 'system', auto: { ...auto, [isDarkTheme(shown, themes) ? 'dark' : 'light']: shown } });
  return <View style={{ gap: 14 }}>
    <View style={styles.head}>
      <Text accessibilityRole="header" style={{ color: p.foreground, fontSize: 20, lineHeight: 34, fontFamily: 'ReaderNaskhBold' }}>{t('settings.appearance.title')}</Text>
      <WordChoice label={t('settings.appearance.label')} value={shade} onChange={setShade} options={SHADES} size={17} palette={p} />
    </View>
    <View accessibilityRole="radiogroup" accessibilityLabel={t(shade === 'dark' ? 'settings.appearance.darkShades' : 'settings.appearance.lightShades')} style={[styles.grid, { columnGap: GAP }]}>
      {mine.map((theme) => <ThemeTile key={theme.id} id={theme.id} theme={theme} label={theme.name} selected={chosen === theme.id} {...tileProps} onChange={choose} />)}
      {readerThemeOptions.map(option => option.id === 'system' || option.dark !== (shade === 'dark') ? null
        : <ThemeTile key={option.id} id={option.id} label={option.label} selected={chosen === option.id} {...tileProps} onChange={choose} />)}
    </View>
    <View>
      <SwitchLine title={t('themes.system')} detail={system ? t('settings.appearance.systemThemes', { light: nameOf(auto.light, themes), dark: nameOf(auto.dark, themes) }) : t('settings.appearance.systemDetail')} checked={system} onChange={follow}
        leading={<DeviceCard light={auto.light} dark={auto.dark} themes={themes} metal={metal} palette={p} />} palette={p} />
      <Line title={t('themes.mine.make')} detail={full ? t('themes.mine.full') : t('themes.mine.makeDetail')} lines={3} disabled={full} onPress={() => router.push('/my-theme')} leading={<Stones />} last palette={p} />
    </View>
  </View>;
}

/** A theme as «اليوم» looks in it, its name under it; the chosen one ringed and named in bold. */
const ThemeTile = memo(function ThemeTile({ id, theme, label, width: w, selected, ring, ink, muted, metal, onChange }: {
  metal: MetalChoice; id: ThemeId; /** One the user made. */ theme?: CustomTheme; label: string; width: number; selected: boolean; ring: string; ink: string; muted: string; onChange: (id: ThemeId) => void;
}) {
  const tile = <Pressable accessibilityRole="radio" accessibilityLabel={label} accessibilityHint={t('settings.appearance.themeHint')}
    accessibilityState={{ checked: selected }} aria-checked={selected} onPress={() => onChange(id)}
    style={({ pressed }) => [styles.theme, { width: w, transform: [{ scale: pressed ? 0.97 : 1 }] }]}>
    <View style={[styles.ring, { borderColor: selected ? ring : 'transparent' }]}>
      <View style={[styles.card, { borderColor: withAlpha(ink, 0.2) }]}><Card width={w - 2 * (RING + 1)} id={id} theme={theme} metal={metal} /></View>
    </View>
    <Text numberOfLines={2} style={{ color: selected ? ink : muted, fontSize: 14, lineHeight: 20, fontWeight: selected ? '700' : '500', textAlign: 'center' }}>{label}</Text>
  </Pressable>;
  if (!theme) return tile;
  return <View style={{ alignItems: 'center' }}>
    {tile}
    <Pressable accessibilityRole="button" accessibilityLabel={t('themes.mine.editLabel', { name: label })} onPress={() => router.push(`/my-theme?id=${theme.id}`)} hitSlop={{ bottom: 6, left: 16, right: 16 }} style={({ pressed }) => [styles.edit, { opacity: pressed ? 0.6 : 1 }]}>
      <ReaderIcon name="pencil" color={ring} size={14} /><Text style={{ color: ring, fontSize: 14, lineHeight: 22, fontWeight: '600' }}>{t('themes.mine.edit')}</Text>
    </Pressable>
  </View>;
});

/** Following the device: one card, half in its light theme and half in its dark. */
function DeviceCard({ light, dark, themes, metal, palette: p }: { light: ThemeId; dark: ThemeId; themes: readonly CustomTheme[]; metal: MetalChoice; palette: ReaderPalette }) {
  const w = 40, made = (id: ThemeId) => themes.find((theme) => theme.id === id);
  return <View style={[styles.device, { borderColor: withAlpha(p.ornament, 0.7) }]}>
    <Card width={w} id={light} theme={made(light)} metal={metal} />
    <View style={styles.night}><Card width={w} id={dark} theme={made(dark)} metal={metal} /></View>
  </View>;
}
/** Colours to make a theme of: three stones, as wide together as the card over them. */
function Stones() {
  return <View pointerEvents="none" aria-hidden style={styles.stones}>{(['#B3123E', '#0B7A4B', '#1F46C8'] as const).map((color, i) => <Stone key={color} size={21} enamel={stoneOf(color)} style={{ position: 'absolute', left: [10.5, 0, 21][i], top: [0, 17, 17][i] }} />)}</View>;
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 14 },
  theme: { alignItems: 'center', gap: 5 },
  ring: { padding: RING - 2, borderWidth: 2, borderRadius: 13 },
  // The picture's own corners are cut to these: nothing is clipped, which costs as the page scrolls.
  card: { borderWidth: 1, borderRadius: 9 },
  edit: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 28 },
  stones: { width: 42, height: 40, direction: 'ltr' },
  device: { borderWidth: 1, borderRadius: 4, direction: 'ltr' },
  night: { position: 'absolute', left: 0, top: 0, bottom: 0, width: '50%', overflow: 'hidden' },
});
