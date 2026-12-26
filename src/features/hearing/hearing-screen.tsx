import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, Animated, Easing, Linking, Platform, Pressable, ScrollView, StyleSheet, Text as QuranText, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { ArchPanel } from '@/components/craft/panels';
import { page, PageBar, Row, RowGroup, Section } from '@/components/craft/page';
import { Alert, Badge, Button, Empty, IconTile, Progress } from '@/components/ui';
import { portionAyahs, refAt, shapeOf, spanOf, surahPortion, validPortion, type Portion } from '@/features/halaqat/model';
import { PortionSheet } from '@/features/halaqat/portion-sheet';
import { portionLabel } from '@/features/halaqat/shared';
import type { PlanIndex } from '@/features/plans/engine';
import { usePracticeContent } from '@/features/practice/content';
import { usePractice } from '@/features/practice/provider';
import { placeLabel, useOpenInMushaf } from '@/features/practice/session-screen';
import { ReaderIcon, type ReaderIconName } from '@/features/quran-reader/components/ui/reader-chrome';
import { readerShape, withAlpha } from '@/features/quran-reader/design';
import { useQuranFont } from '@/features/quran-reader/hooks/use-quran-font';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { ayahWords } from '@/features/quran-reader/utils/page-practice';
import { useKeepAwakeWhileShown } from '@/hooks/use-keep-awake-while-shown';
import { t } from '@/i18n';
import { createFollower, type Followed, type HeardWord } from './follow';
import { hearingSupported, listen, ListeningError, type Listening, type ListeningProblem } from './listener';
import { MODEL_MB, modelFolder } from './model';
import { summarize, type Spot } from './results';
import { cancelDownload, checkSwitch, turnOff, turnOn, useHearing } from './store';

/** Words taken in one recitation at most: about ten pages. */
const MAX_WORDS = 1400;
/** Loudness below which nothing is heard, and how long before saying so. */
const FAINT = 0.004, FAINT_MS = 6000;
const nativeDriver = Platform.OS !== 'web';
const back = () => router.canGoBack() ? router.back() : router.replace('/home');

/**
 * «التسميع بالصوت»: choosing ayahs, reciting them from memory while the phone listens and the words
 * appear as they are said, then the places to look at again. Nothing is added to the user's record
 * until they say so, and what is told is only what was heard clearly.
 */
export function HearingScreen() {
  const { palette: p } = useReadingPreferences();
  const hearing = useHearing();
  useEffect(() => { void checkSwitch(); }, []);
  const notice = (icon: ReaderIconName, title: string) => <View style={page.content}><Empty icon={icon} palette={p} title={t('hearing.title')} description={title} /></View>;
  return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar title={t('hearing.title')} back={{ label: t('common.back'), onPress: back }} actions={<Badge palette={p}>{t('hearing.trial')}</Badge>} palette={p} />
    {!hearingSupported ? notice('mic', t('hearing.unsupported')) : hearing.stopped ? notice('info', t('hearing.stopped'))
      : !hearing.loaded ? <ActivityIndicator color={p.mutedForeground} style={{ marginTop: 40 }} />
      : hearing.on ? <Recitation /> : <Intro />}
  </SafeAreaView>;
}

/** Turned off: what it does, what it doesn't, and turning it on (with its download). */
function Intro() {
  const { palette: p } = useReadingPreferences();
  const { progress, problem } = useHearing();
  return <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={page.content}>
    <ArchPanel palette={p} contentStyle={{ alignItems: 'center', gap: 8, paddingBottom: 20 }}>
      <Rings level={null} palette={p} size={132}><ReaderIcon name="mic" color={p.primaryForeground} size={34} /></Rings>
      <Text accessibilityRole="header" style={{ color: p.foreground, fontSize: 26, lineHeight: 42, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{t('hearing.intro.title')}</Text>
      <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 23, textAlign: 'center' }}>{t('hearing.intro.detail')}</Text>
    </ArchPanel>
    <View style={{ gap: 14 }}>
      {([['finds', 'search'], ['private', 'smartphone'], ['limits', 'info']] as const).map(([key, icon]) => <View key={key} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <IconTile name={icon} palette={p} />
        <Text style={{ flex: 1, color: p.foreground, fontSize: 14, lineHeight: 23 }}>{t(`hearing.intro.points.${key}`)}</Text>
      </View>)}
    </View>
    {problem && <Alert variant="destructive" palette={p}>{t(`hearing.problems.${problem}`)}</Alert>}
    {progress === null ? <Button size="lg" icon="download" palette={p} block onPress={() => void turnOn()}>{t('hearing.intro.turnOn', { size: MODEL_MB })}</Button>
      : <View style={{ gap: 10 }}>
        <Text accessibilityLiveRegion="polite" style={{ color: p.foreground, fontSize: 14, textAlign: 'center' }}>{t('hearing.intro.downloading', { percent: Math.round(progress * 100) })}</Text>
        <Progress value={progress} palette={p} label={t('hearing.intro.downloading', { percent: Math.round(progress * 100) })} />
        <Button variant="ghost" palette={p} onPress={cancelDownload}>{t('hearing.intro.cancel')}</Button>
      </View>}
  </ScrollView>;
}

