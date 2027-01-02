import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Platform, Pressable, ScrollView, StyleSheet, Vibration, View, type GestureResponderEvent } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { useKeepAwakeWhileShown } from '@/hooks/use-keep-awake-while-shown';
import Svg, { Circle, Defs, G, Path, RadialGradient, Stop } from 'react-native-svg';
import { GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import { besideStyle, createPager, useRecentre } from '@/components/pager';
import { useGroundPalette, useMetal } from '@/components/gilding/context';
import { useSvgId } from '@/components/gilding/metal';
import { gild, METALS } from '@/features/quran-reader/gilding';
import { CollectionShamsa, CounterFace, FootButton, HeadButton, SessionFoot, SessionHead } from './gilded-adhkar';
import { ArabicText as Text } from '@/components/arabic-text';
import { Alert, Button } from '@/components/ui';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { readerLayout, readerShape, withAlpha } from '@/features/quran-reader/design';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-chrome';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { useReaderContent } from '@/features/quran-reader/hooks/use-reader-content';
import { useQuranFont } from '@/features/quran-reader/hooks/use-quran-font';
import type { Quran } from '@/lib/quranpedia/types';
import { t } from '@/i18n';
import { collections, isCollectionId, type CollectionId, type Dhikr } from './content';
import { countsOn, nextUnfinished, progressOf, TEXT_SCALES } from './progress';
import { useAdhkar } from './provider';
import { dismissClipError, stopClip, toggleClip, useClip } from './audio';
import { AdhkarIndexSheet } from './adhkar-index-sheet';
import { DhikrText } from './dhikr-text';
import { QuranDhikr } from './dhikr-quran';
import { quranReadings, readingLength, resolveReading } from './quran';
import { beadLayout } from './thread';

/** The mushaf in the chosen riwayah, and its font, for the Quran adhkar. */
interface Mushaf { quran: Quran; fontFamily: string; display: (text: string) => string }

const nativeDriver = Platform.OS !== 'web';
/** A short tick for each count and a firmer one when a dhikr is done (Android; iOS ignores lengths). */
const buzz = (done: boolean) => { if (Platform.OS === 'android') Vibration.vibrate(done ? 40 : 12); };
/** The ring around the bead of the dhikr shown, and the height of the string of beads. */
const HALO = 22, BEADS_HEIGHT = 32;

/** Says the adhkar of one collection, one dhikr per page, with a counter. */
export function AdhkarSessionScreen() {
  useKeepAwakeWhileShown('adhkar');
  const { id } = useLocalSearchParams<{ id?: string }>();
  if (!isCollectionId(id)) return <MissingCollection />;
  return <Session key={id} id={id} />;
}

function MissingCollection() {
  const { palette: p } = useReadingPreferences();
  useEffect(() => { router.replace('/adhkar'); }, []);
  return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }} />;
}

/** A collection of the day being said: its counts are kept until the day ends. */
function Session({ id }: { id: CollectionId }) {
  const { state, today, step, reset } = useAdhkar();
  const clip = useClip();
  const title = t(`adhkar.collections.${id}.title`);
  return <DhikrSession title={title} items={collections[id]} counts={countsOn(state, id, today)} onStep={(key, by) => step(id, key, by)} onReset={() => reset(id)}
    sound={{ playing: clip.id === null ? null : collections[id].find((d) => d.audio === clip.id)?.key ?? null, loading: clip.loading, failed: clip.error, toggle: (dhikr) => toggleClip(dhikr.audio!), stop: stopClip, dismiss: dismissClipError }}
    words={{ back: t('adhkar.session.back'), done: t('adhkar.completed'), finished: t('adhkar.session.finishedDetail', { title }) }} home="/adhkar" />;
}

/** What hears a dhikr: which one is heard now, by its key. */
interface DhikrSound { playing: string | null; loading: boolean; failed: boolean; toggle: (dhikr: Dhikr) => void; stop: () => void; dismiss: () => void }

