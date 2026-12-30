import { Surface } from '@/components/craft/surface';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Animated, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { type EmblemName } from '@/components/craft/art';
import { page, PageBar } from '@/components/craft/page';
import { Alert, Button, Empty } from '@/components/ui';
import { hearingSupported } from '@/features/hearing/listener';
import { shortDate } from '@/features/plans/presentation';
import { usePracticeContent } from '@/features/practice/content';
import { choosePlaces } from '@/features/practice/engine';
import { usePractice } from '@/features/practice/provider';
import { usePracticeRiwayah } from '@/features/practice/riwayah';
import { placeLabel, useOpenInMushaf } from '@/features/practice/session-screen';
import { PrayerSheet } from '@/features/prayers/sheet';
import type { Riwayah } from '@/features/quran-reader/riwayat';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { contentStorage } from '@/features/quran-reader/storage/content-storage';
import { formatList, formatNumber, t } from '@/i18n';
import { JuzStars, MemorizedChest } from './chest';
import { petalColor } from './flower';
import { neediest, snapshot, type Flower, type Stage } from './garden';
import { STRENGTHS, type PageStrength, type Strength } from './strength';
import { useGarden } from './use-garden';

const nativeDriver = Platform.OS !== 'web';
export const stageEmblems: Record<Stage, EmblemName> = { seed: 'drop', sprout: 'leaf', shrub: 'leaf', tree: 'arch', orchard: 'sun', meadow: 'star', garden: 'knot' };
/** The garden as it was last seen, by riwayah: kept on this phone only. */
const KEY = 'garden:v1';
async function lastSeen(): Promise<Partial<Record<Riwayah, string>>> {
  try { return JSON.parse(await contentStorage.getItem(KEY) ?? '{}') ?? {}; } catch { return {}; }
}

/** Recites a page: a few places of it, in a tasmee'. False when it is too short to ask about. */
function useRecitePage() {
  const { riwayah } = usePracticeRiwayah();
  const { index } = usePracticeContent(riwayah);
  const { state, begin } = usePractice();
  return (x: PageStrength) => {
    if (!index) return false;
    const options = { cue: 'complete' as const, reach: state.settings.reach, count: 5 };
    const places = choosePlaces(index, [{ start: x.start, end: x.end }], options);
    if (!places.length) return false;
    begin(riwayah, options, places, index.ayahs.length);
    router.push('/practice/session');
    return true;
  };
}

/**
 * «روضة المحفوظ»: the user's memorization as a garden. What it has grown to and what comes next,
 * the page to look after today, then the thirty juz' as flowers along a vine, a petal for each
 * page. Petals mastered since the last visit are told, and their flowers sway.
 */
export function MemorizationMapScreen() {
  const { palette: p } = useReadingPreferences();
  const { riwayah } = usePracticeRiwayah();
  const { pages, flowers, error, retry } = useGarden(riwayah);
  const [juz, setJuz] = useState<number | null>(null);
  const [only, setOnly] = useState<Strength | null>(null);
  // Compared with the garden as it was when the page opened; what is seen now is kept for the next visit.
  const [before, setBefore] = useState<Partial<Record<Riwayah, string>> | null>(null);
  useEffect(() => { let active = true; void lastSeen().then((x) => { if (active) setBefore(x); }); return () => { active = false; }; }, []);
  useEffect(() => { if (pages && before) void contentStorage.setItem(KEY, JSON.stringify({ ...before, [riwayah]: snapshot(pages) })).catch(() => {}); }, [pages, before, riwayah]);
  const chosen = flowers?.find((x) => x.juz === juz);
  const none = pages?.every((x) => x.strength === 'none');
  return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar title={t('map.gilded.title')} back={{ label: t('common.back'), onPress: () => router.canGoBack() ? router.back() : router.replace('/home') }} palette={p} />
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[page.content, { gap: 20 }]}>
      {error ? <Alert variant="destructive" palette={p} action={<Button variant="outline" size="sm" palette={p} icon="restore" onPress={retry}>{t('common.retry')}</Button>}>{error}</Alert>
        : !pages || !flowers ? <ActivityIndicator color={p.mutedForeground} style={{ marginVertical: 40 }} />
        : none ? <Empty icon="flower" palette={p} title={t('map.empty')} description={t('map.emptyDetail')}>
          <Button size="lg" icon="plus" palette={p} block onPress={() => router.push('/plans/new')}>{t('map.emptyAction')}</Button>
        </Empty> : <GildedMap flowers={flowers} pages={pages} only={only} onOnly={setOnly} onOpen={setJuz} />}
    </ScrollView>
    {chosen && <JuzSheet key={chosen.juz} flower={chosen} onClose={() => setJuz(null)} />}
  </SafeAreaView>;
}

/** The same: the volumes in their chest, the page to look after, and what is memorized by how well it is known. */
function GildedMap({ flowers, pages, only, onOnly, onOpen }: { flowers: Flower[]; pages: PageStrength[]; only: Strength | null; onOnly: (value: Strength | null) => void; onOpen: (juz: number) => void }) {
  const { palette: p } = useReadingPreferences();
  const { riwayah } = usePracticeRiwayah();
  const { index } = usePracticeContent(riwayah);
  const recite = useRecitePage();
  const open = useOpenInMushaf(riwayah);
  const x = neediest(pages), known = pages.filter((y) => y.memorized).length, whole = flowers.filter((y) => y.complete).length;
  const why = !x ? '' : x.strength === 'due' ? x.last ? t('map.last', { date: shortDate(x.last) }) : t('map.never') : t(`map.strength.${x.strength}`);
  return <>
    <Text style={{ color: p.mutedForeground, fontSize: 15, lineHeight: 24, textAlign: 'center' }}>{formatList([t('map.gilded.whole', { count: whole }), t('map.known', { pages: t('map.pages', { count: known }) })])}</Text>
    <MemorizedChest flowers={flowers} care={index ? x : null} careLabel={x && index ? formatList([t('map.page', { page: x.page }), index.surahNames[index.ayahs[x.start].surahNumber]]) : ''} careDetail={why}
      only={only} onOpen={onOpen} onCare={() => { if (index && x && !recite(x)) open(index, x.start); }} palette={p} />
    {index && !x && <Text style={{ color: p.foreground, fontSize: 16, lineHeight: 26, textAlign: 'center' }}>{t('map.gilded.none')}</Text>}
    <Surface palette={p}><Legend pages={pages} only={only} onOnly={onOnly} /></Surface>
  </>;
}