type Stage = { kind: 'choosing' } | { kind: 'preparing' } | { kind: 'listening'; finishing: boolean } | { kind: 'result'; run: number; words: readonly HeardWord[] };

function Recitation() {
  const { palette: p, preferences: { riwayah } } = useReadingPreferences();
  const params = useLocalSearchParams<{ surah?: string; ayah?: string; to?: string }>();
  const { index, error, retry } = usePracticeContent(riwayah);
  const shape = index && shapeOf(index);
  const [chosen, setChosen] = useState<Portion | null>(null);
  const [picking, setPicking] = useState(false);
  const [stage, setStage] = useState<Stage>({ kind: 'choosing' });
  const [followed, setFollowed] = useState<Followed | null>(null);
  const [problem, setProblem] = useState<ListeningProblem | null>(null);
  const [faint, setFaint] = useState(false);
  const [level] = useState(() => new Animated.Value(0));
  const listening = useRef<Listening | null>(null);
  const run = useRef(0);
  const loud = useRef(0);
  useEffect(() => () => { run.current++; listening.current?.cancel(); }, []);

  // Opened on a place: that ayah to its surah's end (or to `to`); otherwise a short surah to try.
  const asked = { surah: Number(params.surah), ayah: Number(params.ayah) || 1 }, to = { surah: asked.surah, ayah: Number(params.to) };
  const portion = chosen ?? (shape ? validPortion(shape, { from: asked, to }) ? { from: asked, to } : validPortion(shape, { from: asked, to: asked })
    ? { from: asked, to: { surah: asked.surah, ayah: shape.counts[asked.surah - 1] } } : surahPortion(shape, 93) : undefined);
  const span = shape && portion ? spanOf(shape, portion) : undefined;
  const words = useMemo(() => index && span ? index.ayahs.slice(span.start, span.end).reduce((n, a) => n + ayahWords(a.text).length, 0) : 0, [index, span?.start, span?.end]); // eslint-disable-line react-hooks/exhaustive-deps
  const long = words > MAX_WORDS;

  const begin = async () => {
    const folder = modelFolder();
    if (!index || !span || long) return;
    if (!folder) { turnOff(); return; }
    const own = ++run.current;
    setProblem(null); setFaint(false); setStage({ kind: 'preparing' });
    // Let the page say it is preparing: the whole mushaf's words are read once.
    await new Promise((done) => setTimeout(done, 50));
    const follower = createFollower(index, span.start, span.end);
    setFollowed(follower.state());
    loud.current = Date.now();
    try {
      const session = await listen(folder, {
        heard: (text, final) => { if (own === run.current && text) setFollowed(final ? follower.take(text) : follower.preview(text)); },
        level: (value) => {
          if (own !== run.current) return;
          Animated.timing(level, { toValue: Math.min(1, Math.sqrt(value) * 2.2), duration: 120, useNativeDriver: nativeDriver }).start();
          if (value > FAINT) { loud.current = Date.now(); setFaint(false); } else if (Date.now() - loud.current > FAINT_MS) setFaint(true);
        },
        problem: (kind) => {
          if (own !== run.current) return;
          listening.current = null;
          const state = follower.state();
          setProblem(kind);
          setStage(state.words.some((w) => w.status) ? { kind: 'result', run: own, words: state.words } : { kind: 'choosing' });
        },
      });
      if (own !== run.current) { session.cancel(); return; }
      listening.current = session;
      finish.current = async () => {
        setStage({ kind: 'listening', finishing: true });
        listening.current = null;
        await session.stop().catch(() => {});
        if (own === run.current) setStage({ kind: 'result', run: own, words: follower.state().words });
      };
      setStage({ kind: 'listening', finishing: false });
    } catch (e) {
      if (own !== run.current) return;
      setProblem(e instanceof ListeningError ? e.problem : 'model');
      setStage({ kind: 'choosing' });
    }
  };
  const finish = useRef<() => Promise<void>>(async () => {});

  if (error) return <View style={page.content}><Alert variant="destructive" palette={p} action={<Button variant="outline" size="sm" palette={p} icon="restore" onPress={retry}>{t('common.retry')}</Button>}>{error}</Alert></View>;
  if (!index || !shape || !portion) return <ActivityIndicator color={p.mutedForeground} style={{ marginTop: 40 }} />;
  if (stage.kind === 'listening' && followed) return <Live index={index} followed={followed} level={level} faint={faint} finishing={stage.finishing} palette={p} onFinish={() => void finish.current()} />;
  if (stage.kind === 'result') return <Result key={stage.run} index={index} words={stage.words} problem={problem} palette={p} onAgain={() => void begin()} onOther={() => { setProblem(null); setStage({ kind: 'choosing' }); }} />;
  return <>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={page.content}>
      {problem && <Alert variant="destructive" palette={p} action={problem === 'permission' ? <Button variant="outline" size="sm" palette={p} icon="settings" onPress={() => void Linking.openSettings()}>{t('common.settings')}</Button> : undefined}>{t(`hearing.problems.${problem}`)}</Alert>}
      <Section title={t('hearing.portion')} palette={p}>
        <RowGroup palette={p}><Row icon="lines" title={portionLabel(index, shape, portion)} detail={t('halaqat.ayahCount', { count: portionAyahs(shape, portion) })} hint={t('hearing.choose')} palette={p} onPress={() => setPicking(true)} /></RowGroup>
        {long && <Alert palette={p}>{t('hearing.tooLong')}</Alert>}
      </Section>
      <View style={{ alignItems: 'center', gap: 14, paddingVertical: 10 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('hearing.start')} accessibilityState={{ disabled: long || stage.kind === 'preparing' }} disabled={long || stage.kind === 'preparing'} onPress={() => void begin()}
          style={({ pressed }) => ({ opacity: long ? 0.4 : pressed ? 0.85 : 1 })}>
          <Rings level={null} palette={p} size={190}>{stage.kind === 'preparing' ? <ActivityIndicator color={p.primaryForeground} size="large" /> : <ReaderIcon name="mic" color={p.primaryForeground} size={44} />}</Rings>
        </Pressable>
        <Text accessibilityLiveRegion="polite" style={{ color: p.foreground, fontSize: 22, lineHeight: 36, fontFamily: 'ReaderNaskhBold' }}>{stage.kind === 'preparing' ? t('hearing.preparing') : t('hearing.start')}</Text>
        <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 21, textAlign: 'center', maxWidth: 300 }}>{t('hearing.tip')}</Text>
      </View>
      <RowGroup palette={p}>
        <Row icon="stop" title={t('hearing.settings.turnOff')} detail={t('hearing.settings.off', { size: MODEL_MB })} palette={p} chevron={false} disabled={stage.kind === 'preparing'} onPress={turnOff} />
      </RowGroup>
    </ScrollView>
    {picking && <PortionSheet index={index} shape={shape} value={portion} title={t('hearing.portion')} onClose={() => setPicking(false)} onSave={(value) => { setChosen(value); setPicking(false); }} />}
  </>;
}

