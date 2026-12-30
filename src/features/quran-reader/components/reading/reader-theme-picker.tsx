import { memo, useId, useState } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import Svg, { ClipPath, Defs, G, Path, Rect } from 'react-native-svg';
import { ArabicText as Text } from '@/components/arabic-text';
import { SwitchMark, Tabs } from '@/components/ui';
import { khatam, nichePath } from '@/components/craft/art';
import { Row, RowGroup } from '@/components/craft/page';
import { isDarkTheme, readerThemeOptions, readerThemes, shownTheme, type AutoThemes, type MetalChoice, type ReaderAppearance, type ReaderPalette, type ReaderThemeId } from '../../theme';
import { readerLayout, withAlpha } from '../../design';
import { gild, gildedPalette, METALS } from '../../gilding';
import { claspPath } from '@/components/gilding/metal';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { t } from '@/i18n';

interface Props {
  appearance: ReaderAppearance;
  /** The two themes it moves between when it follows the device. */
  auto: AutoThemes;
  /** What the gilding design's patterns are laid in. */
  metal: MetalChoice;
  onChange: (changes: { appearance?: ReaderAppearance; auto?: AutoThemes }) => void;
  palette: ReaderPalette;
}

const GAP = 10;
type Shade = keyof AutoThemes;
const SHADES: readonly { value: Shade; label: string }[] = [{ value: 'light', get label() { return t('settings.appearance.lightShades'); } }, { value: 'dark', get label() { return t('settings.appearance.darkShades'); } }];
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
        leading={<DevicePage light={readerThemes[auto.light]} dark={readerThemes[auto.dark]} palette={p} />} trailing={<SwitchMark checked={system} palette={p} />} palette={p} />
    </RowGroup>
    <Tabs label={t('settings.appearance.label')} value={shade} onChange={setShade} options={SHADES} palette={p} />
    <View accessibilityRole="radiogroup" accessibilityLabel={t(shade === 'dark' ? 'settings.appearance.darkShades' : 'settings.appearance.lightShades')} style={[styles.grid, { gap: GAP }]}>
      {readerThemeOptions.map(option => option.id === 'system' || option.dark !== (shade === 'dark') ? null
        : <ThemeTile key={option.id} id={option.id} label={option.label} width={tile} selected={(system ? auto[shade] : appearance) === option.id} metal={metal} ring={p.ornament} ink={p.foreground} muted={p.mutedForeground}
          onChange={choose} />)}
    </View>
  </View>;
}

/** A theme as a page under its cover, in its colours, its name under it; the chosen one ringed and named in bold. */
const ThemeTile = memo(function ThemeTile({ id, label, width: w, selected, ring, ink, muted, metal, onChange }: {
  metal: MetalChoice; id: ReaderThemeId; label: string; width: number; selected: boolean; ring: string; ink: string; muted: string; onChange: (id: ReaderThemeId) => void;
}) {
  const h = Math.round(w * 1.22);
  return <Pressable accessibilityRole="radio" accessibilityLabel={label} accessibilityHint={t('settings.appearance.themeHint')}
    accessibilityState={{ checked: selected }} aria-checked={selected} onPress={() => onChange(id)}
    style={({ pressed }) => [styles.theme, { width: w, transform: [{ scale: pressed ? 0.97 : 1 }] }]}>
    <BindingSwatch theme={gildedPalette(readerThemes[id], metal === 'theme' ? undefined : metal)} w={w} h={h} ring={selected ? ring : null} />
    <Text numberOfLines={2} style={{ color: selected ? ink : muted, fontSize: 13, lineHeight: 19, fontWeight: selected ? '700' : '500', textAlign: 'center' }}>{label}</Text>
  </Pressable>;
});

/** The drawing of a theme: its page, the leather cover hanging on it in its colour, and the clasp in its enamel. */
function BindingSwatch({ theme: c, w, h, ring }: { theme: ReaderPalette; w: number; h: number; ring: string | null }) {
  const { leather, enamel, metal, foil } = gild(c), { flat } = METALS[metal], m = 4, aw = w - m * 2, ah = h - m * 2, foot = ah * 0.56, tip = ah * 0.68, star = m + foot * 0.52;
  const cover = (i: number) => `M ${m + i} ${m + i} H ${m + aw - i} V ${m + foot - i * 0.7} L ${w / 2} ${m + tip - i} L ${m + i} ${m + foot - i * 0.7} Z`;
  // The leather to the page's outer edge, its head rounded with it.
  const e = 0.5, r = 6 + e, hide = `M ${m - e} ${m - e + r} a ${r} ${r} 0 0 1 ${r} ${-r} H ${m + aw + e - r} a ${r} ${r} 0 0 1 ${r} ${r} V ${m + foot} L ${w / 2} ${m + tip} L ${m - e} ${m + foot} Z`;
  const cw = aw * 0.46, ch = 13;
  return <Svg width={w} height={h} aria-hidden>
    {ring && <Rect x={1} y={1} width={w - 2} height={h - 2} rx={9} fill="none" stroke={ring} strokeWidth={2} />}
    <Rect x={m} y={m} width={aw} height={ah} rx={6} fill={c.background} stroke={c.border} strokeWidth={1} />
    <Path d={hide} fill={leather.base} />
    <Path d={cover(5)} fill="none" stroke={flat} strokeWidth={1.2} strokeLinejoin="round" />
    <Path d={cover(8)} fill="none" stroke={flat} strokeOpacity={0.55} strokeWidth={0.6} />
    <Path d={khatam(w / 2, star, aw * 0.13)} fill="none" stroke={foil} strokeWidth={1.3} strokeLinejoin="round" />
    <Path d={khatam(w / 2, star, aw * 0.05)} fill={foil} />
    <Path d={claspPath(cw, ch)} transform={`translate(${(w - cw) / 2} ${m + tip - ch / 2 - 1})`} fill={enamel.base} stroke={flat} strokeWidth={1} />
    {[0.5, 0.34].map((share, i) => <Path key={i} d={`M ${w / 2 + (aw * share) / 2} ${m + ah * 0.84 + i * 7} H ${w / 2 - (aw * share) / 2}`} stroke={withAlpha(c.foreground, 0.55)} strokeWidth={1.8} strokeLinecap="round" />)}
  </Svg>;
}

/** Following the device: a page half in its light theme, half in its dark, one gold line round it. */
function DevicePage({ light, dark, palette: p }: { light: ReaderPalette; dark: ReaderPalette; palette: ReaderPalette }) {
  const id = useId().replace(/[^\w-]/g, '');
  const w = 38, h = 46;
  const outline = nichePath(w - 2, h - 2, 1, 1, 8);
  return <View aria-hidden style={{ width: 40, height: 48, alignItems: 'center', justifyContent: 'center' }}>
    <Svg width={w} height={h}>
      <Defs><ClipPath id={`night${id}`}><Rect x={0} y={0} width={w / 2} height={h} /></ClipPath></Defs>
      <Path d={outline} fill={light.background} stroke={withAlpha(p.ornament, 0.8)} strokeWidth={1} />
      <G clipPath={`url(#night${id})`}><Path d={outline} fill={dark.card} /></G>
      <Path d={nichePath(w - 10, h - 10, 5, 5, 5)} fill="none" stroke={withAlpha(p.ornament, 0.7)} strokeWidth={0.8} />
      <Path d={khatam(w / 2, 17, 3.2)} fill={p.ornament} />
    </Svg>
  </View>;
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  theme: { alignItems: 'center', gap: 6 },
});
