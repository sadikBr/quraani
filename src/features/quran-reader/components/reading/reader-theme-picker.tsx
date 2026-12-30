import { memo, useState } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { SwitchMark, Tabs } from '@/components/ui';
import { Row, RowGroup } from '@/components/craft/page';
import { isDarkTheme, readerThemeOptions, readerThemes, shownTheme, type AutoThemes, type MetalChoice, type ReaderAppearance, type ReaderPalette, type ReaderThemeId } from '../../theme';
import { readerLayout, withAlpha } from '../../design';
import { gild } from '../../gilding';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { t } from '@/i18n';
import { ThemeCard } from './theme-card';

interface Props {
  appearance: ReaderAppearance;
  /** The two themes it moves between when it follows the device. */
  auto: AutoThemes;
  /** What the patterns are laid in. */
  metal: MetalChoice;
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
const nameOf = (id: ReaderThemeId) => readerThemeOptions.find((option) => option.id === id)!.label;

/**
 * The themes, as a gallery: each one painted in its own colours, so a theme is seen before it is
 * chosen; the light ones under one tab, the dark under the other, opened where the theme shown is.
 * Above them, following the device: then a theme is chosen under each tab, one for its light
 * setting and one for its dark.
 */
export function ReaderThemePicker({ appearance, auto, metal, onChange, palette: p }: Props) {
  const { width } = useWindowDimensions(), scheme = useColorScheme();
  const inner = Math.min(width, readerLayout.maxWidth) - 32;
  const columns = inner >= 600 ? 6 : inner >= 440 ? 4 : 3;
  const tile = Math.floor((inner - GAP * (columns - 1)) / columns);
  const system = appearance === 'system', shown = shownTheme(appearance, scheme, auto);
  const [shade, setShade] = useState<Shade>(() => isDarkTheme(shown) ? 'dark' : 'light');
  const choose = (id: ReaderThemeId) => onChange(system ? { auto: { ...auto, [shade]: id } } : { appearance: id });
  // It starts from the theme in use, and leaves the one it is showing.
  const follow = () => onChange(system ? { appearance: shown } : { appearance: 'system', auto: { ...auto, [isDarkTheme(shown) ? 'dark' : 'light']: shown } });
  return <View style={{ gap: 18 }}>
    <RowGroup palette={p}>
      <Row title={t('themes.system')} detail={system ? t('settings.appearance.systemThemes', { light: nameOf(auto.light), dark: nameOf(auto.dark) }) : t('settings.appearance.systemDetail')} label={t('themes.system')} role="switch" selected={system} onPress={follow}
        leading={<DeviceCard light={auto.light} dark={auto.dark} metal={metal} palette={p} />} trailing={<SwitchMark checked={system} palette={p} />} palette={p} />
    </RowGroup>
    <Tabs label={t('settings.appearance.label')} value={shade} onChange={setShade} options={SHADES} palette={p} />
    <View accessibilityRole="radiogroup" accessibilityLabel={t(shade === 'dark' ? 'settings.appearance.darkShades' : 'settings.appearance.lightShades')} style={[styles.grid, { columnGap: GAP }]}>
      {readerThemeOptions.map(option => option.id === 'system' || option.dark !== (shade === 'dark') ? null
        : <ThemeTile key={option.id} id={option.id} label={option.label} width={tile} selected={(system ? auto[shade] : appearance) === option.id} metal={metal} ring={p.ornament} ink={p.foreground} muted={p.mutedForeground}
          onChange={choose} />)}
    </View>
  </View>;
}

/** A theme as «اليوم» looks in it, its name under it; the chosen one ringed and named in bold. */
const ThemeTile = memo(function ThemeTile({ id, label, width: w, selected, ring, ink, muted, metal, onChange }: {
  metal: MetalChoice; id: ReaderThemeId; label: string; width: number; selected: boolean; ring: string; ink: string; muted: string; onChange: (id: ReaderThemeId) => void;
}) {
  return <Pressable accessibilityRole="radio" accessibilityLabel={label} accessibilityHint={t('settings.appearance.themeHint')}
    accessibilityState={{ checked: selected }} aria-checked={selected} onPress={() => onChange(id)}
    style={({ pressed }) => [styles.theme, { width: w, transform: [{ scale: pressed ? 0.97 : 1 }] }]}>
    <View style={[styles.ring, { borderColor: selected ? ring : 'transparent' }]}>
      <View style={[styles.card, { borderColor: withAlpha(ink, 0.2) }]}><ThemeCard width={w - 2 * (RING + 1)} id={id} metal={metalOf(id, metal)} /></View>
    </View>
    <Text numberOfLines={2} style={{ color: selected ? ink : muted, fontSize: 14, lineHeight: 20, fontWeight: selected ? '700' : '500', textAlign: 'center' }}>{label}</Text>
  </Pressable>;
});

/** Following the device: one card, half in its light theme and half in its dark. */
function DeviceCard({ light, dark, metal, palette: p }: { light: ReaderThemeId; dark: ReaderThemeId; metal: MetalChoice; palette: ReaderPalette }) {
  const w = 40;
  return <View style={[styles.device, { borderColor: withAlpha(p.ornament, 0.7) }]}>
    <ThemeCard width={w} id={light} metal={metalOf(light, metal)} />
    <View style={styles.night}><ThemeCard width={w} id={dark} metal={metalOf(dark, metal)} /></View>
  </View>;
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 14 },
  theme: { alignItems: 'center', gap: 5 },
  ring: { padding: RING - 2, borderWidth: 2, borderRadius: 13 },
  // The picture's own corners are cut to these: nothing is clipped, which costs as the page scrolls.
  card: { borderWidth: 1, borderRadius: 9 },
  device: { borderWidth: 1, borderRadius: 4, direction: 'ltr' },
  night: { position: 'absolute', left: 0, top: 0, bottom: 0, width: '50%', overflow: 'hidden' },
});