/** Whether the phone asks for less motion. */
function useStill() {
  const [still, setStill] = useState(false);
  useEffect(() => { let active = true; void AccessibilityInfo.isReduceMotionEnabled().then((on) => { if (active) setStill(on); }); return () => { active = false; }; }, []);
  return still;
}

/** The microphone in rings that breathe while it waits, and grow with the voice (`level`) while it listens. */
function Rings({ level, size, palette: p, children }: { level: Animated.Value | null; size: number; palette: ReaderPalette; children: React.ReactNode }) {
  const [breath] = useState(() => new Animated.Value(0));
  const still = useStill();
  useEffect(() => {
    if (level || still) return;
    const loop = Animated.loop(Animated.sequence([1, 0].map((toValue) => Animated.timing(breath, { toValue, duration: 1700, easing: Easing.inOut(Easing.sin), useNativeDriver: nativeDriver }))));
    loop.start();
    return () => loop.stop();
  }, [breath, level, still]);
  const by = still ? breath : level ?? breath, core = size * 0.46;
  return <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    {[0.94, 0.72].map((share, i) => <Animated.View key={share} style={{ position: 'absolute', width: size * share, height: size * share, borderRadius: size, backgroundColor: withAlpha(p.ornament, i ? 0.2 : 0.1),
      transform: [{ scale: by.interpolate({ inputRange: [0, 1], outputRange: [level ? 0.68 : 0.88, 1.04] }) }] }} />)}
    <View style={{ width: core, height: core, borderRadius: core, alignItems: 'center', justifyContent: 'center', backgroundColor: p.primary }}>{children}</View>
  </View>;
}

