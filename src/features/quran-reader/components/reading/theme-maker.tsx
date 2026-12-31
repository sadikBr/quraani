import { useDeferredValue, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import { KeyboardRoom } from '@/components/keyboard-room';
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
import { colourOf, MAX_CUSTOM_THEMES, MAX_THEME_NAME, newThemeId, pickOf, strengthened, themeParts, turned, within, type CustomTheme, type Pick, type ThemePart } from '../../custom-theme';
import { fromHex, isDarkColor, oklch } from '../../colors';
import { readerLayout, withAlpha } from '../../design';
import { darkHead, gild, gildedPalette, metals, type Metal } from '../../gilding';
import { useQuranFont } from '../../hooks/use-quran-font';
import { useReadingPreferences } from '../../state/reading-preferences-provider';
import { dropTheme, keepTheme } from '../../state/reading-preferences';
import { themePalette, type ReaderPalette } from '../../theme';
import { calligraphyStyle, surahNameGlyph } from '../../utils/reader-typography';
import { ColourRail, stoneOf } from './colour-rail';
import { MetalPicker } from './metal-picker';

/** Al-Kahf, half way through the mushaf, as the cover is gilded. */
const SURAH = 18;
/** A part's colour, where it lies on its rails, and how strong it is to the eye, which another hue keeps. */
interface Picked { pick: Pick; color: string; chroma: number }
type Draft = Record<ThemePart, Picked> & { metal: Metal };
type Colours = Record<ThemePart, string>;
const picked = (part: ThemePart, colour: string): Picked => { const color = within(part, colour); return { color, pick: pickOf(part, color), chroma: fromHex(color).C }; };
/** The colour after a rail is moved. */
function moved(part: ThemePart, { pick, chroma }: Picked, rail: keyof Pick, value: number): Picked {
  const next = rail === 'hue' ? turned(part, pick, chroma, value) : rail === 'strength' ? strengthened(part, pick, value) : { ...pick, depth: value }, color = colourOf(part, next);
  return { pick: next, color, chroma: rail === 'hue' && chroma >= 0.02 ? chroma : fromHex(color).C };
}
const coloursOf = (d: Draft): Colours => ({ page: d.page.color, leather: d.leather.color, clasp: d.clasp.color });
const draftOf = (colours: Colours, metal: Metal): Draft => ({ page: picked('page', colours.page), leather: picked('leather', colours.leather), clasp: picked('clasp', colours.clasp), metal });

/** Colours to start from, each a hue of its own. */
const READY = {
  page: { light: ['#FFFFFF', '#FDF9F0', '#FFE9D9', '#FFE1EA', '#EFE4FF', '#DFE9FF', '#D6F3FA', '#D8F7E8', '#EDF6CF'], dark: ['#000000', '#141416', '#0B1A38', '#1E1444', '#2E0F2D', '#360F1B', '#331C0C', '#08291B', '#052C33'] },
  leather: { light: ['#F0DDE2', '#F7A8BE', '#F6B26B', '#F2CF63', '#A9D18E', '#7FD0C4', '#8DB8F0', '#C3A5EE', '#E3E3E7'], dark: ['#141414', '#1B3A97', '#0E6A78', '#07593B', '#76442D', '#8A1030', '#C2336C', '#5B2BB5', '#475261'] },
  clasp: { light: ['#F4F1EA', '#F6C945', '#F59A4C', '#F2809A', '#DC8FE6', '#A3A6F7', '#6DC4F2', '#5FD3BC', '#A6D860'], dark: ['#0E7A58', '#0F8391', '#2A5FC8', '#7A45D6', '#7A3A9E', '#C23A8E', '#C2274A', '#C9482E', '#A65A10'] },
} as const satisfies Record<ThemePart, Record<'light' | 'dark', readonly string[]>>;

/** The colours along each rail, from the right: just those it gives, but for a page's hues, which are too faint to be told apart. */
function along(rail: keyof Pick, part: ThemePart, picked: Picked): [number, string][] {
  const at = (share: number): [number, string] => [share, moved(part, picked, rail, rail === 'hue' ? share * 360 : share).color];
  if (rail === 'hue') return Array.from({ length: 13 }, (_, i) => part !== 'page' ? at(i / 12) : [i / 12, picked.pick.depth < 0.5 ? oklch(0.82, 0.1, i * 30) : oklch(0.42, 0.13, i * 30)]);
  if (rail === 'strength') return [0, 0.25, 0.5, 0.75, 1].map(at);
  // The light pages end where the dark ones begin.
  return (part === 'page' ? [0, 0.25, 0.498, 0.5, 0.75, 1] : [0, 0.2, 0.4, 0.6, 0.8, 1]).map(at);
}

/**
 * A theme of the user's own. The page is drawn in it as it is made: at its head the mushaf's cover
 * as on «اليوم», with its name beside it, and under them what is coloured (the page, the leather,
 * the clasp, the metal), each from colours at hand, along three rails or by its code. What is
 * written on them, and all the rest, follows (`custom-theme.ts`).
 */
export function ThemeMaker() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { preferences, update, palette: now } = useReadingPreferences();
  const [made] = useState(() => preferences.themes.find((theme) => theme.id === id));
  // A new one starts from the theme in use.
  const [draft, setDraft] = useState<Draft>(() => made ? draftOf(made, made.metal)
    : draftOf({ page: now.background, leather: gild(now).leather.base, clasp: gild(now).enamel.base }, gild(now).metal));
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
    <StatusBar style={darkHead(p, isDarkColor(p.background)) ? 'light' : 'dark'} />
    <PageBar title={t(made ? 'themes.mine.editTitle' : 'themes.mine.make')} back={{ label: t('common.back'), onPress: back }} flush palette={p} />
    <KeyboardRoom>
    <Preview name={name} onName={setName} palette={p} />
    <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={[page.content, { paddingTop: 14, gap: 16 }]}>
      <Tabs label={t('themes.mine.parts.label')} value={part} onChange={setPart} options={([...themeParts, 'metal'] as const).map((value) => ({ value, label: t(`themes.mine.parts.${value}`) }))} palette={p} />
      {part === 'metal' ? <MetalPicker<Metal> metal={draft.metal} choices={metals} onChange={(metal) => setDraft((d) => ({ ...d, metal }))} palette={p} />
        : <PartColours key={part} part={part} draft={draft} onChange={setDraft} palette={p} />}
      {made && <Button variant="ghost" icon="trash" tone={p.destructive} palette={p} onPress={() => setDeleting(true)} style={{ alignSelf: 'center' }}>{t('themes.mine.delete')}</Button>}
    </ScrollView>
    <SheetFoot label={t('themes.mine.save')} disabled={full} onPress={save} palette={p} />
    </KeyboardRoom>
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
  const { pick, color } = draft[part], stone = useWindowDimensions().width < 370 ? 26 : 33;
  const set = (rail: keyof Pick, value: number) => onChange((d) => ({ ...d, [part]: moved(part, d[part], rail, value) }));
  const take = (value: string) => onChange((d) => ({ ...d, [part]: picked(part, value) }));
  const stones = (kind: 'light' | 'dark') => <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
    {READY[part][kind].map((ready, i) => {
      const on = ready === color;
      return <Pressable key={ready} accessibilityRole="radio" accessibilityLabel={t('themes.mine.readyLabel', { n: i + 1 })} accessibilityState={{ checked: on }} aria-checked={on} onPress={() => take(ready)} hitSlop={{ top: 6, bottom: 6 }}
        style={({ pressed }) => [s.stone, { borderColor: on ? p.ornament : 'transparent', transform: [{ scale: pressed ? 0.94 : 1 }] }]}><Stone size={stone} enamel={stoneOf(ready)} /></Pressable>;
    })}
  </View>;
  const caption = (label: string) => <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 22, fontWeight: '600' }}>{label}</Text>;
  return <View style={{ gap: 12 }}>
    <View accessibilityRole="radiogroup" accessibilityLabel={t('themes.mine.ready')} style={{ gap: 4 }}>
      {caption(t(`themes.mine.light.${part}`))}{stones('light')}<View style={{ height: 4 }} />{caption(t(`themes.mine.dark.${part}`))}{stones('dark')}
    </View>
    <View style={{ gap: 4 }}>
      <ColourRail label={t('themes.mine.hue')} value={pick.hue / 360} steps={120} colours={along('hue', part, draft[part])} color={color} onChange={(share) => set('hue', share * 360)} palette={p} />
      <ColourRail label={t('themes.mine.strength')} value={pick.strength} steps={50} colours={along('strength', part, draft[part])} color={color} onChange={(share) => set('strength', share)} palette={p} />
      <ColourRail label={t('themes.mine.depth')} value={pick.depth} steps={50} colours={along('depth', part, draft[part])} color={color} onChange={(share) => set('depth', share)} palette={p} />
    </View>
    <ColourCode color={color} onChange={take} palette={p} />
    {part === 'page' && <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 21 }}>{t('themes.mine.middle')}</Text>}
  </View>;
}

