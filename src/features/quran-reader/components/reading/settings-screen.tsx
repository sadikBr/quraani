import { OpenPage } from '@/components/craft/surface';
import { useState } from 'react';
import { RIWAYAT, type Riwayah } from '../../riwayat';
import { router, useLocalSearchParams } from 'expo-router';
import { Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StatusBar } from 'expo-status-bar';
import { ArabicText as Text } from '@/components/arabic-text';
import { SwitchMark } from '@/components/ui';
import { SwipePages, useSwipeTabs } from '@/components/swipe-tabs';
import { BrushStroke, Rule } from '@/components/craft/marks';
import { page, PageHeader, Row, RowGroup, Section } from '@/components/craft/page';
import { useReadingPreferences } from '../../state/reading-preferences-provider';
import type { ReaderPalette } from '../../theme';
import { ModeLeaf, RiwayahBook } from './gilded-settings';
import { MetalPicker } from './metal-picker';
import { ReaderThemePicker } from './reader-theme-picker';
import { ReaderIcon, type ReaderIconName } from '../ui/reader-chrome';
import { QuranTextSettings } from './quran-text-settings';
import { readerLayout } from '../../design';
import { RecitationSettings } from '@/features/recitation/recitation-settings';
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
 * The settings, a tab per subject. The page's title in Naskh with the way back to the mushaf,
 * then the tabs written as words, the chosen one underlined with the gold brush (as on the home
 * screen). A swipe moves between the tabs like the home screen's (the next tab lies to the left);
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
  // All five names on a narrow phone, without their icons.
  const narrow = useWindowDimensions().width < 380;
  // The swipe's gesture needs a gesture root; the app's stack screens have none of their own.
  return <GestureHandlerRootView style={{ flex: 1 }}><SafeAreaView style={[s.root, { backgroundColor: p.background }]}>
    <StatusBar style={darkHead(p, dark) ? 'light' : 'dark'} />
    <PageHeader back={back}
      title={t('common.settings')} palette={p} />
    <View>
      {/* Laid out evenly across the page; a large text size lets the row scroll instead of clipping. */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="tablist" accessibilityLabel={t('settings.tabs.label')}
        style={s.tabScroll} contentContainerStyle={[s.tabs, narrow && { paddingHorizontal: 4 }]}>
        {tabs.map(({ value, label, icon }) => {
          const active = value === tab;
          return <Pressable key={value} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected: active }} aria-selected={active} onPress={() => open(value)}
            style={({ pressed }) => [s.tab, narrow && { paddingHorizontal: 3 }, { opacity: pressed && !active ? 0.6 : 1 }]}>
            <View style={s.tabLabel}>
              {!narrow && <ReaderIcon name={icon} color={active ? p.ornament : p.mutedForeground} size={16} />}
              <Text numberOfLines={1} style={{ color: active ? p.foreground : p.mutedForeground, fontSize: 17, lineHeight: 30, fontFamily: active ? 'ReaderNaskhBold' : 'ReaderNaskhSemibold' }}>{label}</Text>
            </View>
            <BrushStroke on={active} width={narrow ? 40 : 56} color={p.ornament} />
          </Pressable>;
        })}
      </ScrollView>
    </View>
    <SwipePages pages={pages} render={(id) => <SettingsPage tab={id} />} />
  </SafeAreaView></GestureHandlerRootView>;
}

/**
 * One tab's settings, with the app's colophon below.
 */
function SettingsPage({ tab }: { tab: SettingsTab }) {
  const { preferences, update, palette: p } = useReadingPreferences();
  return <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[page.content, { paddingTop: 20 }]}>
    {tab === 'prayers' && <View style={s.intro}>
      <Text accessibilityRole="header" style={{ color: p.foreground, fontSize: 22, lineHeight: 36, fontFamily: 'ReaderNaskhBold' }}>{t('settings.intro.prayers.title')}</Text>
      <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 22 }}>{t('settings.intro.prayers.detail')}</Text>
    </View>}
    {tab === 'offline' && <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 22 }}>{t('settings.intro.offline')}</Text>}
    {tab === 'reading' && <OpenPage palette={p}><ReadingSettings /></OpenPage>}
    {tab === 'recitation' && <OpenPage palette={p}><RecitationSettings palette={p} /></OpenPage>}
    {tab === 'prayers' && <PrayerSettings />}
    {tab === 'offline' && <OpenPage palette={p}><OfflineSettings /></OpenPage>}
    {tab === 'appearance' && <>
      <Section title={t('settings.metal.title')} palette={p}><MetalPicker metal={preferences.metal} onChange={(metal) => update({ metal })} palette={p} /></Section>
      <Section title={t('settings.appearance.title')} palette={p}><ReaderThemePicker appearance={preferences.appearance} auto={preferences.auto} metal={preferences.metal} onChange={update} palette={p} /></Section>
    </>}
    <Colophon palette={p} />
  </ScrollView>;
}

/** The width of the reading tab's pairs of choices: two arches side by side, never wider than a hand's span. */
export function useChoiceWidth() {
  const { width } = useWindowDimensions();
  const inner = Math.min(width, readerLayout.maxWidth) - 32;
  return Math.min(196, Math.floor((inner - 12) / 2));
}