/**
 * Adhkar being said one after another: their name and the string of them at the top (a bead each,
 * filled once said), each dhikr on the page, and under it the counter, a ring of beads round a
 * large button that fill as it is pressed.
 */
export function DhikrSession({ title, items, counts, sound, words, home, onStep, onReset }: {
  title: string; items: readonly Dhikr[]; /** Times each was said, by its key. */ counts: Record<string, number>; sound: DhikrSound;
  words: { back: string; /** All of it was said, under the name. */ done: string; /** The same, on the closing page. */ finished: string };
  /** Where the way back leads when nothing was open before. */ home: '/adhkar' | '/ruqya'; onStep: (key: string, by: 1 | -1) => void; onReset: () => void;
}) {
  const { palette: p } = useReadingPreferences();
  const { state, setTextSize } = useAdhkar();
  // The Quran adhkar are read from the mushaf once it and its font are loaded; until then, as in the book.
  const { content } = useReaderContent();
  const font = useQuranFont();
  const quran = content?.data.quran;
  const mushaf = useMemo(() => quran && font.loaded ? { quran, fontFamily: font.fontFamily, display: font.display } : null, [quran, font.loaded, font.fontFamily, font.display]);
  const scale = TEXT_SCALES[state.textSize] ?? 1;
  const [sizing, setSizing] = useState(false);
  const progress = progressOf(items, counts);
  // The pages are the adhkar, then a closing page.
  const last = items.length;
  const [index, setIndex] = useState(() => { const first = nextUnfinished(items, counts); return first < 0 ? last : first; });
  const [indexOpen, setIndexOpen] = useState(false);
  const [translation] = useState(() => new Animated.Value(0));
  const [pager] = useState(() => createPager(translation));
  const [width, setWidth] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);
  const advance = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  Object.assign(pager.state, { index, last, width: width || 360, reduceMotion, onChange: setIndex });
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => subscription.remove();
  }, []);
  // The incoming page is centred before it paints; a recording of another dhikr stops.
  useRecentre(translation, index);
  const hush = useRef(sound.stop);
  useEffect(() => { clearTimeout(advance.current); hush.current(); }, [index]);
  useEffect(() => { const stop = hush.current; return () => { clearTimeout(advance.current); stop(); }; }, []);

  const jump = (target: number) => { clearTimeout(advance.current); setIndex(target); };
  const count = () => {
    const dhikr = items[index];
    if (!dhikr) return;
    const said = (counts[dhikr.key] ?? 0) + 1;
    if (said > dhikr.count) return;
    onStep(dhikr.key, 1);
    const done = said === dhikr.count;
    buzz(done);
    if (!done) return;
    // Move on to the next dhikr still to say, or to the closing page.
    const after = items.findIndex((d, i) => i > index && (counts[d.key] ?? 0) < d.count);
    clearTimeout(advance.current);
    advance.current = setTimeout(() => pager.go(after < 0 ? last : after), 650);
  };
  const undo = () => {
    const dhikr = items[index];
    clearTimeout(advance.current);
    if (dhikr && (counts[dhikr.key] ?? 0) > 0) { onStep(dhikr.key, -1); buzz(false); }
  };
  const dhikr = items[index];
  const pages = [index - 1, index, index + 1].filter((i) => i >= 0 && i <= last);
  const back = () => router.canGoBack() ? router.back() : router.replace(home);
  const string = <Thread items={items} counts={counts} current={index} onSelect={jump} palette={p}
    onPrevious={index > 0 ? () => pager.go(index - 1) : undefined} onNext={index < last ? () => pager.go(index + 1) : undefined} />;
  // The pager's gesture needs a gesture root; the app's stack screens have none of their own.
  return <GestureHandlerRootView style={{ flex: 1 }}><SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: p.background }}>
    <SessionHead title={title} detail={dhikr ? t('adhkar.session.position', { position: index + 1, total: last }) : progress.complete ? words.done : t('adhkar.progress', { done: progress.done, total: progress.total })}
      back={{ label: words.back, onPress: back }} palette={p} actions={<OnGround render={(on) => <>
        <HeadButton label={t('adhkar.session.textSize')} expanded={sizing} onPress={() => setSizing((open) => !open)} palette={on}><LettersMark color={sizing ? on.ornament : on.foreground} /></HeadButton>
        <HeadButton icon="index" label={t('adhkar.session.index')} onPress={() => setIndexOpen(true)} palette={on} />
      </>} />}>
      {sizing && <OnGround render={(on) => <TextSizeBar step={state.textSize} palette={on} onChange={setTextSize} />} />}
      {string}
    </SessionHead>
    {sound.failed && <View style={s.notice}><Alert variant="destructive" palette={p} action={<Button variant="outline" size="sm" palette={p} onPress={sound.dismiss}>{t('common.close')}</Button>}>{t('adhkar.audio.error')}</Alert></View>}
    <GestureDetector gesture={pager.pan}>
      <View style={s.pager} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {pages.map((page) => {
          const offset = page - index;
          return <Animated.View key={page} pointerEvents={offset ? 'none' : 'auto'} accessibilityElementsHidden={!!offset} importantForAccessibility={offset ? 'no-hide-descendants' : 'auto'}
            {...(Platform.OS === 'web' && offset ? { 'aria-hidden': true, inert: true } : {})}
            style={[StyleSheet.absoluteFill, besideStyle(translation, offset, width || 360)]}>
            {page < last
              ? <DhikrPage dhikr={items[page]} position={page + 1} total={items.length} said={counts[items[page].key] ?? 0} palette={p} scale={scale} mushaf={mushaf} />
              : <ClosingPage title={title} words={words} left={items.length - progress.done} total={items.length} onBack={back} palette={p}
                onRemaining={() => { const first = nextUnfinished(items, counts); if (first >= 0) jump(first); }} />}
          </Animated.View>;
        })}
      </View>
    </GestureDetector>
    {dhikr ? <Controls dhikr={dhikr} said={counts[dhikr.key] ?? 0} palette={p} hint={!progress.started}
      playing={sound.playing === dhikr.key} loading={sound.loading && sound.playing === dhikr.key} onListen={() => sound.toggle(dhikr)}
      onCount={count} onUndo={undo} /> : null}
    {indexOpen && <AdhkarIndexSheet title={title} items={items} counts={counts} current={index} palette={p} onClose={() => setIndexOpen(false)}
      onSelect={(target) => { setIndexOpen(false); jump(target); }}
      onRestart={() => { onReset(); setIndexOpen(false); jump(0); }} />}
  </SafeAreaView></GestureHandlerRootView>;
}

