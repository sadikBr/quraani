import { useDeferredValue, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { router, useLocalSearchParams } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { page, PageBar } from '@/components/craft/page';
import { MetalContext } from '@/components/gilding/context';
import { Clasp, Stone } from '@/components/gilding/metal';
import { Cord, COVER, Cover, Rosette } from '@/components/gilding/pieces';
import { SheetFoot } from '@/components/gilding/sheet';
import { Button, Tabs } from '@/components/ui';
import { ConfirmDialog } from '@/features/halaqat/confirm-dialog';
import { t } from '@/i18n';
import { rtlInput } from '@/lib/ui-text-alignment';
import { colourOf, MAX_CUSTOM_THEMES, MAX_THEME_NAME, newThemeId, pickOf, themeParts, type CustomTheme, type Pick, type ThemePart } from '../../custom-theme';
import { oklch } from '../../colors';
import { readerLayout, withAlpha } from '../../design';
import { darkHead, gild, gildedPalette, metals, type Metal } from '../../gilding';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useQuranFont } from '../../hooks/use-quran-font';
import { useReadingPreferences } from '../../state/reading-preferences-provider';
import { dropTheme, keepTheme } from '../../state/reading-preferences';
import { isDarkTheme, shownTheme, themePalette, type ReaderPalette } from '../../theme';
import { calligraphyStyle, surahNameGlyph } from '../../utils/reader-typography';
import { ColourRail, stoneOf } from './colour-rail';
import { MetalPicker } from './metal-picker';

/** Al-Kahf, half way through the mushaf, as the cover is gilded. */
const SURAH = 18;
interface Draft { dark: boolean; page: Pick; leather: Pick; clasp: Pick; metal: Metal }
type Colours = Record<ThemePart, string>;
const coloursOf = (d: Draft): Colours => ({ page: colourOf('page', d.dark, d.page), leather: colourOf('leather', d.dark, d.leather), clasp: colourOf('clasp', d.dark, d.clasp) });
const draftOf = (dark: boolean, colours: Colours, metal: Metal): Draft => ({ dark, page: pickOf('page', dark, colours.page), leather: pickOf('leather', dark, colours.leather), clasp: pickOf('clasp', dark, colours.clasp), metal });

/** Colours to start from, each a hue of its own. */
const READY = {
  page: { light: ['#FFFFFF', '#FDF9F0', '#FDF4EE', '#FDF2F5', '#F8F4FE', '#F4F6FD', '#EFF8FA', '#EFFAF6', '#F6FAEE'], dark: ['#111114', '#1A1B1F', '#0D1B33', '#1C1638', '#291028', '#2C1118', '#291A10', '#0C2419', '#08252B'] },
  leather: { light: ['#F0DDE2', '#F8D3DE', '#F8E0C4', '#F1E3C4', '#D8E8DB', '#C9E9E8', '#D8E2F2', '#E5DCF3', '#E3E3E7'], dark: ['#141414', '#1B3A97', '#20595E', '#07593B', '#76442D', '#8A1030', '#A8325F', '#4B2391', '#475261'] },
  clasp: { light: ['#0E6B50', '#0B6B78', '#1E3F8F', '#5B2BB5', '#6C1A4B', '#A81E73', '#B01C3A', '#C0432B', '#8E4A0A'], dark: ['#0E7A58', '#0F8391', '#2A5FC8', '#7A45D6', '#7A3A9E', '#C23A8E', '#C2274A', '#C9482E', '#A65A10'] },
} as const satisfies Record<ThemePart, Record<'light' | 'dark', readonly string[]>>;

/** The colours along each rail, from the right. */
function along(rail: keyof Pick, part: ThemePart, { dark, [part]: pick }: Draft): [number, string][] {
  // Every colour is told from the next along its rail, however faint the page's is.
  if (rail === 'hue') return Array.from({ length: 13 }, (_, i) => [i / 12, part === 'page' ? dark ? oklch(0.4, 0.13, i * 30) : oklch(0.82, 0.1, i * 30) : colourOf(part, dark, { hue: i * 30, strength: Math.max(0.6, pick.strength), depth: Math.max(part === 'leather' && !dark ? 0.35 : 0.2, pick.depth) })]);
  // On a light page the leather's first depths are undyed, and the dyed ones begin after them.
  const stops = rail === 'depth' && part === 'leather' && !dark ? [0, 0.21, 0.225, 0.5, 0.75, 1] : [0, 0.25, 0.5, 0.75, 1];
  return stops.map((at) => [at, colourOf(part, dark, { ...pick, [rail]: at })]);
}