/** The reading tab: the riwayah, the reading mode, then how the Quran text looks. */
function ReadingSettings() {
  const { preferences, update, palette: p } = useReadingPreferences();
  const { mode, textLayout, riwayah } = preferences;
  const width = useChoiceWidth();
  return <>
    <Section title={t('settings.riwayah.title')} palette={p}>
      <View accessibilityRole="radiogroup" accessibilityLabel={t('settings.riwayah.title')} style={s.pair}>
        {(['warsh', 'hafs'] as const).map((id) => <RiwayahArch key={id} id={id} width={width} selected={riwayah === id} palette={p} onPress={() => update({ riwayah: id })} />)}
      </View>
      <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 20 }}>{t('settings.riwayah.savedSeparately')}</Text>
    </Section>
    <Section title={t('settings.mode.title')} palette={p}>
      <View accessibilityRole="radiogroup" accessibilityLabel={t('settings.mode.title')} style={s.pair}>
        {(['page', 'text'] as const).map((value) => <ModeLeaf key={value} mode={value} flowing={textLayout === 'flowing'} selected={mode === value} palette={p} onPress={() => update({ mode: value })} />)}
      </View>
      {riwayah === 'warsh' && mode === 'text' && <RowGroup palette={p}>
        <Row title={t('settings.mode.thumun.label')} detail={t('settings.mode.thumun.detail', { count: 480 })} label={t('settings.mode.thumun.label')} hint={t('settings.mode.thumun.detail', { count: 480 })}
          role="switch" selected={preferences.thumunPages} onPress={() => update({ thumunPages: !preferences.thumunPages })}
          trailing={<SwitchMark checked={preferences.thumunPages} palette={p} />} palette={p} />
      </RowGroup>}
    </Section>
    <Section title={t('settings.groups.text.title')} palette={p}>
      {(mode === 'page') && <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 20, marginTop: -4 }}>
        {riwayah === 'warsh' && mode === 'page' ? `${t('settings.groups.text.detail')} ${t('settings.groups.text.pagesStay')}` : t('settings.groups.text.detail')}
      </Text>}
      <QuranTextSettings palette={p} />
    </Section>
  </>;
}


/**
 * A riwayah, as a niche holding the choice: the one read is lit (a deep arched tile, a check in its
 * medallion), the other waits, drawn in gold line with its medallion empty.
 */
export function RiwayahArch({ id, width: w, selected, palette: p, onPress }: { id: Riwayah; width: number; selected: boolean; palette: ReaderPalette; onPress: () => void }) {
  return <RiwayahBook id={id} width={w} selected={selected} palette={p} onPress={onPress} />;
}



/** The foot of every tab, as a book's colophon: that the choices keep themselves, the app and its riwayah, and the sources. */
function Colophon({ palette: p }: { palette: ReaderPalette }) {
  const { preferences: { riwayah } } = useReadingPreferences();
  return <View style={s.colophon}>
    <View style={s.saved}><ReaderIcon name="done" color={p.mutedForeground} size={14} /><Text style={{ color: p.mutedForeground, fontSize: 12 }}>{t('settings.footer.autoSaved')}</Text></View>
    <Rule palette={p} style={{ width: 132, marginVertical: 12 }} />
    <Text style={{ color: p.mutedForeground, fontSize: 12 }}>{t('common.appName')} · {t('common.riwayahOf', { riwayah: RIWAYAT[riwayah].label })}</Text>
    <View style={s.links}>
      <Pressable accessibilityRole="link" onPress={() => router.push('/updates')} style={s.source}>
        <Text style={{ color: p.mutedForeground, fontSize: 12, textDecorationLine: 'underline' }}>{t('updates.title')}</Text>
      </Pressable>
      <Pressable accessibilityRole="link" onPress={() => router.push('/credits')} style={s.source}>
        <Text style={{ color: p.mutedForeground, fontSize: 12, textDecorationLine: 'underline' }}>{t('settings.footer.credits')}</Text>
      </Pressable>
    </View>
  </View>;
}

const s = StyleSheet.create({
  root: { flex: 1, ...Platform.select({ native: { direction: 'rtl' as const } }) },
  tabScroll: { width: '100%', maxWidth: readerLayout.maxWidth, alignSelf: 'center', flexGrow: 0 },
  tabs: { flexGrow: 1, paddingHorizontal: 8 },
  tab: { flexGrow: 1, alignItems: 'center', paddingTop: 2, paddingHorizontal: 6, minHeight: 44 },
  tabLabel: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  intro: { gap: 2, marginBottom: -6 },
  pair: { flexDirection: 'row', justifyContent: 'center', gap: 12 },
  mode: { flex: 1, minWidth: 0, gap: 8, paddingVertical: 14, paddingHorizontal: 8, borderRadius: 13 },
  colophon: { alignItems: 'center', paddingTop: 6, gap: 2 },
  saved: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  links: { flexDirection: 'row', gap: 20 },
  source: { minHeight: 44, justifyContent: 'center' },
});
