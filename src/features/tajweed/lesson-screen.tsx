import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { PageBar } from '@/components/craft/page';
import { BoardWords, ClaspButton, LeatherBand } from '@/components/gilding/boards';
import { WordButton } from '@/components/gilding/lines';
import { Rail, Rosette } from '@/components/gilding/pieces';
import { LeatherFoot } from '@/components/gilding/sheet';
import { readerLayout } from '@/features/quran-reader/design';
import { gild } from '@/features/quran-reader/gilding';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { t } from '@/i18n';
import type { Lesson, Part, PartId, Question } from './lessons';
import { Body, Examples, Letters, Sources, useFigure } from './lesson-parts';
import { useTajweed } from './provider';
import { answersRightly, FindInAyah, Options, useAsked } from './question';
import { useVoice } from './voice';
import { QuranWords } from './words';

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
  const question = step?.question === undefined ? undefined : part.questions![step.question];
  const rail = only === undefined && <View accessible accessibilityRole="progressbar" accessibilityLabel={t('tajweed.lesson.part', { part: (step?.part ?? lesson.parts.length - 1) + 1, total: lesson.parts.length })} style={{ paddingHorizontal: 4, marginBottom: 10 }}><Rail value={at / steps.length} palette={p} /></View>;
  return <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar open title={t(`tajweed.lessons.${lesson.id}`)} palette={p} back={{ label: t('tajweed.lesson.exit'), onPress: leave }} />
    {!step ? <Finished lesson={lesson} answers={Object.values(answers)} next={lessons.find((l) => l.number === lesson.number + 1)} onAgain={again} leave={leave} />
      : question ? <Asking key={`${at}.${attempt}`} question={question} attempt={attempt} given={answers[at]} rail={rail} voice={voice} last={at === steps.length - 1} only={only !== undefined}
        onAnswer={(given, right) => setAnswers((all) => ({ ...all, [at]: { given, right } }))} onNext={() => go(at + 1)} />
        : <Reading part={part} rail={rail} voice={voice} scroll={scroll} asks={!!part.questions?.length} last={at === steps.length - 1} onBack={at > 0 ? () => go(steps.findLastIndex((x, i) => i < at && x.question === undefined)) : undefined} onNext={() => go(at + 1)} />}
  </SafeAreaView>;
}

const page = { width: '100%', maxWidth: readerLayout.maxWidth, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 18, paddingBottom: 26, gap: 22 } as const;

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

/** One question: what is asked on the leather, its answers on the page, and after one, what is right and why. */
function Asking({ question, attempt, given, rail, voice, last, only, onAnswer, onNext }: { question: Question; attempt: number; given?: { given: string; right: boolean }; rail: ReactNode; voice: ReturnType<typeof useVoice>; last: boolean; only: boolean; onAnswer: (given: string, right: boolean) => void; onNext: () => void }) {
  const { palette: p } = useReadingPreferences(), { hide, hideMuted, foil } = gild(p);
  const asked = useAsked(question, attempt)!;
  const answer = (value: string) => { if (!given) onAnswer(value, answersRightly(asked, value)); };
  const right = asked.options?.find((x) => x.value === asked.right)?.label;
  const heard = asked.find ?? asked.about, name = asked.findName ?? asked.aboutName;
  return <>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1 }}>
      <LeatherBand palette={p} style={{ paddingTop: 4 }}>
        {rail}
        <Text accessibilityRole="header" style={{ color: hide, fontSize: 23, lineHeight: 40, fontFamily: 'ReaderNaskhBold', textAlign: 'center', paddingHorizontal: 8 }}>{asked.ask}</Text>
        {asked.about && <QuranWords example={asked.about} size={46} ink={foil} mark={foil} style={{ marginTop: 2 }} />}
      </LeatherBand>
      <View style={[page, { paddingTop: asked.find ? 44 : 10 }]}>
        {asked.find ? <FindInAyah asked={asked} given={given?.given ?? null} onAnswer={answer} palette={p} /> : <Options asked={asked} given={given?.given ?? null} onAnswer={answer} palette={p} />}
      </View>
    </ScrollView>
    {given && <LeatherFoot palette={p}>
      <View accessibilityLiveRegion="polite" style={{ alignItems: 'center', gap: 2, paddingHorizontal: 8 }}>
        <Text style={{ color: given.right ? foil : hide, fontSize: 21, lineHeight: 34, fontFamily: 'ReaderNaskhBold' }}>{given.right ? t('tajweed.lesson.right') : t('tajweed.lesson.wrong')}</Text>
        {!given.right && right && <Text style={{ color: hide, fontSize: 16, lineHeight: 25, fontWeight: '600', textAlign: 'center' }}>{t('tajweed.lesson.answer', { answer: right })}</Text>}
        <Text style={{ color: hideMuted, fontSize: 15.5, lineHeight: 25, textAlign: 'center' }}>{asked.why}</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 18 }}>
        {heard && name && <WordButton icon={voice.playing === name ? 'pause' : 'headphones'} onPress={() => voice.toggle(name, heard.ayahs)} palette={p}>{t('tajweed.lesson.hear')}</WordButton>}
        <ClaspButton label={last ? only ? t('tajweed.lesson.exit') : t('tajweed.lesson.finish') : t('tajweed.lesson.next')} onPress={onNext} palette={p} />
      </View>
    </LeatherFoot>}
  </>;
}

/** The lesson is done: how its questions went, and the way on. */
function Finished({ lesson, answers, next, onAgain, leave }: { lesson: Lesson; answers: { right: boolean }[]; next?: Lesson; onAgain: () => void; leave: () => void }) {
  const { palette: p } = useReadingPreferences(), { leather } = gild(p);
  const good = answers.filter((x) => x.right).length, total = answers.length;
  const onward = () => router.replace({ pathname: '/tajweed/[lesson]', params: { lesson: next!.id } });
  return <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1 }}>
    <LeatherBand palette={p} style={{ alignItems: 'center', paddingTop: 22, paddingBottom: 46 }}>
      <Rosette value={total ? good / total : 1} size={124} palette={p} base={leather.base} />
      <View style={{ height: 12 }} />
      <BoardWords title={t('tajweed.result.title')} detail={t(`tajweed.lessons.${lesson.id}`)} palette={p} />
    </LeatherBand>
    <View style={{ alignItems: 'center', marginTop: -28 }}>{next ? <ClaspButton label={t('tajweed.result.next')} onPress={onward} palette={p} /> : <ClaspButton label={t('tajweed.result.close')} onPress={leave} palette={p} />}</View>
    <View style={[page, { alignItems: 'center', gap: 12 }]}>
      <Text style={{ color: p.foreground, fontSize: 18, lineHeight: 30, textAlign: 'center' }}>{!total ? t('tajweed.result.none') : good === total ? t('tajweed.result.full') : t('tajweed.result.score', { good, total })}</Text>
      {next && <Text style={{ color: p.mutedForeground, fontSize: 16, lineHeight: 26, textAlign: 'center' }}>{t('tajweed.numbered', { number: next.number, title: t(`tajweed.lessons.${next.id}`) })}</Text>}
      <View style={{ flexDirection: 'row', gap: 26, marginTop: 6 }}>
        {good < total && <WordButton icon="restore" onPress={onAgain} palette={p}>{t('tajweed.result.retry')}</WordButton>}
        {next && <WordButton onPress={leave} palette={p}>{t('tajweed.result.close')}</WordButton>}
      </View>
    </View>
  </ScrollView>;
}
