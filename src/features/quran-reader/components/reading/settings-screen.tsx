import { OpenPage } from '@/components/craft/surface';
import { useState } from 'react';
import { RIWAYAT } from '../../riwayat';
import { router, useLocalSearchParams } from 'expo-router';
import { Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StatusBar } from 'expo-status-bar';
import { ArabicText as Text } from '@/components/arabic-text';
import { SwipePages, useSwipeTabs } from '@/components/swipe-tabs';
import { LeatherBand } from '@/components/gilding/boards';
import { useGroundPalette } from '@/components/gilding/context';
import { WordButton } from '@/components/gilding/lines';
import { BrushStroke, Rule } from '@/components/craft/marks';
import { page, PageBar, Section } from '@/components/craft/page';
import { useReadingPreferences } from '../../state/reading-preferences-provider';
import type { ReaderPalette } from '../../theme';
import { PrintedPage, RiwayahBook } from './gilded-settings';
import { MetalPicker } from './metal-picker';
import { ReaderThemePicker } from './reader-theme-picker';
import { ReaderIcon, type ReaderIconName } from '../ui/reader-chrome';
import { WordChoice } from '../ui/library-chrome';
import { QuranTextSettings, TajweedLine } from './quran-text-settings';
import { readerLayout } from '../../design';
import { RecitationSettings } from '@/features/recitation/recitation-settings';
import { BrightnessRail } from '@/features/brightness/brightness-rail';
import { brightnessSupported } from '@/features/brightness/screen';
import { OfflineSettings } from '@/features/offline/offline-settings';
import { PrayerSettings } from '@/features/prayers/prayer-settings';
import { darkHead } from '@/features/quran-reader/gilding';
import { t } from '@/i18n';
import { useBack } from '@/components/back';

type SettingsTab = 'reading' | 'recitation' | 'appearance' | 'prayers' | 'offline';
const tabs: { value: SettingsTab; label: string; icon: ReaderIconName }[] = [
  { value: 'reading', get label() { return t('settings.tabs.reading'); }, icon: 'book' },
  { value: 'recitation', get label() { return t('settings.tabs.recitation'); }, icon: 'headphones' },
  { value: 'appearance', get label() { return t('settings.tabs.appearance'); }, icon: 'sun' },
  { value: 'prayers', get label() { return t('settings.tabs.prayers'); }, icon: 'mosque' },
  { value: 'offline', get label() { return t('settings.tabs.offline'); }, icon: 'download' },
];
const TAB_IDS = tabs.map(tab => tab.value);
const isTab = (value: unknown): value is SettingsTab => tabs.some(tab => tab.value === value);

/**
 * The settings, a tab per subject: on the head's leather the page's title with the way back, and
 * the tabs written as words, the chosen one over a stroke of gold. A swipe moves between the tabs like the home screen's (the next tab lies to the left);
 * each tab keeps its own scroll.
 */
export function SettingsScreen() {
  const { palette: p, dark } = useReadingPreferences();
  // `/settings?tab=prayers` opens a tab.
  const params = useLocalSearchParams<{ tab?: string }>();
  const [initial] = useState<SettingsTab>(() => isTab(params.tab) ? params.tab : 'reading');
  const { tab, open, pages } = useSwipeTabs(TAB_IDS, initial);
  // To the mushaf when opened from it; to the home screen or the prayer times when opened from there.
  const back = useBack();
  // The swipe's gesture needs a gesture root; the app's stack screens have none of their own.
  return <GestureHandlerRootView style={{ flex: 1 }}><SafeAreaView style={[s.root, { backgroundColor: p.background }]}>
    <StatusBar style={darkHead(p, dark) ? 'light' : 'dark'} />
    <View style={{ zIndex: 1 }}>
      <PageBar back={back} title={t('common.settings')} open palette={p} />
      <LeatherBand palette={p} style={s.band}>{brightnessSupported && <Brightness palette={p} />}<Tabs tab={tab} open={open} palette={p} /></LeatherBand>
    </View>
    <SwipePages pages={pages} render={(id) => <SettingsPage tab={id} />} />
  </SafeAreaView></GestureHandlerRootView>;
}

/** How bright the app is, at hand whatever the tab. */
function Brightness({ palette }: { palette: ReaderPalette }) {
  const p = useGroundPalette(palette);
  return <View style={{ marginBottom: 6 }}>
    <Text style={{ paddingHorizontal: 16, color: p.mutedForeground, fontSize: 14, lineHeight: 21 }}>{t('settings.brightness.title')}</Text>
    <BrightnessRail palette={p} />
  </View>;
}

/** The tabs, as words on the head's leather. */
function Tabs({ tab, open, palette }: { tab: SettingsTab; open: (tab: SettingsTab) => void; palette: ReaderPalette }) {
  const p = useGroundPalette(palette);
  // All five names on a narrow phone, without their icons.
  const narrow = useWindowDimensions().width < 380;
  // Laid out evenly across the page; a large text size lets the row scroll instead of clipping.
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="tablist" accessibilityLabel={t('settings.tabs.label')}
    style={s.tabScroll} contentContainerStyle={[s.tabs, narrow && { paddingHorizontal: 4 }]}>
    {tabs.map(({ value, label, icon }) => {
      const active = value === tab;
      return <Pressable key={value} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected: active }} aria-selected={active} onPress={() => open(value)}
        style={({ pressed }) => [s.tab, narrow && { paddingHorizontal: 3 }, { opacity: pressed && !active ? 0.6 : 1 }]}>
        <View style={s.tabLabel}>
          {!narrow && <ReaderIcon name={icon} color={active ? p.ornament : p.mutedForeground} size={16} />}
          <Text numberOfLines={1} style={{ color: active ? p.ornament : p.mutedForeground, fontSize: 17, lineHeight: 30, fontFamily: active ? 'ReaderNaskhBold' : 'ReaderNaskhSemibold' }}>{label}</Text>
        </View>
        <BrushStroke on={active} width={narrow ? 40 : 56} color={p.ornament} />
      </Pressable>;
    })}
  </ScrollView>;
}