/**
 * The collection as a string of beads, a bead a dhikr: said, partly said, still to say, and the
 * one shown, larger, in a ring of its own. The beads part to give it room, so the ring never
 * crowds its neighbours however long the string is. Tapping a bead opens its dhikr; the arrows
 * at either end turn to the previous and the next.
 *
 * The string is drawn whole, at the width it is given, with the beads where `beadLayout` puts
 * them; a tap finds its bead from where it fell.
 */
function Thread({ items, counts, current, palette, onSelect, onPrevious, onNext }: {
  items: readonly Dhikr[]; counts: Record<string, number>; current: number; palette: ReaderPalette; onSelect: (index: number) => void; onPrevious?: () => void; onNext?: () => void;
}) {
  const p = useGroundPalette(palette), id = useSvgId(), metal = useMetal();
  const [width, setWidth] = useState(0);
  const beads = beadLayout(items.length, current, width, HALO + 4);
  const select = (event: GestureResponderEvent) => {
    // Native touches give where they fell in the string; a click on the web, its offset.
    const native = event.nativeEvent as GestureResponderEvent['nativeEvent'] & { offsetX?: number };
    const x = Number.isFinite(native.locationX) ? native.locationX : native.offsetX;
    if (x !== undefined && Number.isFinite(x)) onSelect(beads.at(x));
  };
  const y = BEADS_HEIGHT / 2;
  return <View style={s.thread}>
    <PageArrow label={t('adhkar.session.previous')} reversed onPress={onPrevious} palette={p} />
    <Pressable onPress={select} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} hitSlop={{ top: 8, bottom: 8 }} focusable={false} style={s.beads}
      accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" {...(Platform.OS === 'web' ? { 'aria-hidden': true } : {})}>
      {width > 0 && <Svg width={width} height={BEADS_HEIGHT} pointerEvents="none" aria-hidden>
        <Defs><RadialGradient id={`bead${id}`} cx="0.36" cy="0.28" r="0.85">{METALS[metal].dome.map(([offset, color]) => <Stop key={offset} offset={offset} stopColor={color} />)}</RadialGradient></Defs>
        <Path d={`M0 ${y}H${width}`} stroke={withAlpha(p.ornament, 0.4)} strokeWidth={1} />
        {items.map((d, i) => {
          const said = counts[d.key] ?? 0;
          const finished = said >= d.count;
          const fill = finished ? `url(#bead${id})` : said ? withAlpha(p.ornament, 0.45) : gild(p).leather.base;
          const x = beads.x(i);
          return i === current
            ? <G key={d.key}>
              <Circle cx={x} cy={y} r={HALO / 2 - 0.5} fill={withAlpha(p.ornament, 0.1)} stroke={withAlpha(p.ornament, 0.45)} strokeWidth={0.8} />
              <Circle cx={x} cy={y} r={finished ? 6.5 : 5.75} fill={fill} stroke={p.ornament} strokeWidth={finished ? 0 : 1.5} />
            </G>
            : <Circle key={d.key} cx={x} cy={y} r={Math.min(6, Math.max(4, beads.gap * 0.3))} fill={fill} stroke={finished || said ? p.ornament : withAlpha(p.ornament, 0.6)} strokeWidth={1} />;
        })}
      </Svg>}
    </Pressable>
    <PageArrow label={t('adhkar.session.next')} onPress={onNext} palette={p} />
  </View>;
}