/**
 * A theme of the user's own. The page is drawn in it as it is made: at its head the mushaf's cover
 * as on «اليوم», with its name beside it, and under them what is coloured (the page, the leather,
 * the clasp, the metal), each from colours at hand or along three rails. What is written on them,
 * and all the rest, follows (`custom-theme.ts`).
 */
export function ThemeMaker() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { preferences, update, palette: now } = useReadingPreferences();
  const scheme = useColorScheme();
  const [made] = useState(() => preferences.themes.find((theme) => theme.id === id));
  // A new one starts from the theme in use.
  const [draft, setDraft] = useState<Draft>(() => made ? draftOf(isDarkTheme(made.id, [made]), made, made.metal)
    : draftOf(isDarkTheme(shownTheme(preferences.appearance, scheme, preferences.auto), preferences.themes), { page: now.background, leather: gild(now).leather.base, clasp: gild(now).enamel.base }, gild(now).metal));
  const [name, setName] = useState(() => made?.name || t('themes.mine.name', { n: preferences.themes.length + 1 }));
  const [part, setPart] = useState<ThemePart | 'metal'>('page');
  const [deleting, setDeleting] = useState(false);
  // The rails follow the finger; the page is drawn in the colour as soon as there is time for it.
  const shown = useDeferredValue(draft);
  const p = useMemo(() => gildedPalette(themePalette({ ...coloursOf(shown), metal: shown.metal })), [shown]);
  const back = () => router.canGoBack() ? router.back() : router.replace('/settings?tab=appearance');
  const full = !made && preferences.themes.length >= MAX_CUSTOM_THEMES;
  const save = () => {
    const theme: CustomTheme = { id: made?.id ?? newThemeId(), name: name.trim() || made?.name || t('themes.mine.name', { n: preferences.themes.length + 1 }), ...coloursOf(draft), metal: draft.metal };
    update(keepTheme(preferences, theme));
    back();
  };
  return <MetalContext.Provider value={shown.metal}><SafeAreaView style={{ flex: 1, backgroundColor: p.background }} edges={['top', 'left', 'right']}>
    <StatusBar style={darkHead(p, shown.dark) ? 'light' : 'dark'} />
    <PageBar title={t(made ? 'themes.mine.editTitle' : 'themes.mine.make')} back={{ label: t('common.back'), onPress: back }} flush palette={p} />
    <Preview name={name} onName={setName} palette={p} />
    <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={[page.content, { paddingTop: 14, gap: 16 }]}>
      <Tabs label={t('themes.mine.parts.label')} value={part} onChange={setPart} options={([...themeParts, 'metal'] as const).map((value) => ({ value, label: t(`themes.mine.parts.${value}`) }))} palette={p} />
      {part === 'metal' ? <MetalPicker<Metal> metal={draft.metal} choices={metals} onChange={(metal) => setDraft((d) => ({ ...d, metal }))} palette={p} />
        : <PartColours key={part} part={part} draft={draft} onChange={setDraft} palette={p} />}
      {made && <Button variant="ghost" icon="trash" tone={p.destructive} palette={p} onPress={() => setDeleting(true)} style={{ alignSelf: 'center' }}>{t('themes.mine.delete')}</Button>}
    </ScrollView>
    <SheetFoot label={t('themes.mine.save')} disabled={full} onPress={save} palette={p} />
    {deleting && made && <ConfirmDialog title={t('themes.mine.deleteTitle', { name: made.name })} body={t('themes.mine.deleteBody')} confirm={t('themes.mine.deleteConfirm')} onClose={() => setDeleting(false)}
      onConfirm={() => { setDeleting(false); update(dropTheme(preferences, made.id)); back(); }} />}
  </SafeAreaView></MetalContext.Provider>;
}