const toneOf = (status: HeardWord['status'], p: ReaderPalette) => status === 'wrong' || status === 'missed' ? p.destructive : status === 'unclear' ? p.warning : p.foreground;

/** The ayahs from the recitation's own words, by ayah. */
function byAyah(words: readonly HeardWord[]) {
  const list: { ayah: number; words: { word: HeardWord; at: number }[] }[] = [];
  words.forEach((word, at) => { const last = list[list.length - 1]; if (last?.ayah === word.ayah) last.words.push({ word, at }); else list.push({ ayah: word.ayah, words: [{ word, at }] }); });
  return list;
}

/** Listening: the words come out of hiding as they are recited; how it goes is kept for the end, but for losing the place. */
function Live({ index, followed, level, faint, finishing, palette: p, onFinish }: {
  index: PlanIndex; followed: Followed; level: Animated.Value; faint: boolean; finishing: boolean; palette: ReaderPalette; onFinish: () => void;
}) {
  useKeepAwakeWhileShown('hearing');
  const font = useQuranFont();
  const [shown, setShown] = useState(false);
  const scroll = useRef<ScrollView>(null), places = useRef(new Map<number, number>()), height = useRef(0);
  const ayahs = useMemo(() => byAyah(followed.words), [followed.words]);
  const { at } = followed;
  const now = followed.words[Math.max(0, Math.min(at, followed.words.length) - 1)]?.ayah;
  const follow = useCallback(() => { const y = places.current.get(now); if (y !== undefined) scroll.current?.scrollTo({ y: Math.max(0, y - height.current * 0.3), animated: true }); }, [now]);
  useEffect(follow, [follow]);
  // The ayahs passed, and the one or two to come.
  const upTo = ayahs.findIndex((a) => a.ayah === now) + 2;
  const message = followed.elsewhere !== undefined ? t('hearing.elsewhere', { place: placeLabel(index, followed.elsewhere) }) : followed.lost ? t('hearing.lost') : faint ? t('hearing.silent') : '';
  return <View style={{ flex: 1 }}>
    <ScrollView ref={scroll} style={{ flex: 1 }} onLayout={(e) => { height.current = e.nativeEvent.layout.height; }} showsVerticalScrollIndicator={false} contentContainerStyle={[page.content, { gap: 6, paddingBottom: 60 }]}>
      {font.loaded && ayahs.slice(0, shown ? undefined : upTo).map((a) => <View key={a.ayah} onLayout={(e) => { places.current.set(a.ayah, e.nativeEvent.layout.y); if (a.ayah === now) follow(); }}>
        <QuranText accessibilityLabel={a.words.some((x) => x.at < at) ? a.words.filter((x) => x.at < at || shown).map((x) => x.word.text.trim()).join(' ') : t('hearing.hiddenLabel')} style={[s.ayah, { fontFamily: font.fontFamily, color: p.foreground }]}>
          {a.words.map(({ word, at: i }) => {
            const said = i < at;
            return <QuranText key={i} style={said ? { color: word.status === 'ok' ? p.foreground : p.mutedForeground } : shown ? { color: withAlpha(p.mutedForeground, 0.6) } : { color: 'transparent', backgroundColor: withAlpha(p.ornament, 0.13) }}>{font.display(word.text)}</QuranText>;
          })}
          {(shown || a.words[a.words.length - 1].at < at) && <QuranText style={{ color: p.ornament }}>{` ${(index.ayahs[a.ayah] as { marker?: string }).marker ?? ''}`}</QuranText>}
        </QuranText>
      </View>)}
    </ScrollView>
    <View style={[s.foot, { backgroundColor: p.background, borderColor: p.border }]}>
      <Text accessibilityLiveRegion="polite" style={{ color: message ? p.warning : p.mutedForeground, fontSize: 14, lineHeight: 22, textAlign: 'center', minHeight: 22, fontWeight: message ? '600' : '400' }}>{finishing ? t('hearing.finishing') : message || t('hearing.listening')}</Text>
      <View style={s.controls}>
        <View style={{ flex: 1 }}><Button variant="outline" icon={shown ? 'eye-off' : 'eye'} palette={p} block onPress={() => setShown(!shown)}>{shown ? t('hearing.hideText') : t('hearing.showText')}</Button></View>
        <Rings level={level} palette={p} size={104}><ReaderIcon name="mic" color={p.primaryForeground} size={24} /></Rings>
        <View style={{ flex: 1 }}><Button icon="check" palette={p} block disabled={finishing} onPress={onFinish}>{t('hearing.finish')}</Button></View>
      </View>
    </View>
  </View>;
}

