import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { PageBar } from '@/components/craft/page';
import { ClaspButton, LeatherBand } from '@/components/gilding/boards';
import { WordButton } from '@/components/gilding/lines';
import { LeatherFoot, sheetLine } from '@/components/gilding/sheet';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-icon';
import { withAlpha } from '@/features/quran-reader/design';
import { gild } from '@/features/quran-reader/gilding';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import type { Riwayah } from '@/features/quran-reader/riwayat';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { formatList, formatNumber, t } from '@/i18n';
import type { DrawnWord } from './examples';
import { useRuleColours } from './lesson-parts';
import { Asking, Finished, page, StepsRail } from './lesson-steps';
import { lessonOfRule, lessonTitle, type Lesson, type PracticeSurah } from './lessons';
import { practiceOf, ruleKey, ruleName, rulesOf, ruleText, type Practice } from './practice';
import { useTajweed } from './provider';
import type { Asked } from './question';
import { useVoice, type Voice } from './voice';
import { QuranWord } from './words';

/** A short surah to practise on: read whole in the colours of its rules, then the rules looked for in its ayahs. */
export function SurahPractice({ lesson, surah, leave }: { lesson: Lesson; surah: PracticeSurah; leave: () => void }) {
  const { palette: p, preferences: { riwayah, warshScript } } = useReadingPreferences();
  const { open, finish, lessons } = useTajweed();
  const voice = useVoice(riwayah);
  const practice = useMemo(() => practiceOf(surah, riwayah, warshScript), [surah, riwayah, warshScript]);
  /** 0: the surah; then its questions, from 1; then the end. */
  const [at, setAt] = useState(0);
  const [answers, setAnswers] = useState<Record<number, { given: string; right: boolean }>>({});
  const { finds } = practice, total = finds.length + 1, find = finds[at - 1];
  useEffect(() => open(lesson.id, 0), [open, lesson.id]);
  const go = (to: number) => {
    voice.stop();
    if (to === total) { const said = Object.values(answers); finish(lesson.id, said.filter((x) => x.right).length, said.length); }
    setAt(to);
  };
  const again = () => { setAnswers({}); go(1); };
  const ayah = find && practice.ayahs[find.ayah], asked: Asked | undefined = find && {
    ask: t('tajweed.practice.find', { rule: ruleName(find.rule) }), why: ruleText(find.rule, riwayah), right: '', rule: find.rule,
    find: { ayahs: [[surah, ayah.number]], words: ayah.words, font: practice.font }, findName: String(ayah.number), answers: [find.words],
  };
  const rail = <StepsRail part={at + 1} total={total} value={at / total} palette={p} />;
  return <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar open title={lessonTitle(lesson)} palette={p} back={{ label: t('tajweed.lesson.exit'), onPress: leave }} />
    {at === total ? <Finished lesson={lesson} answers={Object.values(answers)} next={lessons.find((l) => l.number === lesson.number + 1)} onAgain={again} leave={leave} />
      : asked ? <Asking key={at} asked={asked} given={answers[at]} rail={rail} voice={voice} last={at === total - 1} only={false} onAnswer={(given, right) => setAnswers((all) => ({ ...all, [at]: { given, right } }))} onNext={() => go(at + 1)} />
        : <Surah surah={surah} practice={practice} riwayah={riwayah} rail={rail} voice={voice} onNext={() => go(1)} />}
  </SafeAreaView>;
}