/** What each colour means and how many pages have it; tapping one brings its petals forward. */
function Legend({ pages, only, onOnly }: { pages: PageStrength[]; only: Strength | null; onOnly: (value: Strength | null) => void }) {
  const { palette: p } = useReadingPreferences();
  return <View style={s.legend}>
    {STRENGTHS.map((x) => {
      const count = pages.filter((y) => y.strength === x).length, on = only === x;
      return <Pressable key={x} accessibilityRole="button" accessibilityState={{ selected: on, disabled: !count }} aria-pressed={on} accessibilityHint={t('map.legendHint')} accessibilityLabel={formatList([t(`map.strength.${x}`), t('map.pages', { count })])}
        disabled={!count} onPress={() => onOnly(on ? null : x)}
        style={({ pressed }) => [s.key, { opacity: pressed ? 0.6 : !count || (only && !on) ? 0.45 : 1 }]}>
        <View style={[s.dot, { backgroundColor: petalColor(x, p) }]} />
        <Text numberOfLines={1} style={{ flexShrink: 1, color: p.foreground, fontSize: 14, lineHeight: 22, fontWeight: on ? '700' : '400' }}>{t(`map.strength.${x}`)}</Text>
        <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 20, fontWeight: '700' }}>{formatNumber(count)}</Text>
      </Pressable>;
    })}
  </View>;
}



/** A juz' up close: its flower with a page on each petal, and the page chosen told in words, to recite or open. */
function JuzSheet({ flower, onClose }: { flower: Flower; onClose: () => void }) {
  const { palette: p } = useReadingPreferences();
  const { riwayah } = usePracticeRiwayah();
  const { index } = usePracticeContent(riwayah);
  const recite = useRecitePage();
  const open = useOpenInMushaf(riwayah);
  const { pages } = flower;
  const [chosen, setChosen] = useState(() => (neediest(pages) ?? pages.find((x) => x.memorized) ?? pages[0]).page);
  const [message, setMessage] = useState('');
  const current = pages.find((x) => x.page === chosen) ?? pages[0];
  const width = Math.min(useWindowDimensions().width - 24, 352);
  const [turned] = useState(() => new Animated.Value(0));
  useEffect(() => { Animated.spring(turned, { toValue: 1, speed: 6, bounciness: 8, useNativeDriver: nativeDriver }).start(); }, [turned]);
  if (!index) return null;
  const total = current.end - current.start, first = index.ayahs[current.start];
  return <PrayerSheet title={t('map.juz', { juz: flower.juz })} subtitle={flower.complete ? t('map.complete') : flower.known ? t('map.known', { pages: t('map.pages', { count: flower.known }) }) : t('map.strength.none')} onClose={onClose}>
    <JuzStars pages={pages} chosen={chosen} onChoose={(x) => { setChosen(x); setMessage(''); }} width={width} palette={p} />
    <Surface palette={p} style={s.detail}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={[s.dot, { backgroundColor: petalColor(current.strength, p) }]} />
        <Text style={{ color: p.foreground, fontSize: 17, lineHeight: 30, fontFamily: 'ReaderNaskhBold' }}>{t('map.page', { page: current.page })}</Text>
        <Text numberOfLines={1} style={{ flex: 1, color: p.mutedForeground, fontSize: 13 }}>{formatList([index.surahNames[first.surahNumber], t(`map.strength.${current.strength}`)])}</Text>
      </View>
      {current.memorized > 0 && <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 21 }}>{formatList([current.memorized === total ? t('map.whole') : t('map.partly', { known: current.memorized, total }), current.last ? t('map.last', { date: shortDate(current.last) }) : t('map.never')])}</Text>}
      {current.mistakes.length > 0 && <Text style={{ color: p.foreground, fontSize: 13, lineHeight: 21 }}>{t('map.mistakes', { places: formatList(current.mistakes.slice(0, 4).map((m) => placeLabel(index, m.ordinal))) })}</Text>}
    </Surface>
    {!!message && <Alert palette={p}>{message}</Alert>}
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <View style={{ flex: 1 }}><Button icon="practice" palette={p} block onPress={() => { if (recite(current)) onClose(); else setMessage(t('map.noPlaces')); }}>{t('map.recite')}</Button></View>
      <View style={{ flex: 1 }}><Button variant="outline" icon="book" palette={p} block onPress={() => { onClose(); open(index, current.start); }}>{t('map.open')}</Button></View>
    </View>
    {hearingSupported && <Button variant="outline" icon="mic" palette={p} block onPress={() => { onClose(); router.push({ pathname: '/hearing', params: { surah: first.surahNumber, ayah: first.ayahNumber, riwayah } }); }}>{t('map.byVoice')}</Button>}
  </PrayerSheet>;
}


const s = StyleSheet.create({
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12 },
  key: { flexBasis: '46%', flexGrow: 1, minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 13, height: 13, borderRadius: 7 },
  detail: { gap: 4 },
});