/** Short adhkar are set large; long Quran passages smaller, and they scroll. */
const fontSize = (text: string) => text.length < 40 ? 32 : text.length < 110 ? 27 : text.length < 260 ? 24 : text.length < 600 ? 22 : 20;
/** The same for Quran passages in the mushaf's font, which looks smaller at a given size. */
const quranFontSize = (length: number) => length < 110 ? 30 : length < 260 ? 27 : length < 600 ? 25 : 22;

/**
 * One dhikr in an arched window: its number in a star at the crown (filled once it is said), the
 * dhikr in Naskh (a Quran passage as in the mushaf), the surahs it asks to read, and the book's
 * note on it, quietly, at the foot.
 */
function DhikrPage({ dhikr, palette: p, scale, mushaf }: {
  dhikr: Dhikr; position: number; total: number; said: number; palette: ReaderPalette;
  /** The chosen text size, as a share of the usual one. */
  scale: number;
  mushaf: Mushaf | null;
}) {
  const size = Math.round(fontSize(dhikr.text) * scale);
  const reading = dhikr.reading ?? quranReadings[dhikr.key];
  const passages = useMemo(() => reading && mushaf ? resolveReading(mushaf.quran, reading) : null, [reading, mushaf]);
  const words = <>
    {reading && passages && mushaf
      ? <QuranDhikr reading={reading} passages={passages} quran={mushaf.quran} fontFamily={mushaf.fontFamily} display={mushaf.display} size={Math.round(quranFontSize(readingLength(passages)) * scale)} palette={p} />
      : <DhikrText text={dhikr.text} size={size} color={p.foreground} ornament={p.ornament} justified={{ hiddenColor: p.background }} />}
    {!!dhikr.surahs?.length && <View style={s.surahs}>{dhikr.surahs.map((surah) => <SurahButton key={surah} surah={surah} palette={p} />)}</View>}
  </>;
  // The dhikr stands on the page itself, between the head and the foot.
  return <ScrollView style={{ flex: 1 }} contentContainerStyle={s.open} showsVerticalScrollIndicator={false}>
    {words}
    {!!dhikr.note && <Text style={{ color: p.mutedForeground, fontSize: 14.5, lineHeight: 23, textAlign: 'center' }}>{dhikr.note}</Text>}
    {!!dhikr.from && <Text style={{ marginTop: -8, color: p.ornament, fontSize: 14, lineHeight: 22, fontWeight: '600', textAlign: 'center' }}>{dhikr.from}</Text>}
  </ScrollView>;
}

