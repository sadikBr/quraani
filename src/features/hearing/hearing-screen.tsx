import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, Animated, Linking, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { page, PageBar, Row } from '@/components/craft/page';
import { OnLeather } from '@/components/gilding/boards';
import { Figure, GoalBoard } from '@/components/gilding/pieces';
import { NumberSeal, sheetLine } from '@/components/gilding/sheet';
import { Alert, Button, Progress } from '@/components/ui';
import { shapeOf, spanOf, surahPortion, validPortion, type Portion } from '@/features/halaqat/model';
import { PortionSheet } from '@/features/halaqat/portion-sheet';
import { portionLabel } from '@/features/halaqat/shared';
import { usePracticeContent } from '@/features/practice/content';
import { BoardClasp, useBoardWidth } from '@/features/practice/pieces';
import { RiwayahChoice, usePracticeRiwayah } from '@/features/practice/riwayah';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-chrome';
import { SurahName } from '@/features/quran-reader/components/ui/surah-name';
import { readerLayout } from '@/features/quran-reader/design';
import { gild } from '@/features/quran-reader/gilding';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { ayahWords } from '@/features/quran-reader/utils/page-practice';
import { formatList, t } from '@/i18n';
import { createFollower, type Followed, type Follower, type HeardWord } from './follow';
import { hearingSupported, listen, ListeningError, type Listening, type ListeningProblem } from './listener';
import { Live } from './live';
import { MODEL_MB, modelFolder } from './model';
import { Result } from './result';
import { cancelDownload, checkSwitch, turnOff, turnOn, useHearing } from './store';

/** Words taken in one recitation at most: about ten pages. */
const MAX_WORDS = 1400;
/** Loudness below which nothing is heard, and how long before saying so. */
const FAINT = 0.004, FAINT_MS = 6000;
/** Only the last word is left, and nothing more is heard: it was said, and the model lost it. */
const LAST_MS = 5000;
const nativeDriver = Platform.OS !== 'web';
const back = () => router.canGoBack() ? router.back() : router.replace('/home');

/**
 * «التسميع بالصوت»: choosing ayahs, reciting them from memory while the phone listens and the words
 * appear as they are said, held at a mistake until it is put right, then how it went. It ends by itself at
 * the last word. Nothing is added to the user's record until they say so.
 */
export function HearingScreen() {
  const { palette: p } = useReadingPreferences();
  const hearing = useHearing();
  useEffect(() => { void checkSwitch(); }, []);
  const notice = (title: string) => <><Board value={0} palette={p}><Figure name="voice" size={118} /></Board><Text style={{ color: p.foreground, fontSize: 18, lineHeight: 31, fontFamily: 'ReaderNaskhBold', textAlign: 'center', paddingHorizontal: 32, paddingTop: 12 }}>{title}</Text></>;
  return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar title={t('hearing.title')} back={{ label: t('common.back'), onPress: back }} actions={<OnLeather><Text style={{ color: gild(p).hideMuted, fontSize: 14 }}>{t('hearing.trial')}</Text></OnLeather>} flush palette={p} />
    {!hearingSupported ? notice(t('hearing.unsupported')) : hearing.stopped ? notice(t('hearing.stopped'))
      : !hearing.loaded ? <ActivityIndicator color={p.mutedForeground} style={{ marginTop: 40 }} />
      : hearing.on ? <Recitation /> : <Intro />}
  </SafeAreaView>;
}

/** The page's board, hanging from its head: the microphone in the ring, the leather round it gilded once the phone can listen. */
function Board({ value, palette: p, children }: { value: number; palette: ReaderPalette; children: ReactNode }) {
  return <View style={{ alignSelf: 'center' }}><GoalBoard kind="khatma" width={useBoardWidth()} value={value} juzs={Array.from({ length: 30 }, (_, i) => i < Math.round(value * 30) ? 1 : 0)} palette={p}>{children}</GoalBoard></View>;
}

