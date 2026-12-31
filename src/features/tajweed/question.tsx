import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { sheetLine } from '@/components/gilding/sheet';
import { Seal } from '@/components/gilding/pieces';
import { ON_GOLD } from '@/components/gilding/metal';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-icon';
import { withAlpha } from '@/features/quran-reader/design';
import { gild } from '@/features/quran-reader/gilding';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { t } from '@/i18n';
import { example, findExample, type Example } from './examples';
import type { MarkId, Question, RulingId } from './lessons';
import { useMarkColour, useRuleColours } from './lesson-parts';
import { QuranWord } from './words';

/** The rulings one chooses from, by what they are of. */
const RULINGS = {
  nun: ['izhar', 'idghamGhunna', 'idghamPlain', 'iqlab', 'ikhfa'], mim: ['mimIkhfa', 'mimIdgham', 'mimIzhar'], lam: ['qamari', 'shamsi'], madd: ['natural', 'muttasil', 'munfasil', 'lazim'],
} as const satisfies Record<string, readonly RulingId[]>;
const kindOf = (ruling: RulingId) => (Object.keys(RULINGS) as (keyof typeof RULINGS)[]).find((kind) => (RULINGS[kind] as readonly RulingId[]).includes(ruling))!;
const KEYS = ['a', 'b', 'c'] as const;
export interface Asked {
  ask: string; why: string;
  /** What it is about, over the answers. */
  about?: Example; aboutName?: string;
  options?: { value: string; label: string }[];
  /** The right option, or the words of each place that answers. */
  right: string; answers?: number[][];
  find?: Example; findName?: string;
  /** The colour of what answers: a ruling's; or in a whole surah's text, where every rule is marked, the number of the one asked for. */
  mark?: MarkId; rule?: number;
}
/** Which of the three orders its answers come in: the same each time it is met, another when it is asked again. */
const turned = (id: string, attempt: number) => { const n = ([...id].reduce((sum, c) => sum + c.charCodeAt(0), 0) + attempt) % KEYS.length; return [...KEYS.slice(n), ...KEYS.slice(0, n)]; };

/** A question in words: what is asked, its answers, and what is said after. */
export function useAsked(question: Question | undefined, attempt: number): Asked | null {
  const { preferences: { riwayah, warshScript } } = useReadingPreferences();
  if (!question) return null;
  if (question.kind === 'find') {
    const found = findExample(question.id, riwayah, warshScript);
    return { ask: t(`tajweed.finds.${question.id}.ask`), why: t(`tajweed.finds.${question.id}.why`), find: found, findName: question.id, answers: found.answers, right: '', mark: question.mark };
  }
  if (question.kind === 'which') return { ask: t(`tajweed.which.${kindOf(question.ruling)}`), why: t(`tajweed.whichWhy.${question.ruling}`), about: example(question.words, riwayah, warshScript), aboutName: question.words,
    options: RULINGS[kindOf(question.ruling)].map((value) => ({ value, label: t(`tajweed.rulings.${value}`) })), right: question.ruling };
  const { id, words } = question;
  return { ask: t(`tajweed.asks.${id}.ask`), why: t(`tajweed.asks.${id}.why`), ...(words ? { about: example(words, riwayah, warshScript), aboutName: words } : {}),
    options: turned(id, attempt).map((value) => ({ value, label: t(`tajweed.asks.${id}.${value}`) })), right: 'a' };
}

/** The answers to choose from. Once one is given: the right one in gold with a check, a wrong one chosen crossed. */
export function Options({ asked, given, onAnswer, palette: p }: { asked: Asked; given: string | null; onAnswer: (value: string) => void; palette: ReaderPalette }) {
  return <View accessibilityRole="radiogroup">{asked.options!.map(({ value, label }, i) => {
    const right = given !== null && value === asked.right, wrong = given === value && !right;
    return <Pressable key={value} accessibilityRole="radio" accessibilityState={{ checked: given === value, disabled: given !== null }} aria-checked={given === value} disabled={given !== null} onPress={() => onAnswer(value)}
      style={({ pressed }) => [s.option, { borderColor: sheetLine(p), borderBottomWidth: i === asked.options!.length - 1 ? 0 : 1, opacity: pressed ? 0.6 : given !== null && !right && !wrong ? 0.5 : 1 }]}>
      <Seal size={40} on={right} palette={p}>{right ? <ReaderIcon name="check" color={ON_GOLD} size={17} /> : wrong ? <ReaderIcon name="close" color={gild(p).foil} size={15} /> : <View />}</Seal>
      <Text style={{ flex: 1, minWidth: 0, color: right ? p.ornament : p.foreground, fontSize: 19, lineHeight: 32, fontFamily: 'ReaderNaskhBold' }}>{label}</Text>
    </Pressable>;
  })}</View>;
}

/** An ayah to look in: a touch on a word answers. After it, the places that answer show in their colour, the word touched on a ground of its own. */
export function FindInAyah({ asked, given, onAnswer, palette: p }: { asked: Asked; given: string | null; onAnswer: (value: string) => void; palette: ReaderPalette }) {
  const { words, font } = asked.find!, colours = useRuleColours(), one = useMarkColour(asked.mark), colour = asked.rule ? colours[asked.rule - 1] : one, narrow = useWindowDimensions().width < 350, size = narrow ? 36 : 44;
  const answer = given !== null, shown = !answer ? p.foreground : asked.rule ? colours.map((x, i) => i === asked.rule! - 1 ? x : p.foreground) : colour, right = new Set(asked.answers!.flat());
  return <View style={{ gap: 6 }}>
    {/* Its room stays once answered, so the words do not move under the finger. */}
    <Text aria-hidden={answer} style={{ color: p.mutedForeground, fontSize: 15, lineHeight: 23, textAlign: 'center', opacity: answer ? 0 : 1 }}>{t('tajweed.lesson.find')}</Text>
    <View style={[s.ayah, { columnGap: size * 0.1 }]}>{words.map((word, i) => {
      const chosen = given === String(i), told = answer && right.has(i);
      return <Pressable key={i} accessibilityRole="button" accessibilityLabel={word.text} accessibilityState={{ selected: chosen, disabled: answer }} disabled={answer} onPress={() => onAnswer(String(i))}
        style={({ pressed }) => [{ paddingHorizontal: size * 0.1, borderRadius: 8 }, chosen && { backgroundColor: withAlpha(told ? colour : p.destructive, 0.14) }, pressed && { backgroundColor: withAlpha(p.ornament, 0.18) }]}>
        <QuranWord word={word} font={font} size={size} ink={p.foreground} mark={shown} />
        {told && <View aria-hidden style={{ position: 'absolute', start: size * 0.1, end: size * 0.1, bottom: 0, height: 2, backgroundColor: colour }} />}
      </Pressable>;
    })}</View>
  </View>;
}
/** Whether an answer is right: the option, or a word of any place that answers. */
export const answersRightly = (asked: Asked, given: string) => asked.answers ? asked.answers.flat().includes(Number(given)) : given === asked.right;

const s = StyleSheet.create({
  option: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 66, paddingVertical: 8 },
  ayah: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center' },
});
