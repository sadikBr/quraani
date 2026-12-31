import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { BoardWords, ClaspButton, LeatherBand } from '@/components/gilding/boards';
import { WordButton } from '@/components/gilding/lines';
import { Rail, Rosette } from '@/components/gilding/pieces';
import { LeatherFoot } from '@/components/gilding/sheet';
import { readerLayout } from '@/features/quran-reader/design';
import { gild } from '@/features/quran-reader/gilding';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { t } from '@/i18n';
import { lessonTitle, type Lesson } from './lessons';
import { answersRightly, FindInAyah, Options, type Asked } from './question';
import type { Voice } from './voice';
import { QuranWords } from './words';

/** What a lesson and a surah's practice share: how far one is, a question, and the end. */

export const page = { width: '100%', maxWidth: readerLayout.maxWidth, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 18, paddingBottom: 26, gap: 22 } as const;

/** How far one is, at the head of each step. */
export const StepsRail = ({ part, total, value, palette: p }: { part: number; total: number; value: number; palette: ReaderPalette }) =>
  <View accessible accessibilityRole="progressbar" accessibilityLabel={t('tajweed.lesson.part', { part, total })} style={{ alignSelf: 'stretch', paddingHorizontal: 4, marginBottom: 10 }}><Rail value={value} palette={p} /></View>;

/** One question: what is asked on the leather, its answers on the page, and after one, what is right and why. */
export function Asking({ asked, given, rail, voice, last, only, onAnswer, onNext }: { asked: Asked; given?: { given: string; right: boolean }; rail: ReactNode; voice: Voice; last: boolean; only: boolean; onAnswer: (given: string, right: boolean) => void; onNext: () => void }) {
  const { palette: p } = useReadingPreferences(), { hide, hideMuted, foil } = gild(p);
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
      <View style={[page, { paddingTop: asked.find ? 76 : 10 }]}>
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
export function Finished({ lesson, answers, next, onAgain, leave }: { lesson: Lesson; answers: { right: boolean }[]; next?: Lesson; onAgain: () => void; leave: () => void }) {
  const { palette: p } = useReadingPreferences(), { leather } = gild(p);
  const good = answers.filter((x) => x.right).length, total = answers.length;
  const onward = () => router.replace({ pathname: '/tajweed/[lesson]', params: { lesson: next!.id } });
  return <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1 }}>
    <LeatherBand palette={p} style={{ alignItems: 'center', paddingTop: 22, paddingBottom: 46 }}>
      <Rosette value={total ? good / total : 1} size={124} palette={p} base={leather.base} />
      <View style={{ height: 12 }} />
      <BoardWords title={t('tajweed.result.title')} detail={lessonTitle(lesson)} palette={p} />
    </LeatherBand>
    <View style={{ alignItems: 'center', marginTop: -28 }}>{next ? <ClaspButton label={t('tajweed.result.next')} onPress={onward} palette={p} /> : <ClaspButton label={t('tajweed.result.close')} onPress={leave} palette={p} />}</View>
    <View style={[page, { alignItems: 'center', gap: 12 }]}>
      <Text style={{ color: p.foreground, fontSize: 18, lineHeight: 30, textAlign: 'center' }}>{!total ? t('tajweed.result.none') : good === total ? t('tajweed.result.full') : t('tajweed.result.score', { good, total })}</Text>
      {next && <Text style={{ color: p.mutedForeground, fontSize: 16, lineHeight: 26, textAlign: 'center' }}>{t('tajweed.numbered', { number: next.number, title: lessonTitle(next) })}</Text>}
      <View style={{ flexDirection: 'row', gap: 26, marginTop: 6 }}>
        {good < total && <WordButton icon="restore" onPress={onAgain} palette={p}>{t('tajweed.result.retry')}</WordButton>}
        {next && <WordButton onPress={leave} palette={p}>{t('tajweed.result.close')}</WordButton>}
      </View>
    </View>
  </ScrollView>;
}
