import { Surface } from '@/components/craft/surface';
import { memo, useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Svg, { G, Path } from 'react-native-svg';
import { ArabicText as Text } from '@/components/arabic-text';
import { Emblem, type EmblemName } from '@/components/craft/art';
import { page, PageBar } from '@/components/craft/page';
import { ArchPanel } from '@/components/craft/panels';
import { Alert, Button, Empty, Progress } from '@/components/ui';
import { hearingSupported } from '@/features/hearing/listener';
import { shortDate } from '@/features/plans/presentation';
import { usePracticeContent } from '@/features/practice/content';
import { choosePlaces } from '@/features/practice/engine';
import { usePractice } from '@/features/practice/provider';
import { usePracticeRiwayah } from '@/features/practice/riwayah';
import { placeLabel, useOpenInMushaf } from '@/features/practice/session-screen';
import { PrayerSheet } from '@/features/prayers/sheet';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-chrome';
import { mixColor, readerLayout, readerShape, withAlpha } from '@/features/quran-reader/design';
import type { Riwayah } from '@/features/quran-reader/riwayat';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { contentStorage } from '@/features/quran-reader/storage/content-storage';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { formatList, formatNumber, t } from '@/i18n';
import { JuzStars, MemorizedChest } from './chest';
import { FlowerDrawing, petalAngle, petalColor } from './flower';
import { bloomed, neediest, snapshot, stageOf, type Flower, type Stage } from './garden';
import { STRENGTHS, type PageStrength, type Strength } from './strength';
import { useGarden } from './use-garden';

const nativeDriver = Platform.OS !== 'web';
const COLUMNS = 3, ROW = 134;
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
  const opened = useMemo(() => pages && before ? bloomed(pages, before[riwayah]) : [], [pages, before, riwayah]);
  const fresh = useMemo(() => new Set(opened.map((x) => x.juz)), [opened]);
  const chosen = flowers?.find((x) => x.juz === juz);
  const none = pages?.every((x) => x.strength === 'none');
  return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar title={p.gilding ? t('map.gilded.title') : t('map.title')} back={{ label: t('common.back'), onPress: () => router.canGoBack() ? router.back() : router.replace('/home') }} palette={p} />
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[page.content, { gap: 20 }]}>
      {error ? <Alert variant="destructive" palette={p} action={<Button variant="outline" size="sm" palette={p} icon="restore" onPress={retry}>{t('common.retry')}</Button>}>{error}</Alert>
        : !pages || !flowers ? <ActivityIndicator color={p.mutedForeground} style={{ marginVertical: 40 }} />
        : none ? <Empty icon="flower" palette={p} title={t('map.empty')} description={t('map.emptyDetail')}>
          <Button size="lg" icon="plus" palette={p} block onPress={() => router.push('/plans/new')}>{t('map.emptyAction')}</Button>
        </Empty> : p.gilding ? <GildedMap flowers={flowers} pages={pages} only={only} onOnly={setOnly} onOpen={setJuz} /> : <>
          <Growth flowers={flowers} pages={pages} opened={opened.length} />
          <Surface palette={p}>
            <Care pages={pages} />
            <Legend pages={pages} only={only} onOnly={setOnly} />
          </Surface>
          <Garden flowers={flowers} fresh={fresh} only={only} onOpen={setJuz} />
        </>}
    </ScrollView>
    {chosen && <JuzSheet key={chosen.juz} flower={chosen} onClose={() => setJuz(null)} />}
  </SafeAreaView>;
}

/** The same in the gilding design: the volumes in their chest, the page to look after, and what is memorized by how well it is known. */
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