type Picked = { ayah: number; word: number; /** The one read of its rules, by number. */ rule: number };
/** The surah whole: a touch on a coloured word tells its rule in the foot, a touch on an ayah's number plays it. */
function Surah({ surah, practice, riwayah, rail, voice, onNext }: { surah: PracticeSurah; practice: Practice; riwayah: Riwayah; rail: ReactNode; voice: Voice; onNext: () => void }) {
  const { palette: p } = useReadingPreferences(), { hide, hideMuted, foil } = gild(p);
  const [picked, setPicked] = useState<Picked | null>(null);
  const pick = useCallback((ayah: number, word: number, rule: number) => setPicked((now) => now?.ayah === ayah && now.word === word ? null : { ayah, word, rule }), []);
  const { toggle } = voice, latest = useRef(toggle);
  useEffect(() => { latest.current = toggle; });
  const play = useCallback((ayah: number) => latest.current(String(ayah), [[surah, ayah]]), [surah]);
  const whole = voice.playing === 'surah', rules = picked ? rulesOf(practice.ayahs[picked.ayah].words[picked.word]) : [], lesson = picked && lessonOfRule(ruleKey(picked.rule));
  return <>
    <ScrollView showsVerticalScrollIndicator={false}>
      <LeatherBand palette={p} style={{ paddingTop: 4, alignItems: 'center' }}>
        {rail}
        <Text style={{ color: hide, fontSize: 17, lineHeight: 28, textAlign: 'center', paddingHorizontal: 8 }}>{t('tajweed.practice.hint')}</Text>
        <WordButton icon={whole ? 'pause' : 'headphones'} onPress={() => toggle('surah', practice.ayahs.map((a) => [surah, a.number] as const))} palette={p}>{t(whole ? 'tajweed.lesson.stop' : 'tajweed.practice.listen')}</WordButton>
        {voice.failed && <Text accessibilityLiveRegion="polite" style={{ color: hide, fontSize: 15, lineHeight: 24, textAlign: 'center' }}>{t('tajweed.lesson.offline')}</Text>}
      </LeatherBand>
      <View style={[page, { gap: 0, paddingTop: 6 }]}>
        {practice.ayahs.map(({ number, words }, i) => <Ayah key={number} number={number} words={words} at={i} font={practice.font} picked={picked?.ayah === i ? picked.word : undefined} playing={voice.playing === String(number)} last={i === practice.ayahs.length - 1} onPick={pick} onPlay={play} palette={p} />)}
      </View>
    </ScrollView>
    <LeatherFoot palette={p} style={picked ? undefined : { paddingTop: 8 }}>
      {picked && <View accessibilityLiveRegion="polite" style={{ alignItems: 'center', gap: 2, paddingHorizontal: 8 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 22 }}>{rules.map((rule) => {
          const read = rule === picked.rule, name = <Text style={{ color: read ? foil : hideMuted, fontSize: 21, lineHeight: 36, fontFamily: 'ReaderNaskhBold' }}>{ruleName(rule)}</Text>;
          return rules.length === 1 ? <View key={rule}>{name}</View>
            : <Pressable key={rule} accessibilityRole="tab" accessibilityState={{ selected: read }} hitSlop={8} onPress={() => setPicked({ ...picked, rule })} style={{ borderBottomWidth: 2, borderColor: read ? foil : 'transparent' }}>{name}</Pressable>;
        })}</View>
        <Text style={{ color: hideMuted, fontSize: 15.5, lineHeight: 25, textAlign: 'center' }}>{ruleText(picked.rule, riwayah)}</Text>
      </View>}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', columnGap: 18, rowGap: 6, width: '100%' }}>
        {lesson && <WordButton icon="book" onPress={() => { voice.stop(); router.push({ pathname: '/tajweed/[lesson]', params: { lesson: lesson.lesson, part: lesson.part } }); }} palette={p}>{t('tajweed.learn')}</WordButton>}
        <ClaspButton label={practice.finds.length ? t('tajweed.lesson.toQuestion') : t('tajweed.lesson.finish')} onPress={onNext} palette={p} />
      </View>
    </LeatherFoot>
  </>;
}

/** An ayah in the colours of its rules, its number at its end. */
const Ayah = memo(function Ayah({ number, words, at, font, picked, playing, last, onPick, onPlay, palette: p }: { number: number; words: DrawnWord[]; at: number; font: Riwayah; picked?: number; playing: boolean; last: boolean; onPick: (ayah: number, word: number, rule: number) => void; onPlay: (ayah: number) => void; palette: ReaderPalette }) {
  const colours = useRuleColours(), size = useWindowDimensions().width < 350 ? 30 : 36, tint = playing ? p.primary : p.ornament;
  const shown = (word: DrawnWord, i: number) => {
    const rules = rulesOf(word), drawn = <QuranWord word={word} font={font} size={size} ink={p.foreground} mark={colours} />, room = { paddingHorizontal: size * 0.09, borderRadius: 8 };
    if (!rules.length) return <View key={i} accessible accessibilityRole="text" accessibilityLabel={word.text} style={room}>{drawn}</View>;
    return <Pressable key={i} accessibilityRole="button" accessibilityLabel={t('tajweed.practice.word', { word: word.text, rules: formatList(rules.map(ruleName)) })} accessibilityState={{ selected: picked === i }} onPress={() => onPick(at, i, rules[0])}
      style={({ pressed }) => [room, (picked === i || pressed) && { backgroundColor: withAlpha(p.ornament, 0.18) }]}>{drawn}</Pressable>;
  };
  return <View style={[s.ayah, { columnGap: size * 0.08, borderColor: sheetLine(p), borderBottomWidth: last ? 0 : 1 }]}>
    {words.slice(0, -1).map(shown)}
    {/* The number stays beside the last word. */}
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {shown(words.at(-1)!, words.length - 1)}
      <Pressable accessibilityRole="button" accessibilityLabel={playing ? t('tajweed.lesson.stop') : t('tajweed.practice.listenAyah', { ayah: number })} hitSlop={6} onPress={() => onPlay(number)} style={({ pressed }) => [s.number, { opacity: pressed ? 0.6 : 1 }]}>
        <Text style={{ color: tint, fontSize: 18, lineHeight: 26, fontFamily: 'UiNumericSemiBold' }}>{formatNumber(number)}</Text>
        <ReaderIcon name={playing ? 'pause' : 'headphones'} color={tint} size={17} />
      </Pressable>
    </View>
  </View>;
});

const s = StyleSheet.create({
  ayah: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', paddingVertical: 8 },
  number: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 10 },
});