/** One tab's settings, with the app's colophon below. */
function SettingsPage({ tab }: { tab: SettingsTab }) {
  const { preferences, update, palette: p } = useReadingPreferences();
  return <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[page.content, { paddingTop: 20 }]}>
    {tab === 'offline' && <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 22 }}>{t('settings.offlineIntro')}</Text>}
    {tab === 'reading' && <OpenPage palette={p}><ReadingSettings /></OpenPage>}
    {tab === 'recitation' && <OpenPage palette={p}><RecitationSettings palette={p} /></OpenPage>}
    {tab === 'prayers' && <PrayerSettings />}
    {tab === 'offline' && <OpenPage palette={p}><OfflineSettings /></OpenPage>}
    {tab === 'appearance' && <>
      <ReaderThemePicker appearance={preferences.appearance} auto={preferences.auto} metal={preferences.metal} themes={preferences.themes} onChange={update} palette={p} />
      <Section title={t('settings.metal.title')} palette={p}><MetalPicker metal={preferences.metal} onChange={(metal) => update({ metal })} palette={p} /></Section>
    </>}
    <Colophon palette={p} />
  </ScrollView>;
}

/** The width of the covers the riwayah is chosen by, two side by side. */
export function useCoverWidth() {
  const { width } = useWindowDimensions();
  return Math.min(190, Math.floor((Math.min(width, readerLayout.maxWidth) - 32 - 6) / 2));
}

/** The reading tab: the riwayah, then the way of reading over what is read in it: a printed page alone, or the text and what shapes it. */
function ReadingSettings() {
  const { preferences, update, palette: p } = useReadingPreferences();
  const { mode, riwayah } = preferences, width = useCoverWidth();
  return <>
    <Section title={t('settings.riwayah.title')} palette={p}>
      <View accessibilityRole="radiogroup" accessibilityLabel={t('settings.riwayah.title')} style={s.pair}>
        {(['warsh', 'hafs'] as const).map((id) => <RiwayahBook key={id} id={id} width={width} selected={riwayah === id} palette={p} onPress={() => update({ riwayah: id })} />)}
      </View>
      <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 21, textAlign: 'center' }}>{t('settings.riwayah.savedSeparately')}</Text>
    </Section>
    <View style={{ gap: 14 }}>
      <View style={s.head}>
        <Text accessibilityRole="header" style={{ color: p.foreground, fontSize: 20, lineHeight: 34, fontFamily: 'ReaderNaskhBold' }}>{t('settings.mode.title')}</Text>
        <WordChoice label={t('settings.mode.title')} value={mode} onChange={(value) => update({ mode: value })} size={17} palette={p}
          options={(['page', 'text'] as const).map((value) => ({ value, label: t(`settings.mode.${value}.label`) }))} />
      </View>
      {mode === 'text' ? <QuranTextSettings palette={p} /> : <>
        <PrintedPage riwayah={riwayah} palette={p} />
        {/* The colours are the only choice the printed pages have, and Hafs' alone have them. */}
        {riwayah === 'hafs' && <TajweedLine last palette={p} />}
      </>}
    </View>
  </>;
}

/** The foot of every tab, as a book's colophon: the app and its riwayah, its versions and its sources. */
function Colophon({ palette: p }: { palette: ReaderPalette }) {
  const { preferences: { riwayah } } = useReadingPreferences();
  return <View style={s.colophon}>
    <Rule palette={p} style={{ width: 200, marginBottom: 10 }} />
    <Text style={{ color: p.foreground, fontSize: 19, lineHeight: 31, fontFamily: 'ReaderNaskhBold' }}>{t('common.appName')}</Text>
    <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 21 }}>{t('common.riwayahOf', { riwayah: RIWAYAT[riwayah].label })}</Text>
    <View style={s.links}>
      <WordButton icon="smartphone" onPress={() => router.push('/updates')} palette={p}>{t('updates.title')}</WordButton>
      <WordButton icon="book" onPress={() => router.push('/credits')} palette={p}>{t('settings.footer.credits')}</WordButton>
    </View>
  </View>;
}

const s = StyleSheet.create({
  root: { flex: 1, ...Platform.select({ native: { direction: 'rtl' as const } }) },
  tabScroll: { width: '100%', maxWidth: readerLayout.maxWidth, alignSelf: 'center', flexGrow: 0 },
  band: { paddingHorizontal: 0, paddingTop: 0, paddingBottom: 6 },
  tabs: { flexGrow: 1, paddingHorizontal: 8 },
  tab: { flexGrow: 1, alignItems: 'center', paddingTop: 2, paddingHorizontal: 6, minHeight: 44 },
  tabLabel: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pair: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  head: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 16 },
  colophon: { alignItems: 'center', paddingTop: 6 },
  links: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 28, marginTop: 6 },
});