/** The mushaf's cover hanging from the page's head, half gilded, with its clasp; beside it the theme's name, and what is written and gilded on the page itself. */
function Preview({ name, onName, palette: p }: { name: string; onName: (name: string) => void; palette: ReaderPalette }) {
  const window = useWindowDimensions(), { loaded } = useQuranFont(), { foil, enamel } = gild(p);
  const room = Math.min(window.width, readerLayout.maxWidth) - 32, w = Math.min(Math.round(room * 0.52), window.height < 700 ? 150 : 196), k = w / COVER.width;
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, width: '100%', maxWidth: readerLayout.maxWidth, alignSelf: 'center', paddingHorizontal: 16 }}>
    <View pointerEvents="none" aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ alignItems: 'center' }}>
      <Cover width={w} value={0.5} palette={p}>{loaded && <Text style={[calligraphyStyle(46 * k), { color: foil, textAlign: 'center' }]}>{surahNameGlyph(SURAH)}</Text>}</Cover>
      <View style={{ width: w * 0.52, height: 27, marginTop: -21 * k - 6 }}><Clasp enamel={enamel} /></View>
    </View>
    <View style={{ flex: 1, minWidth: 0, gap: 8 }}>
      <TextInput accessibilityLabel={t('themes.mine.nameLabel')} value={name} onChangeText={onName} maxLength={MAX_THEME_NAME} selectTextOnFocus selectionColor={p.primary} returnKeyType="done"
        style={[s.name, { color: p.foreground, borderColor: withAlpha(p.ornament, 0.6) }]} />
      <Text style={{ color: p.mutedForeground, fontSize: 13.5, lineHeight: 21 }}>{t('themes.mine.nameHint')}</Text>
      <Cord value={0.62} palette={p} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', maxWidth: 170 }}>{[1, 0.6, 0].map((value) => <Rosette key={value} value={value} size={38} palette={p} />)}</View>
    </View>
  </View>;
}

/** One colour of the theme: those at hand, then its hue, how strong it is and how deep. */
function PartColours({ part, draft, onChange, palette: p }: { part: ThemePart; draft: Draft; onChange: (change: (draft: Draft) => Draft) => void; palette: ReaderPalette }) {
  const pick = draft[part], color = colourOf(part, draft.dark, pick), stone = useWindowDimensions().width < 370 ? 26 : 33;
  const set = (change: Partial<Pick>) => onChange((d) => ({ ...d, [part]: { ...d[part], ...change } }));
  // A page of the other kind makes the theme of that kind: the leather is dyed anew within its bounds.
  const take = (dark: boolean, value: string) => onChange((d) => { const colours = coloursOf(d); return draftOf(dark, { ...colours, [part]: value }, d.metal); });
  // On a light page the leather may be of either kind, the pale or the deep; on a dark one only the deep.
  const stones = (from: boolean, dark: boolean = from) => <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
    {READY[part][from ? 'dark' : 'light'].map((from, i) => {
      const value = colourOf(part, dark, pickOf(part, dark, from)), on = draft.dark === dark && value === color;
      return <Pressable key={from} accessibilityRole="radio" accessibilityLabel={t('themes.mine.readyLabel', { n: i + 1 })} accessibilityState={{ checked: on }} aria-checked={on} onPress={() => take(dark, from)} hitSlop={{ top: 6, bottom: 6 }}
        style={({ pressed }) => [s.stone, { borderColor: on ? p.ornament : 'transparent', transform: [{ scale: pressed ? 0.94 : 1 }] }]}><Stone size={stone} enamel={stoneOf(value)} /></Pressable>;
    })}
  </View>;
  const caption = (label: string) => <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 22, fontWeight: '600' }}>{label}</Text>;
  return <View style={{ gap: 12 }}>
    <View accessibilityRole="radiogroup" accessibilityLabel={t('themes.mine.ready')} style={{ gap: 4 }}>
      {part === 'page' ? <>{caption(t('themes.mine.lightPages'))}{stones(false)}<View style={{ height: 4 }} />{caption(t('themes.mine.darkPages'))}{stones(true)}</> : part === 'leather' && !draft.dark ? <>{caption(t('themes.mine.lightLeathers'))}{stones(false)}<View style={{ height: 4 }} />{caption(t('themes.mine.darkLeathers'))}{stones(true, false)}</> : <>{caption(t('themes.mine.ready'))}{stones(draft.dark)}</>}
    </View>
    <View style={{ gap: 4 }}>
      <ColourRail label={t('themes.mine.hue')} value={pick.hue / 360} steps={120} colours={along('hue', part, draft)} color={color} onChange={(share) => set({ hue: share * 360 })} palette={p} />
      <ColourRail label={t('themes.mine.strength')} value={pick.strength} steps={50} colours={along('strength', part, draft)} color={color} onChange={(strength) => set({ strength })} palette={p} />
      <ColourRail label={t('themes.mine.depth')} value={pick.depth} steps={50} colours={along('depth', part, draft)} color={color} onChange={(depth) => set({ depth })} palette={p} />
    </View>
  </View>;
}

const s = StyleSheet.create({
  name: { minHeight: 48, borderBottomWidth: 1.5, paddingHorizontal: 0, paddingVertical: 4, fontSize: 21, fontFamily: 'ReaderNaskhBold', ...rtlInput },
  stone: { padding: 1, borderWidth: 2, borderRadius: 22 },
});