/** What was heard: the places to look at, each for the user to confirm or dismiss, then the doubtful ones, and adding it to their record. */
function Result({ index, words, problem, palette: p, onAgain, onOther }: {
  index: PlanIndex; words: readonly HeardWord[]; problem: ListeningProblem | null; palette: ReaderPalette; onAgain: () => void; onOther: () => void;
}) {
  const { preferences: { riwayah } } = useReadingPreferences();
  const { record } = usePractice();
  const font = useQuranFont();
  const open = useOpenInMushaf(riwayah);
  const summary = useMemo(() => summarize(words), [words]);
  const [answers, setAnswers] = useState<Record<string, boolean>>({});
  const [saved, setSaved] = useState(false);
  const ayahs = useMemo(() => new Map(byAyah(words).map((a) => [a.ayah, a.words.map((x) => x.word)])), [words]);
  const shape = shapeOf(index);
  const key = (ayah: number) => { const ref = refAt(shape, ayah); return `${ref.surah}:${ref.ayah}`; };
  const mistaken = [...new Set(summary.spots.filter((x) => answers[x.id]).map((x) => x.ayah))];
  // An ayah whose every spot was put aside was recited right, unless some of it was not heard well.
  const dismissed = [...new Set(summary.spots.map((x) => x.ayah))].filter((ayah) => summary.spots.every((x) => x.ayah !== ayah || answers[x.id] === false)
    && ayahs.get(ayah)!.every((w) => w.status && w.status !== 'unclear'));
  const good = [...summary.clean, ...dismissed];
  const save = () => { record(riwayah, [...good.map((ayah) => ({ key: key(ayah), grade: 'good' as const })), ...mistaken.map((ayah) => ({ key: key(ayah), grade: 'wrong' as const }))]); setSaved(true); };
  const text = (ayah: number, spot?: Spot) => font.loaded && <QuranText style={[s.ayah, { fontSize: 22, lineHeight: 46, fontFamily: font.fontFamily, color: p.foreground }]}>
    {ayahs.get(ayah)!.map((w, i) => {
      const marked = spot ? w.word >= spot.first && w.word <= spot.last : w.status !== 'ok' && !!w.status;
      return <QuranText key={i} style={marked ? { color: w.status === 'unclear' ? p.foreground : toneOf(w.status, p), backgroundColor: withAlpha(toneOf(w.status, p), w.status === 'unclear' ? 0.28 : 0.13) } : undefined}>{font.display(w.text)}</QuranText>;
    })}
  </QuranText>;
  const actions = <View style={{ gap: 8 }}>
    <Button size="lg" variant={summary.ok && !saved ? 'outline' : 'default'} icon="mic" palette={p} block onPress={onAgain}>{t('hearing.result.again')}</Button>
    <Button size="lg" variant="ghost" palette={p} block onPress={onOther}>{t('hearing.result.other')}</Button>
  </View>;
  const notice = problem && <Alert palette={p}>{t(`hearing.problems.${problem}`)}</Alert>;
  if (!summary.ok) return <ScrollView contentContainerStyle={page.content}>{notice}<Empty icon="mic" palette={p} title={t('hearing.result.nothing')} description={t('hearing.result.nothingDetail')} />{actions}</ScrollView>;
  const clean = !summary.spots.length;
  return <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={page.content}>
    {notice}
    <ArchPanel palette={p} tone={clean ? p.success : undefined} contentStyle={{ alignItems: 'center', gap: 6 }}>
      <View style={[s.seal, { backgroundColor: withAlpha(clean ? p.success : p.ornament, 0.14) }]}><ReaderIcon name={clean ? 'done' : 'search'} color={clean ? p.success : p.ornament} size={26} /></View>
      <Text accessibilityRole="header" style={{ color: p.foreground, fontSize: 24, lineHeight: 40, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{clean ? t('hearing.result.clean') : t('hearing.result.title')}</Text>
      {clean && <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 22, textAlign: 'center' }}>{t('hearing.result.cleanDetail')}</Text>}
      <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 21, textAlign: 'center' }}>{t('hearing.result.heard', { ok: summary.ok, total: summary.total })}</Text>
    </ArchPanel>
    {summary.spots.map((spot) => {
      const answer = answers[spot.id];
      return <View key={spot.id} style={[s.spot, { backgroundColor: p.card, borderColor: answer === undefined ? p.border : withAlpha(answer ? p.destructive : p.success, 0.5), opacity: answer === false ? 0.65 : 1 }]}>
        <Pressable accessibilityRole="link" accessibilityHint={t('hearing.result.open')} onPress={() => open(index, spot.ayah)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={{ color: p.mutedForeground, fontSize: 13 }}>{placeLabel(index, spot.ayah)}</Text>
          <Text numberOfLines={1} style={{ flex: 1, color: p.destructive, fontSize: 13, fontWeight: '600', textAlign: 'left' }}>{spot.kind === 'wrong' ? t('hearing.result.wrong', { words: spot.heard ?? '' }) : spot.whole ? t('hearing.result.whole') : t('hearing.result.missed')}</Text>
          <ReaderIcon name="chevron" color={p.mutedForeground} size={15} />
        </Pressable>
        {text(spot.ayah, spot)}
        {!saved && <View accessibilityRole="radiogroup" accessibilityLabel={t('hearing.result.was')} style={{ flexDirection: 'row', gap: 8 }}>
          {([true, false] as const).map((value) => <View key={String(value)} style={{ flex: 1 }}>
            <Button size="sm" variant={answer === value ? 'secondary' : 'outline'} selected={answer === value} icon={value ? 'wrong' : 'done'} palette={p} block onPress={() => setAnswers({ ...answers, [spot.id]: value })}>{value ? t('hearing.result.yes') : t('hearing.result.no')}</Button>
          </View>)}
        </View>}
      </View>;
    })}
    {summary.unclear.length > 0 && <Section title={t('hearing.result.unclearTitle')} palette={p}>
      <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 21 }}>{t('hearing.result.unclearDetail')}</Text>
      {summary.unclear.slice(0, 12).map((ayah) => <Pressable key={ayah} accessibilityRole="link" accessibilityLabel={placeLabel(index, ayah)} accessibilityHint={t('hearing.result.open')} onPress={() => open(index, ayah)} style={[s.spot, { backgroundColor: p.card, borderColor: p.border }]}>
        <Text style={{ color: p.mutedForeground, fontSize: 13 }}>{placeLabel(index, ayah)}</Text>{text(ayah)}
      </Pressable>)}
    </Section>}
    {saved ? <Text accessibilityLiveRegion="polite" style={{ color: p.success, fontSize: 14, fontWeight: '600', textAlign: 'center' }}>{t('hearing.result.saved')}</Text>
      : good.length + mistaken.length > 0 && <View style={{ gap: 8 }}>
        <Button size="lg" icon="flower" palette={p} block onPress={save}>{t('hearing.result.save')}</Button>
        <Text style={{ color: p.mutedForeground, fontSize: 12, lineHeight: 19, textAlign: 'center' }}>{t('hearing.result.saveDetail')}</Text>
      </View>}
    {actions}
  </ScrollView>;
}

const s = StyleSheet.create({
  ayah: { fontSize: 27, lineHeight: 56, textAlign: 'center', writingDirection: 'rtl' },
  foot: { borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 6 },
  controls: { width: '100%', maxWidth: 520, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6 },
  seal: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center' },
  spot: { borderWidth: 1, borderRadius: readerShape.card, padding: 14, gap: 8 },
});