/**
 * The letter ʿayn of the Naskh font (Noto Naskh Arabic Bold), in font units with y downwards and
 * the baseline at 0: from x 83 to 613, and from y -475 (its head) to 301 (its tail).
 */
const AYN = 'M367 301Q289 301 232 273Q175 245 144 193Q113 141 113 71Q113 -37 188 -118Q156 -133 132 -158Q107 -182 95 -209Q83 -236 83 -261Q83 -291 94 -326Q106 -360 126 -392Q147 -423 172 -444Q209 -475 250 -475Q285 -475 323 -452Q361 -429 402 -382L381 -342Q351 -354 325 -360Q299 -365 276 -365Q241 -365 214 -358Q186 -350 154 -333Q157 -279 190 -243Q224 -207 281 -193Q325 -219 373 -240Q421 -262 475 -280Q486 -264 486 -229Q486 -208 478 -192Q469 -175 450 -162Q442 -156 424 -148Q406 -139 379 -128Q292 -94 249 -66Q206 -38 185 -5Q175 11 170 29Q164 47 164 65Q164 122 216 154Q269 186 369 186Q389 186 410 184Q431 183 453 180Q474 177 511 170Q548 162 600 150L613 192Q527 245 462 273Q398 301 367 301Z';
/** The two letters' scales (font units to points), and the space between them. */
const AYN_LARGE = 0.0205, AYN_SMALL = 0.0135, AYN_GAP = 2.5;
const AYN_ICON = { width: 530 * (AYN_LARGE + AYN_SMALL) + AYN_GAP, height: 776 * AYN_LARGE, baseline: 475 * AYN_LARGE };


/** The two letters, read from the right: the small, then the large. */
export function LettersMark({ color }: { color: string }) {
  const { width, height, baseline } = AYN_ICON;
  return <Svg width={width} height={height} aria-hidden>
    <Path d={AYN} fill={color} transform={`translate(${width - 613 * AYN_SMALL} ${baseline}) scale(${AYN_SMALL})`} />
    <Path d={AYN} fill={color} transform={`translate(${-83 * AYN_LARGE} ${baseline}) scale(${AYN_LARGE})`} />
  </Svg>;
}
/** Draws with the palette of what lies under it. */
export function OnGround({ render }: { render: (palette: ReaderPalette) => ReactNode }) {
  const { palette } = useReadingPreferences();
  return render(useGroundPalette(palette));
}

/** Smaller and larger, with the steps between them as beads that grow; the window behind changes at once. */
export function TextSizeBar({ step, palette: p, onChange }: { step: number; palette: ReaderPalette; onChange: (step: number) => void }) {
  const last = TEXT_SCALES.length - 1;
  return <View style={[s.sizeBar, { borderWidth: 0 }]}>
    <Button size="sm" variant="outline" palette={p} icon="minus" label={t('adhkar.session.smaller')} disabled={step <= 0} onPress={() => onChange(step - 1)} />
    <View accessible accessibilityLabel={t('adhkar.session.textSizeValue', { step: step + 1, total: last + 1 })} style={s.sizeMiddle}>
      <Text style={{ color: p.mutedForeground, fontSize: 12 }}>{t('adhkar.session.textSize')}</Text>
      <View style={s.sizeSteps}>
        <View style={[s.sizeString, { backgroundColor: withAlpha(p.ornament, 0.4) }]} />
        {TEXT_SCALES.map((_, i) => {
          const size = 6 + i * 2;
          return <View key={i} style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 1, borderColor: p.ornament, backgroundColor: i <= step ? p.ornament : p.background }} />;
        })}
      </View>
    </View>
    <Button size="sm" variant="outline" palette={p} icon="plus" label={t('adhkar.session.larger')} disabled={step >= last} onPress={() => onChange(step + 1)} />
  </View>;
}