/** Turned off: what it does, what it doesn't, and turning it on (with its download). */
function Intro() {
  const { palette: p } = useReadingPreferences();
  const { progress, problem } = useHearing();
  const loading = progress === null ? '' : t('hearing.intro.downloading', { percent: Math.round(progress * 100) });
  return <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
    <Board value={progress ?? 0} palette={p}><Figure name="voice" size={118} /></Board>
    {progress === null && <BoardClasp icon="download" label={t('hearing.intro.turnOn', { size: MODEL_MB })} onPress={() => void turnOn()} palette={p} />}
    <View style={s.body}>
      {progress !== null && <View style={{ gap: 10 }}>
        <Text accessibilityLiveRegion="polite" style={{ color: p.foreground, fontSize: 17, lineHeight: 28, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{loading}</Text>
        <Progress value={progress} palette={p} label={loading} />
        <Button variant="ghost" palette={p} onPress={cancelDownload}>{t('hearing.intro.cancel')}</Button>
      </View>}
      {problem && <Alert variant="destructive" palette={p}>{t(`hearing.problems.${problem}`)}</Alert>}
      <View style={{ gap: 4 }}>
        <Text accessibilityRole="header" style={{ color: p.foreground, fontSize: 26, lineHeight: 42, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{t('hearing.intro.title')}</Text>
        <Text style={{ color: p.mutedForeground, fontSize: 15.5, lineHeight: 26, textAlign: 'center' }}>{t('hearing.intro.detail')}</Text>
      </View>
      <View>{(['finds', 'private', 'limits'] as const).map((key, i) => <View key={key} style={[s.point, i > 0 && { borderTopWidth: 1, borderColor: sheetLine(p) }]}>
        <NumberSeal value={i + 1} size={40} palette={p} />
        <Text style={{ flex: 1, color: p.foreground, fontSize: 15, lineHeight: 25 }}>{t(`hearing.intro.points.${key}`)}</Text>
      </View>)}</View>
    </View>
  </ScrollView>;
}

type Stage = { kind: 'choosing' } | { kind: 'preparing' } | { kind: 'listening'; finishing: boolean } | { kind: 'result'; run: number; words: readonly HeardWord[]; ms: number };

function Recitation() {
  const { palette: p } = useReadingPreferences();
  const params = useLocalSearchParams<{ surah?: string; ayah?: string; to?: string; riwayah?: string }>();
  const { riwayah, choose, placed } = usePracticeRiwayah(params.riwayah);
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
  const follower = useRef<Follower | null>(null);
  const last = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => { run.current++; listening.current?.cancel(); clearTimeout(last.current); }, []);

  // Opened on a place: that ayah to its surah's end (or to `to`); otherwise a short surah to try.
  // (Its ayahs are numbered as in its riwayah: in the other one, choosing starts over.)
  const asked = { surah: placed || !params.riwayah ? Number(params.surah) : NaN, ayah: Number(params.ayah) || 1 }, to = { surah: asked.surah, ayah: Number(params.to) };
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
    const mine = follower.current = createFollower(index, span.start, span.end);
    setFollowed(mine.state());
    const from = loud.current = Date.now();
    /** Seen to be at its end twice in a stretch still being heard (or once in a finished one), it ends. */
    let ends = 0;
    const after = (state: Followed, final: boolean) => {
      setFollowed(state);
      clearTimeout(last.current);
      if (!state.done) ends = 0;
      else if (final || ++ends >= 2) void finish.current();
      else return;
      if (final && !state.done && !state.stop && state.at === state.words.length - 1) last.current = setTimeout(() => { if (own === run.current) void finish.current(); }, LAST_MS);
    };
    react.current = (state) => after(state, true);
    try {
      const session = await listen(folder, {
        heard: (text, final) => { if (own === run.current && text) after(final ? mine.take(text) : mine.preview(text), final); },
        level: (value) => {
          if (own !== run.current) return;
          Animated.timing(level, { toValue: Math.min(1, Math.sqrt(value) * 2.2), duration: 120, useNativeDriver: nativeDriver }).start();
          if (value > FAINT) { loud.current = Date.now(); setFaint(false); } else if (Date.now() - loud.current > FAINT_MS) setFaint(true);
        },
        problem: (kind) => {
          if (own !== run.current) return;
          listening.current = null;
          clearTimeout(last.current);
          const state = mine.state();
          setProblem(kind);
          setStage(state.words.some((w) => w.status) ? { kind: 'result', run: own, words: state.words, ms: Date.now() - from } : { kind: 'choosing' });
        },
      });
      if (own !== run.current) { session.cancel(); return; }
      listening.current = session;
      finish.current = async () => {
        finish.current = async () => {};
        clearTimeout(last.current);
        const ms = Date.now() - from;
        setStage({ kind: 'listening', finishing: true });
        listening.current = null;
        await session.stop().catch(() => {});
        if (own === run.current) setStage({ kind: 'result', run: own, words: mine.state().words, ms });
      };
      setStage({ kind: 'listening', finishing: false });
    } catch (e) {
      if (own !== run.current) return;
      setProblem(e instanceof ListeningError ? e.problem : 'model');
      setStage({ kind: 'choosing' });
    }
  };
  const finish = useRef<() => Promise<void>>(async () => {});
  const react = useRef<(state: Followed) => void>(() => {});

  if (error) return <View style={page.content}><Alert variant="destructive" palette={p} action={<Button variant="outline" size="sm" palette={p} icon="restore" onPress={retry}>{t('common.retry')}</Button>}>{error}</Alert></View>;
  if (!index || !shape || !portion) return <ActivityIndicator color={p.mutedForeground} style={{ marginTop: 40 }} />;
  if (stage.kind === 'listening' && followed) return <Live index={index} followed={followed} level={level} faint={faint} finishing={stage.finishing} riwayah={riwayah} palette={p}
    onHint={() => { if (follower.current) setFollowed(follower.current.hint()); }} onAccept={() => { if (follower.current) react.current(follower.current.accept()); }} onFinish={() => void finish.current()} />;
  if (stage.kind === 'result') return <Result key={stage.run} index={index} words={stage.words} ms={stage.ms} problem={problem} riwayah={riwayah} palette={p} onAgain={() => void begin()} onOther={() => { setProblem(null); setStage({ kind: 'choosing' }); }} />;
  const preparing = stage.kind === 'preparing';
  return <>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
      <Board value={1} palette={p}>{preparing ? <ActivityIndicator color={gild(p).foil} size="large" /> : <Figure name="voice" size={118} />}</Board>
      <BoardClasp label={preparing ? t('hearing.preparing') : t('hearing.start')} disabled={long || preparing} onPress={() => void begin()} palette={p} />
      <View style={s.body}>
        {problem && <Alert variant="destructive" palette={p} action={problem === 'permission' ? <Button variant="outline" size="sm" palette={p} icon="settings" onPress={() => void Linking.openSettings()}>{t('common.settings')}</Button> : undefined}>{t(`hearing.problems.${problem}`)}</Alert>}
        {long && <Alert palette={p}>{t('hearing.tooLong')}</Alert>}
        <Pressable accessibilityRole="button" accessibilityLabel={formatList([t('hearing.portion'), portionLabel(index, shape, portion)])} accessibilityHint={t('hearing.choose')} disabled={preparing} onPress={() => setPicking(true)} style={({ pressed }) => ({ alignItems: 'center', opacity: pressed ? 0.6 : 1 })}>
          {portion.from.surah === portion.to.surah && <SurahName number={portion.from.surah} name={index.surahNames[portion.from.surah]} size={44} color={p.foreground} align="center" />}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: '100%' }}>
            <Text numberOfLines={2} style={{ flexShrink: 1, color: p.ornament, fontSize: 16, lineHeight: 25, fontWeight: '600', textAlign: 'center' }}>{portion.from.surah !== portion.to.surah ? portionLabel(index, shape, portion)
              : portion.from.ayah === 1 && portion.to.ayah === shape.counts[portion.to.surah - 1] ? t('hearing.entire') : portion.from.ayah === portion.to.ayah ? t('practice.review.ayah', { ayah: portion.from.ayah }) : t('hearing.ayahs', { from: portion.from.ayah, to: portion.to.ayah })}</Text>
            <ReaderIcon name="chevron" color={p.ornament} size={15} />
          </View>
        </Pressable>
        <Text style={{ color: p.mutedForeground, fontSize: 14.5, lineHeight: 24, textAlign: 'center', alignSelf: 'center', maxWidth: 330 }}>{t('hearing.tip')}</Text>
        <View>
          <RiwayahChoice value={riwayah} palette={p} onChange={(next) => { if (preparing) return; setChosen(null); choose(next); }} />
          <View style={{ borderTopWidth: 1, borderColor: sheetLine(p) }}><Row title={t('hearing.settings.turnOff')} detail={t('hearing.settings.off', { size: MODEL_MB })} palette={p} chevron={false} disabled={preparing} onPress={turnOff} /></View>
        </View>
      </View>
    </ScrollView>
    {picking && <PortionSheet index={index} shape={shape} value={portion} title={t('hearing.portion')} onClose={() => setPicking(false)} onSave={(value) => { setChosen(value); setPicking(false); }} />}
  </>;
}

const s = StyleSheet.create({
  body: { width: '100%', maxWidth: readerLayout.maxWidth, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 22, gap: 24 },
  point: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12 },
});