/** The colour by its code, to read or to write: taken as soon as it is whole. */
function ColourCode({ color, onChange, palette: p }: { color: string; onChange: (color: string) => void; palette: ReaderPalette }) {
  // What is being written, until the field is left.
  const [text, setText] = useState<string>();
  const write = (value: string) => {
    const code = value.replace(/[^0-9a-f]/gi, '').slice(0, 6).toUpperCase();
    setText(`#${code}`);
    if (code.length === 6) onChange(`#${code}`);
  };
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
    <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 22, fontWeight: '600' }}>{t('themes.mine.code')}</Text>
    <TextInput accessibilityLabel={t('themes.mine.code')} value={text ?? color} onChangeText={write} onFocus={() => setText(color)} onBlur={() => setText(undefined)} selectTextOnFocus autoCapitalize="characters" autoCorrect={false} spellCheck={false} returnKeyType="done" maxLength={9}
      selectionColor={p.primary} style={[s.code, { color: p.foreground, borderColor: withAlpha(p.ornament, 0.6) }]} />
  </View>;
}

const s = StyleSheet.create({
  name: { minHeight: 48, borderBottomWidth: 1.5, paddingHorizontal: 0, paddingVertical: 4, fontSize: 21, fontFamily: 'ReaderNaskhBold', ...rtlInput },
  code: { minHeight: 44, minWidth: 128, borderBottomWidth: 1.5, paddingHorizontal: 0, paddingVertical: 4, fontSize: 18, fontFamily: 'UiNumericSemiBold', writingDirection: 'ltr', textAlign: 'center' },
  stone: { padding: 1, borderWidth: 2, borderRadius: 22 },
});