function PageArrow({ label, onPress, reversed = false, palette: p }: { label: string; onPress?: () => void; reversed?: boolean; palette: ReaderPalette }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !onPress }} disabled={!onPress} onPress={onPress} hitSlop={6}
    style={({ pressed }) => [s.arrow, { opacity: onPress ? 1 : 0.25, backgroundColor: pressed ? p.accent : 'transparent' }]}>
    <View style={reversed ? { transform: [{ rotate: '180deg' }] } : undefined}><ReaderIcon name="chevron" color={p.mutedForeground} size={18} /></View>
  </Pressable>;
}


function ClosingPage({ title, words, left, total, palette: p, onRemaining, onBack }: {
  title: string; words: { back: string; done: string; finished: string }; left: number; total: number; palette: ReaderPalette; onRemaining: () => void; onBack: () => void;
}) {
  const complete = left === 0;
  return <ScrollView style={{ flex: 1 }} contentContainerStyle={s.finished} showsVerticalScrollIndicator={false}>
    <CollectionShamsa title={complete ? t('adhkar.session.finishedTitle') : title} detail={complete ? words.done : t('adhkar.progress', { done: total - left, total })} share={(total - left) / Math.max(1, total)} palette={p}
      action={complete ? undefined : t('adhkar.resume')} label={t('adhkar.session.goToRemaining')} onPress={onRemaining} />
    <Text style={{ color: p.foreground, fontSize: 17, lineHeight: 27, fontWeight: '600', textAlign: 'center' }}>{complete ? words.finished : t('adhkar.session.left', { count: left })}</Text>
    {complete ? <View style={{ alignSelf: 'stretch', paddingHorizontal: 40 }}><Button palette={p} block onPress={onBack}>{words.back}</Button></View>
      : <Text style={{ color: p.mutedForeground, fontSize: 15, lineHeight: 23, textAlign: 'center', marginTop: -10 }}>{t('adhkar.session.leftDetail')}</Text>}
  </ScrollView>;
}

const RING = 140;