/** What the garden has grown to: its name, the pages memorized, and how far the next one is. */
function Growth({ flowers, pages, opened }: { flowers: Flower[]; pages: PageStrength[]; opened: number }) {
  const { palette: p } = useReadingPreferences();
  const { stage, next, left, progress } = stageOf(flowers);
  const known = pages.filter((x) => x.memorized).length;
  const way = next ? t('map.stages.next', { count: left, stage: t(`map.stages.${next}`) }) : t('map.stages.last');
  return <ArchPanel palette={p} contentStyle={{ alignItems: 'center', gap: 4, paddingBottom: 18 }}>
    <View style={[s.emblem, { backgroundColor: withAlpha(p.ornament, 0.14), borderColor: withAlpha(p.ornament, 0.5) }]}><Emblem name={stageEmblems[stage]} size={34} color={p.ornament} /></View>
    <Text style={{ color: p.mutedForeground, fontSize: 13 }}>{t('map.stages.now')}</Text>
    <Text accessibilityRole="header" style={{ color: p.foreground, fontSize: 30, lineHeight: 48, fontFamily: 'ReaderNaskhBold' }}>{t(`map.stages.${stage}`)}</Text>
    <Text style={{ color: p.foreground, fontSize: 15, lineHeight: 24, fontWeight: '600' }}>{t('map.known', { pages: t('map.pages', { count: known }) })}</Text>
    <View style={{ alignSelf: 'stretch', gap: 6, marginTop: 10 }}>
      <Progress value={progress} palette={p} height={10} label={way} />
      <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 20, textAlign: 'center' }}>{way}</Text>
    </View>
    {opened > 0 && <View accessibilityLiveRegion="polite" style={[s.opened, { backgroundColor: withAlpha(p.success, 0.13) }]}>
      <ReaderIcon name="flower" color={p.success} size={17} />
      <Text style={{ flexShrink: 1, color: p.success, fontSize: 14, lineHeight: 22, fontWeight: '600' }}>{t('map.opened', { count: opened })}</Text>
    </View>}
  </ArchPanel>;
}

