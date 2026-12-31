import { useState, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { PageBar, Section } from '@/components/craft/page';
import { BoardWords, ClaspButton, LeatherBand } from '@/components/gilding/boards';
import { Line, WordButton } from '@/components/gilding/lines';
import { ON_GOLD } from '@/components/gilding/metal';
import { Rail, Rosette, Seal } from '@/components/gilding/pieces';
import { LeatherFoot, sheetLine } from '@/components/gilding/sheet';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-icon';
import { gild } from '@/features/quran-reader/gilding';
import type { Riwayah } from '@/features/quran-reader/riwayat';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { formatList, t } from '@/i18n';
import { openSection } from './contents';
import { page } from './lesson-parts';
import { lessonTitle, type LessonId, type PartId } from './lessons';
import { knowledge } from './progress';
import { useTajweed } from './provider';
import { answersRightly, askedOf, FindInAyah, Options } from './question';
import { newTest, testLength, type Scope, type TestItem } from './test';
import { QuranWords } from './words';

export const openTest = (lesson?: LessonId) => router.push({ pathname: '/tajweed/test', params: lesson ? { lesson } : {} });

/** A test under way: its questions, and what was answered so far (`null`: not known). */
interface Running { scope: Scope; riwayah: Riwayah; items: TestItem[]; given: (string | null)[]; ended?: boolean }
// Kept while the app is open: leaving by mistake does not lose it.
let kept: Running | undefined;

/** «اختبر نفسك»: what to be tested on, then the questions one after another, then what is known and what to read again. */
export function TestScreen() {
  const { lesson } = useLocalSearchParams<{ lesson?: string }>();
  const { palette: p, preferences: { riwayah } } = useReadingPreferences();
  const { lessons, state, tested } = useTajweed();
  const own = lessons.find((l) => l.id === lesson);
  const [running, setRunning] = useState<Running>();
  const keep = (next?: Running) => { kept = next?.ended ? undefined : next; setRunning(next); };
  const begin = (scope: Scope) => keep({ scope, riwayah, items: newTest(scope, lessons, state, riwayah), given: [] });
  const answer = (test: Running, value: string | null) => {
    const given = [...test.given, value], ended = given.length === test.items.length;
    if (ended) tested(test.items.map((item, i) => ({ part: item.part, right: isRight(item, given[i], riwayah) })));
    keep({ ...test, given, ended });
  };
  const leave = () => router.canGoBack() ? router.back() : router.replace('/tajweed');
  // Another riwayah chosen meanwhile has other questions.
  const now = running?.riwayah === riwayah ? running : undefined;
  return <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar open title={t('tajweed.test.title')} palette={p} back={{ label: t('tajweed.test.close'), onPress: leave }} />
    {!now ? <Choosing own={own?.id} onBegin={begin} onResume={kept && kept.riwayah === riwayah && (!own || kept.scope === own.id) ? () => setRunning(kept) : undefined} palette={p} />
      : now.ended ? <Result test={now} onAgain={() => keep(undefined)} palette={p} />
        : <Asking key={now.given.length} test={now} onAnswer={(value) => answer(now, value)} palette={p} />}
  </SafeAreaView>;
}
const isRight = (item: TestItem, given: string | null, riwayah: Riwayah) => given !== null && answersRightly(askedOf(item.asks, riwayah, 'maghribi'), given);

/** What to be tested on: all of it, what is not known yet, or a chapter; or only the lesson one came from. */
function Choosing({ own, onBegin, onResume, palette: p }: { own?: LessonId; onBegin: (scope: Scope) => void; onResume?: () => void; palette: ReaderPalette }) {
  const { lessons, state } = useTajweed();
  const { preferences: { riwayah } } = useReadingPreferences();
  const weak = lessons.some((l) => l.parts.some((part) => knowledge(state, part.id) === 'weak'));
  const chapters = [...new Set(lessons.filter((l) => !l.surah).map((l) => l.chapter))];
  const scopes: Scope[] = [...(own ? [own] : []), 'all', ...(weak ? ['weak' as const] : []), ...chapters.map((c) => `chapter-${c}` as const)];
  const [scope, setScope] = useState<Scope>(scopes[0]);
  const lesson = lessons.find((l) => l.id === own);
  const name = (x: Scope) => x === 'all' || x === 'weak' ? t(`tajweed.test.${x}`) : x === own ? lessonTitle(lesson!) : t(`tajweed.chapters.${x.slice(8) as typeof chapters[number]}`);
  return <>
    <ScrollView showsVerticalScrollIndicator={false}>
      <LeatherBand palette={p} style={{ paddingTop: 0 }}>
        {state.result && <Text style={{ color: gild(p).foil, fontSize: 17, lineHeight: 28, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{t('tajweed.test.last', { good: state.result.good, total: state.result.total })}</Text>}
        <Text style={{ color: gild(p).hide, fontSize: 17, lineHeight: 28, textAlign: 'center', paddingHorizontal: 8 }}>{t('tajweed.test.intro')}</Text>
      </LeatherBand>
      <View style={page}><Section title={t('tajweed.test.choose')} palette={p}>
        <View accessibilityRole="radiogroup" style={{ marginTop: -6 }}>{scopes.map((x, i) => {
          const chosen = x === scope;
          return <Line key={x} leading={<Seal size={40} on={chosen} palette={p}>{chosen ? <ReaderIcon name="check" color={ON_GOLD} size={17} /> : <View />}</Seal>} title={name(x)} detail={t('tajweed.test.questions', { count: testLength(x, lessons, state, riwayah) })} tone={chosen ? p.ornament : undefined}
            role="radio" checked={chosen} chevron={false} last={i === scopes.length - 1} onPress={() => setScope(x)} palette={p} />;
        })}</View>
      </Section></View>
    </ScrollView>
    <LeatherFoot palette={p} style={{ paddingTop: 8 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', columnGap: 18, rowGap: 6, width: '100%' }}>
        {onResume && <WordButton onPress={onResume} palette={p}>{t('tajweed.test.resume')}</WordButton>}
        <ClaspButton label={t('tajweed.test.start')} onPress={() => onBegin(scope)} palette={p} />
      </View>
    </LeatherFoot>
  </>;
}

/** One question: what is asked on the leather, its answers on the page. Nothing is said of the answer until the end. */
function Asking({ test: { items, given }, onAnswer, palette: p }: { test: Running; onAnswer: (value: string | null) => void; palette: ReaderPalette }) {
  const { preferences: { riwayah, warshScript } } = useReadingPreferences(), { hide, hideMuted, foil } = gild(p);
  const [chosen, setChosen] = useState<string | null>(null);
  const at = given.length, asked = askedOf(items[at].asks, riwayah, warshScript);
  return <>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1 }}>
      <LeatherBand palette={p} style={{ paddingTop: 4 }}>
        <View accessible accessibilityRole="progressbar" accessibilityLabel={t('tajweed.test.at', { at: at + 1, total: items.length })} style={{ paddingHorizontal: 4, gap: 6 }}>
          <Rail value={at / items.length} palette={p} />
          <Text style={{ color: hideMuted, fontSize: 15, lineHeight: 23, textAlign: 'center' }}>{t('tajweed.test.at', { at: at + 1, total: items.length })}</Text>
        </View>
        <Text accessibilityRole="header" style={{ color: hide, fontSize: 23, lineHeight: 40, fontFamily: 'ReaderNaskhBold', textAlign: 'center', paddingHorizontal: 8 }}>{asked.ask}</Text>
        {asked.about && <QuranWords example={asked.about} size={46} ink={foil} mark={foil} style={{ marginTop: 2 }} />}
      </LeatherBand>
      <View style={[page, { paddingTop: asked.find ? 60 : 10 }]}>
        {asked.find ? <FindInAyah asked={asked} given={chosen} onAnswer={setChosen} palette={p} /> : <Options asked={asked} given={chosen} onAnswer={setChosen} palette={p} />}
      </View>
    </ScrollView>
    <LeatherFoot palette={p} style={{ paddingTop: 8 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', columnGap: 18, rowGap: 6, width: '100%' }}>
        <WordButton onPress={() => onAnswer(null)} palette={p}>{t('tajweed.test.unsure')}</WordButton>
        <ClaspButton label={at === items.length - 1 ? t('tajweed.test.result') : t('tajweed.test.next')} disabled={chosen === null} onPress={() => onAnswer(chosen)} palette={p} />
      </View>
    </LeatherFoot>
  </>;
}

/** How it went: what was right of it all, the sections to read again with the way to each, and the questions answered wrongly. */
function Result({ test: { items, given }, onAgain, palette: p }: { test: Running; onAgain: () => void; palette: ReaderPalette }) {
  const { lessons } = useTajweed();
  const { preferences: { riwayah } } = useReadingPreferences(), { leather } = gild(p);
  const right = items.map((item, i) => isRight(item, given[i], riwayah)), good = right.filter(Boolean).length, share = good / items.length;
  const wrong = new Set(items.filter((_, i) => !right[i]).map((x) => x.part)), known = new Set(items.filter((x) => !wrong.has(x.part)).map((x) => x.part));
  const places = lessons.flatMap((lesson) => lesson.parts.map((part, at) => ({ lesson, part: at, id: part.id }))), of = (parts: Set<PartId>) => places.filter((x) => parts.has(x.id));
  const verdict = share === 1 ? 'full' : share >= 0.7 ? 'good' : share >= 0.4 ? 'some' : 'few', review = of(wrong), fine = of(known);
  return <ScrollView showsVerticalScrollIndicator={false}>
    <LeatherBand palette={p} style={{ alignItems: 'center', paddingTop: 10, paddingBottom: 46 }}>
      <Rosette value={share} size={124} palette={p} base={leather.base} />
      <View style={{ height: 10 }} />
      <BoardWords title={t(`tajweed.test.verdicts.${verdict}`)} palette={p} />
      <Text accessibilityLiveRegion="polite" style={{ color: gild(p).hide, fontSize: 17, lineHeight: 28, textAlign: 'center' }}>{t('tajweed.test.score', { good, total: items.length })}</Text>
    </LeatherBand>
    <View style={{ alignItems: 'center', marginTop: -28 }}><ClaspButton label={t('tajweed.test.again')} onPress={onAgain} palette={p} /></View>
    <View style={[page, { gap: 28 }]}>
      {review.length > 0 && <Section title={t('tajweed.test.review')} palette={p}><View style={{ marginTop: -6 }}>{review.map((place, i) => <Line key={place.id} title={t(`tajweed.parts.${place.id}.title`)} detail={lessonTitle(place.lesson)} role="link" last={i === review.length - 1} onPress={() => openSection(place)} palette={p} />)}</View></Section>}
      {fine.length > 0 && <Section title={t('tajweed.test.known')} palette={p}><View style={{ marginTop: -4 }}>{fine.map((place) => <View key={place.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 5 }}>
        <ReaderIcon name="check" color={p.ornament} size={16} />
        <Text style={{ flex: 1, minWidth: 0, color: p.foreground, fontSize: 17, lineHeight: 27 }}>{t(`tajweed.parts.${place.id}.title`)}</Text>
      </View>)}</View></Section>}
      {review.length > 0 && <Section title={t('tajweed.test.mistakes')} palette={p}><View style={{ marginTop: -6 }}>{items.flatMap((item, i) => right[i] ? [] : [<Mistake key={i} item={item} given={given[i]} palette={p} />])}</View></Section>}
      <View style={{ alignItems: 'center' }}><WordButton icon="index" onPress={() => router.dismissTo('/tajweed')} palette={p}>{t('tajweed.test.contents')}</WordButton></View>
    </View>
  </ScrollView>;
}

/** A question answered wrongly: what was asked, the answer given, the right one, and why. */
function Mistake({ item, given, palette: p }: { item: TestItem; given: string | null; palette: ReaderPalette }) {
  const { preferences: { riwayah, warshScript } } = useReadingPreferences();
  const asked = askedOf(item.asks, riwayah, warshScript), label = (value: string | null) => asked.options?.find((x) => x.value === value)?.label;
  const line = (words: string, color: string, weight: '400' | '600' = '400'): ReactNode => <Text style={{ color, fontSize: 16.5, lineHeight: 27, fontWeight: weight }}>{words}</Text>;
  const mine = given === null ? t('tajweed.test.unsureGiven') : asked.options ? t('tajweed.test.yours', { answer: label(given)! }) : '';
  return <View accessible accessibilityLabel={formatList([asked.ask, ...(mine ? [mine] : []), ...(asked.options ? [t('tajweed.test.right', { answer: label(asked.right)! })] : []), asked.why])} style={{ borderBottomWidth: 1, borderColor: sheetLine(p), paddingVertical: 14, gap: 4 }}>
    <Text style={{ color: p.foreground, fontSize: 19, lineHeight: 32, fontFamily: 'ReaderNaskhBold' }}>{asked.ask}</Text>
    {asked.about && <QuranWords example={asked.about} size={36} ink={p.foreground} mark={p.ornament} />}
    {asked.find && <FindInAyah asked={asked} given={given} told palette={p} />}
    {!!mine && line(mine, p.mutedForeground)}
    {asked.options && line(t('tajweed.test.right', { answer: label(asked.right)! }), p.ornament, '600')}
    {line(asked.why, p.foreground)}
  </View>;
}