/** The counter between listening and undoing: a large button in a ring of beads that fill as the dhikr is said. */
function Controls({ dhikr, said, palette: p, hint, playing, loading, onListen, onCount, onUndo }: {
  dhikr: Dhikr; said: number; palette: ReaderPalette; hint: boolean; playing: boolean; loading: boolean; onListen: () => void; onCount: () => void; onUndo: () => void;
}) {
  const [scale] = useState(() => new Animated.Value(1));
  const done = said >= dhikr.count;
  const remaining = dhikr.count - said;
  const press = () => {
    if (done) return;
    Animated.sequence([
      Animated.timing(scale, { toValue: 0.94, duration: 60, useNativeDriver: nativeDriver }),
      Animated.spring(scale, { toValue: 1, speed: 30, bounciness: 8, useNativeDriver: nativeDriver }),
    ]).start();
    onCount();
  };
  const state = done ? t('adhkar.session.done') : t('adhkar.session.remaining', { remaining, count: dhikr.count });
  const line = hint ? t('adhkar.session.hint') : t('adhkar.times', { count: dhikr.count });
  const counter = (face: (pressed: boolean) => ReactNode, style: object) => <Pressable accessibilityRole="button" accessibilityLabel={t('adhkar.session.countLabel', { state })} accessibilityHint={done ? undefined : t('adhkar.session.countHint')}
    accessibilityState={{ disabled: done }} accessibilityActions={[{ name: 'decrement', label: t('adhkar.session.undo') }]}
    onAccessibilityAction={(e) => { if (e.nativeEvent.actionName === 'decrement') onUndo(); }}
    onPress={press} onLongPress={onUndo} delayLongPress={500} style={style}>
    {({ pressed }) => <Animated.View style={[s.ring, style, { transform: [{ scale }] }]}>{face(pressed)}</Animated.View>}
  </Pressable>;
  return <SessionFoot palette={p}>
    <View style={[s.controlRow, { gap: 22 }]}>
      {dhikr.audio !== undefined || dhikr.reading ? <FootButton icon={playing ? 'pause' : 'headphones'} loading={loading} selected={playing} label={playing ? t('adhkar.audio.stop') : t('adhkar.audio.listen')} onPress={onListen} palette={p} />
        : <View style={s.sideSpacer} />}
      {counter(() => <CounterFace count={dhikr.count} said={said} palette={p} />, { width: undefined, height: undefined })}
      <FootButton icon="minus" label={t('adhkar.session.undo')} disabled={said === 0} onPress={onUndo} palette={p} />
    </View>
    {hint && <OnGround render={(on) => <Text style={{ color: on.mutedForeground, fontSize: 14, lineHeight: 21, textAlign: 'center' }}>{line}</Text>} />}
    <SafeAreaView edges={['bottom']} />
  </SessionFoot>;
}


function SurahButton({ surah, palette: p }: { surah: number; palette: ReaderPalette }) {
  const { content } = useReaderContent();
  const name = content?.data.quran.surahs.find((x) => x.number === surah)?.name;
  if (!name) return null;
  return <Pressable accessibilityRole="link" accessibilityLabel={t('adhkar.session.readSurah', { surah: name })} hitSlop={6}
    onPress={() => router.push({ pathname: '/', params: { surah: String(surah) } })}
    style={({ pressed }) => [s.surah, { backgroundColor: pressed ? withAlpha(p.ornament, 0.1) : 'transparent', borderColor: withAlpha(p.ornament, 0.6) }]}>
    <ReaderIcon name="book" color={p.ornament} size={14} />
    <Text style={{ color: p.foreground, fontSize: 13, fontWeight: '500' }}>{name}</Text>
  </Pressable>;
}

const s = StyleSheet.create({
  sizeBar: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 10, paddingVertical: 8, borderRadius: readerShape.lg, borderWidth: StyleSheet.hairlineWidth },
  sizeMiddle: { flex: 1, alignItems: 'center', gap: 4 },
  sizeSteps: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 20 },
  sizeString: { position: 'absolute', left: 4, right: 4, top: 10, height: 1 },
  thread: { flexDirection: 'row', alignItems: 'center', gap: 2, marginHorizontal: -8 },
  beads: { flex: 1, height: BEADS_HEIGHT },
  notice: { width: '100%', maxWidth: readerLayout.maxWidth, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 10 },
  pager: { flex: 1, overflow: 'hidden', width: '100%', maxWidth: readerLayout.maxWidth, alignSelf: 'center' },
  open: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 22, paddingVertical: 22, gap: 20 },
  finished: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 22, paddingBottom: 30 },
  sideSpacer: { width: 54, height: 54 },
  arrow: { width: 40, height: 40, borderRadius: readerShape.pill, alignItems: 'center', justifyContent: 'center' },
  surahs: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  surah: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36, paddingHorizontal: 12, borderRadius: readerShape.pill, borderWidth: 1 },
  note: { alignItems: 'center', gap: 6, paddingHorizontal: 8, marginTop: 4 },
  controlRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 28 },
  ring: { width: RING, height: RING, alignItems: 'center', justifyContent: 'center' },
  round: { width: 52, height: 52, borderRadius: readerShape.pill, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