/** The page to look after today, one tap away. */
function Care({ pages }: { pages: PageStrength[] }) {
  const { palette: p } = useReadingPreferences();
  const { riwayah } = usePracticeRiwayah();
  const { index } = usePracticeContent(riwayah);
  const recite = useRecitePage();
  const open = useOpenInMushaf(riwayah);
  const x = neediest(pages);
  if (!index) return null;
  if (!x) return <View style={s.care}>
    <ReaderIcon name="done" color={p.success} size={24} />
    <Text style={{ flex: 1, color: p.foreground, fontSize: 15, lineHeight: 24, fontWeight: '600' }}>{t('map.care.none')}</Text>
  </View>;
  const why = x.strength === 'due' ? x.last ? t('map.last', { date: shortDate(x.last) }) : t('map.never') : t(`map.strength.${x.strength}`);
  return <View style={s.care}>
    <View style={[s.careMark, { backgroundColor: petalColor(x.strength, p) }]}><Emblem name="drop" size={24} color={p.card} /></View>
    <View style={{ flex: 1, minWidth: 0 }}>
      <Text style={{ color: p.mutedForeground, fontSize: 12, lineHeight: 18 }}>{t('map.care.title')}</Text>
      <Text style={{ color: p.foreground, fontSize: 16, lineHeight: 26, fontWeight: '600' }}>{formatList([t('map.page', { page: x.page }), index.surahNames[index.ayahs[x.start].surahNumber]])}</Text>
      <Text style={{ color: p.mutedForeground, fontSize: 12, lineHeight: 18 }}>{why}</Text>
    </View>
    <Button icon="practice" palette={p} label={formatList([t('map.recite'), t('map.page', { page: x.page })])} onPress={() => { if (!recite(x)) open(index, x.start); }}>{t('map.care.action')}</Button>
  </View>;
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

/** The flowers along their vine, which winds from the first to the last, right to left, then back. */
function Garden({ flowers, fresh, only, onOpen }: { flowers: Flower[]; fresh: ReadonlySet<number>; only: Strength | null; onOpen: (juz: number) => void }) {
  const { palette: p } = useReadingPreferences();
  const window = useWindowDimensions().width;
  const width = Math.min(window, readerLayout.maxWidth) - 32, column = width / COLUMNS;
  const size = Math.min(ROW - 14, column * 0.97);
  const [still, setStill] = useState(false);
  useEffect(() => { void AccessibilityInfo.isReduceMotionEnabled().then(setStill); }, []);
  // Places are physical, as the vine's drawing is: laid out left to right, since native swaps `left`
  // and `right` in the app's right-to-left layout. Where each flower stands: rows run from the right, and the next one back from the left; the middle one a little lower.
  const places = useMemo(() => flowers.map((_, i) => {
    const row = Math.floor(i / COLUMNS), step = i % COLUMNS, from = row % 2 ? step : COLUMNS - 1 - step;
    return { x: column * (from + 0.5), y: ROW * (row + 0.5) + (step === 1 ? 10 : 0) };
  }), [flowers, column]);
  const rows = Math.ceil(flowers.length / COLUMNS);
  const vine = places.map(({ x, y }, i) => {
    if (!i) return `M ${x} ${y}`;
    const a = places[i - 1];
    // Down to the next row, the vine swings out at the edge.
    if (i % COLUMNS === 0) { const out = x > width / 2 ? 1 : -1; return `C ${a.x + out * column * 0.42} ${a.y + ROW * 0.2} ${x + out * column * 0.42} ${y - ROW * 0.2} ${x} ${y}`; }
    return `Q ${(a.x + x) / 2} ${(a.y + y) / 2 + (i % 2 ? 16 : -12)} ${x} ${y}`;
  }).join(' ');
  const leaves = places.slice(1).flatMap(({ x, y }, i) => {
    const a = places[i];
    if ((i + 1) % COLUMNS === 0) return [];
    const mx = (a.x + x) / 2, my = (a.y + y) / 2 + ((i + 1) % 2 ? 8 : -6), up = i % 2 ? 1 : -1;
    return [`M ${mx} ${my} q 5 ${-12 * up} 0 ${-19 * up} q -11 ${7 * up} 0 ${19 * up} Z`, `M ${mx + 5} ${my} q 13 ${3 * up} 17 ${11 * up} q -13 ${4 * up} -17 ${-11 * up} Z`];
  });
  const green = mixColor(p.success, p.ornament, 0.35);
  return <View style={{ height: rows * ROW + 10, marginTop: 4, direction: 'ltr' }}>
    <Svg width={width} height={rows * ROW + 10} style={StyleSheet.absoluteFill} aria-hidden>
      <Path d={vine} stroke={withAlpha(green, 0.45)} strokeWidth={3} strokeLinecap="round" fill="none" />
      <G>{leaves.map((d, i) => <Path key={i} d={d} fill={withAlpha(green, 0.4)} />)}</G>
    </Svg>
    {flowers.map((flower, i) => <GardenFlower key={flower.juz} flower={flower} order={i} size={size} left={places[i].x - size / 2} top={places[i].y - size / 2} fresh={fresh.has(flower.juz)} still={still} only={only} palette={p} onOpen={onOpen} />)}
  </View>;
}

/** One flower: it opens into place, sways when some of it was mastered since the last visit, and opens its juz'. */
const GardenFlower = memo(function GardenFlower({ flower, order, size, left, top, fresh, still, only, palette: p, onOpen }: {
  flower: Flower; order: number; size: number; left: number; top: number; fresh: boolean; still: boolean; only: Strength | null; palette: ReaderPalette; onOpen: (juz: number) => void;
}) {
  const [grown] = useState(() => new Animated.Value(0));
  const [sway] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (still) { grown.setValue(1); return; }
    const animation = Animated.spring(grown, { toValue: 1, delay: Math.min(order, 14) * 45, speed: 9, bounciness: 9, useNativeDriver: nativeDriver });
    animation.start();
    return () => animation.stop();
  }, [grown, order, still]);
  useEffect(() => {
    if (!fresh || still) return;
    const animation = Animated.loop(Animated.sequence([1, -1, 0].map((toValue) => Animated.timing(sway, { toValue, duration: 520, easing: Easing.inOut(Easing.sin), useNativeDriver: nativeDriver }))), { iterations: 4 });
    animation.start();
    return () => animation.stop();
  }, [fresh, still, sway]);
  const parts = STRENGTHS.flatMap((x) => { const count = flower.pages.filter((y) => y.strength === x).length; return count ? [`${t(`map.strength.${x}`)}: ${t('map.pages', { count })}`] : []; });
  const heart = size * 0.34;
  return <Animated.View style={{ position: 'absolute', left, top, width: size, height: size, opacity: grown, transform: [{ scale: grown }, { rotate: sway.interpolate({ inputRange: [-1, 1], outputRange: ['-9deg', '9deg'] }) }] }}>
    <Pressable accessibilityRole="button" accessibilityLabel={t('map.juzLabel', { juz: t('map.juz', { juz: flower.juz }), detail: parts.length ? formatList([...(flower.complete ? [t('map.complete')] : []), ...parts]) : t('map.strength.none') })} accessibilityHint={t('map.juzHint')}
      onPress={() => onOpen(flower.juz)} style={({ pressed }) => ({ width: size, height: size, transform: [{ scale: pressed ? 0.93 : 1 }] })}>
      <FlowerDrawing pages={flower.pages} size={size} complete={flower.complete} palette={p} only={only} />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
        <Text style={{ width: heart, textAlign: 'center', color: flower.complete ? p.background : flower.known ? p.foreground : p.mutedForeground, fontSize: Math.round(size * 0.16), lineHeight: Math.round(size * 0.27), fontFamily: 'ReaderNaskhBold' }}>{formatNumber(flower.juz)}</Text>
      </View>
      {fresh && <View style={[s.new, { backgroundColor: p.success, borderColor: p.background }]}><ReaderIcon name="sparkle" color={p.background} size={12} /></View>}
    </Pressable>
  </Animated.View>;
});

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
    {p.gilding ? <JuzStars pages={pages} chosen={chosen} onChoose={(x) => { setChosen(x); setMessage(''); }} width={width} palette={p} /> : <Animated.View accessibilityRole="radiogroup" accessibilityLabel={t('map.petals')} style={{ width, height: width, alignSelf: 'center', direction: 'ltr' /* the numbers lie on the petals as drawn */, transform: [{ scale: turned.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }, { rotate: turned.interpolate({ inputRange: [0, 1], outputRange: ['-35deg', '0deg'] }) }] }}>
      <FlowerDrawing pages={pages} size={width} complete={flower.complete} palette={p} chosen={chosen} />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
        <Text style={{ color: flower.complete ? p.background : p.foreground, fontSize: 38, lineHeight: 62, fontFamily: 'ReaderNaskhBold' }}>{formatNumber(flower.juz)}</Text>
      </View>
      {pages.map((x, i) => {
        const a = petalAngle(i, pages.length), known = x.strength !== 'none', r = width / 2 * (known ? 0.7 : 0.75), hit = 38, on = x.page === chosen;
        return <Pressable key={x.page} accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on} accessibilityLabel={t('map.pageLabel', { page: t('map.page', { page: x.page }), state: t(`map.strength.${x.strength}`) })}
          onPress={() => { setChosen(x.page); setMessage(''); }} style={{ position: 'absolute', left: width / 2 + r * Math.cos(a) - hit / 2, top: width / 2 + r * Math.sin(a) - hit / 2, width: hit, height: hit, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: x.strength === 'strong' || x.strength === 'weak' ? p.background : x.strength === 'shaky' ? DARK : on || known ? p.foreground : p.mutedForeground, fontSize: 11, lineHeight: 16, fontWeight: on ? '800' : '600' }}>{formatNumber(x.page)}</Text>
        </Pressable>;
      })}
    </Animated.View>}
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

/** Ink on amber, in any theme. */
const DARK = '#1C1917';

const s = StyleSheet.create({
  emblem: { width: 62, height: 62, borderRadius: 31, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  opened: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 7, borderRadius: readerShape.pill, marginTop: 10 },
  care: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  careMark: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12 },
  key: { flexBasis: '46%', flexGrow: 1, minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 13, height: 13, borderRadius: 7 },
  new: { position: 'absolute', top: 4, right: 6, width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  detail: { gap: 4 },
});
