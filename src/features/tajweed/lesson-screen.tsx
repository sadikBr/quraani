import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { PageBar } from '@/components/craft/page';
import { ClaspButton, LeatherBand } from '@/components/gilding/boards';
import { WordButton } from '@/components/gilding/lines';
import { LeatherFoot } from '@/components/gilding/sheet';
import { gild } from '@/features/quran-reader/gilding';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { t } from '@/i18n';
import { lessonTitle, type Lesson, type Part, type PartId } from './lessons';
import { Body, Examples, Letters, Sources, useFigure } from './lesson-parts';
import { useTajweed } from './provider';
import { Asking, Finished, page, StepsRail } from './lesson-steps';
import { useAsked } from './question';
import { SurahPractice } from './surah-practice';
import { useVoice } from './voice';

/** A lesson goes a step at a time: a part to read and hear, then its questions, then the next part. */
type Step = { part: number; /** Its question, by place; none: the part itself. */ question?: number };
const stepsOf = (lesson: Lesson, only?: number): Step[] => lesson.parts.flatMap((part, i) => only !== undefined && i !== only ? [] : [{ part: i }, ...(part.questions ?? []).map((_, question) => ({ part: i, question }))]);

export function LessonScreen() {
  const { lesson: id, part } = useLocalSearchParams<{ lesson: string; part?: string }>();
  const { lessons, state, ready } = useTajweed();
  const { palette: p, preferences: { riwayah } } = useReadingPreferences();
  const lesson = lessons.find((l) => l.id === id);
  const leave = () => router.canGoBack() ? router.back() : router.replace('/tajweed');
  if (!lesson || !ready) return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar flush title={t('tajweed.title')} palette={p} back={{ label: t('tajweed.back'), onPress: leave }} />
    {lesson && <ActivityIndicator color={p.mutedForeground} style={{ marginTop: 40 }} />}
  </SafeAreaView>;
  // Come to from a coloured letter: that part alone. Otherwise from where one stopped.
  const only = part ? lesson.parts.findIndex((x) => x.id === part as PartId) : -1;
  if (lesson.surah) return <SurahPractice key={`${lesson.id}${riwayah}`} lesson={lesson} surah={lesson.surah} leave={leave} />;
  return <Steps key={`${lesson.id}${part ?? ''}${riwayah}`} lesson={lesson} only={only >= 0 ? only : undefined} from={only >= 0 ? 0 : Math.min(state.lessons[lesson.id]?.part ?? 0, lesson.parts.length - 1)} leave={leave} />;
}

function Steps({ lesson, only, from, leave }: { lesson: Lesson; only?: number; from: number; leave: () => void }) {
  const { palette: p, preferences: { riwayah } } = useReadingPreferences();
  const { open, finish, lessons } = useTajweed();
  const voice = useVoice(riwayah);
  const steps = useMemo(() => stepsOf(lesson, only), [lesson, only]);
  const [at, setAt] = useState(() => Math.max(0, steps.findIndex((x) => x.part === from && x.question === undefined)));
  const [answers, setAnswers] = useState<Record<number, { given: string; right: boolean }>>({});
  const [attempt, setAttempt] = useState(0);
  const scroll = useRef<ScrollView>(null);
  const step = steps[at] as Step | undefined, part = lesson.parts[step?.part ?? lesson.parts.length - 1];
  // Where one is, to go on from.
  const place = step?.part;
  useEffect(() => { if (only === undefined && place !== undefined) open(lesson.id, place); }, [open, lesson.id, only, place]);
  const go = (to: number) => {
    voice.stop();
    scroll.current?.scrollTo({ y: 0, animated: false });
    if (to >= steps.length) {
      if (only !== undefined) { leave(); return; }
      const said = Object.values(answers);
      finish(lesson.id, said.filter((x) => x.right).length, said.length);
    }
    setAt(to);
  };
  const again = () => { setAnswers({}); setAttempt((n) => n + 1); go(Math.max(0, steps.findIndex((x) => x.question !== undefined))); };
  const asked = useAsked(step?.question === undefined ? undefined : part.questions![step.question], attempt);
  const rail = only === undefined && <StepsRail part={(step?.part ?? lesson.parts.length - 1) + 1} total={lesson.parts.length} value={at / steps.length} palette={p} />;
  return <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar open title={lessonTitle(lesson)} palette={p} back={{ label: t('tajweed.lesson.exit'), onPress: leave }} />
    {!step ? <Finished lesson={lesson} answers={Object.values(answers)} next={lessons.find((l) => l.number === lesson.number + 1)} onAgain={again} leave={leave} />
      : asked ? <Asking key={`${at}.${attempt}`} asked={asked} given={answers[at]} rail={rail} voice={voice} last={at === steps.length - 1} only={only !== undefined}
        onAnswer={(given, right) => setAnswers((all) => ({ ...all, [at]: { given, right } }))} onNext={() => go(at + 1)} />
        : <Reading part={part} rail={rail} voice={voice} scroll={scroll} asks={!!part.questions?.length} last={at === steps.length - 1} onBack={at > 0 ? () => go(steps.findLastIndex((x, i) => i < at && x.question === undefined)) : undefined} onNext={() => go(at + 1)} />}
  </SafeAreaView>;
}

/** A part to read: its title and figure on the leather, then its words, its letters, and its examples to hear. */
function Reading({ part, rail, voice, scroll, asks, last, onBack, onNext }: { part: Part; rail: ReactNode; voice: ReturnType<typeof useVoice>; scroll: RefObject<ScrollView | null>; asks: boolean; last: boolean; onBack?: () => void; onNext: () => void }) {
  const { palette: p } = useReadingPreferences(), { foil } = gild(p);
  const figure = useFigure(part);
  return <>
    <ScrollView ref={scroll} showsVerticalScrollIndicator={false}>
      <LeatherBand palette={p} style={{ paddingTop: 4, ...(figure ? { paddingBottom: 0, paddingHorizontal: 0 } : {}) }}>
        <View style={figure ? { paddingHorizontal: 16 } : undefined}>{rail}</View>
        <Text accessibilityRole="header" style={{ color: foil, fontSize: 26, lineHeight: 44, fontFamily: 'ReaderNaskhBold', textAlign: 'center', marginBottom: figure ? 8 : 0 }}>{t(`tajweed.parts.${part.id}.title`)}</Text>
        {figure && <View style={{ alignItems: 'center' }}>{figure.board}</View>}
      </LeatherBand>
      <View style={page}>
        {figure?.list}
        <Body part={part} palette={p} />
        {part.letters && <Letters part={part} palette={p} />}
        {part.examples && <Examples part={part} voice={voice} palette={p} />}
        <Sources sources={part.sources} palette={p} />
      </View>
    </ScrollView>
    <LeatherFoot palette={p} style={{ paddingTop: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 18, width: '100%' }}>
        {onBack && <WordButton icon="chevron-right" onPress={onBack} palette={p}>{t('tajweed.lesson.previous')}</WordButton>}
        <ClaspButton label={asks ? t('tajweed.lesson.toQuestion') : last ? t('tajweed.lesson.finish') : t('tajweed.lesson.next')} onPress={onNext} palette={p} />
      </View>
    </LeatherFoot>
  </>;
}
