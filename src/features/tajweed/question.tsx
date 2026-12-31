import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { sheetLine } from '@/components/gilding/sheet';
import { Seal } from '@/components/gilding/pieces';
import { ON_GOLD } from '@/components/gilding/metal';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-icon';
import { withAlpha } from '@/features/quran-reader/design';
import type { Riwayah } from '@/features/quran-reader/riwayat';
import type { WarshScript } from '@/features/quran-reader/utils/quran-script';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { t } from '@/i18n';
import { example, findExample, type Example } from './examples';
import type { MarkId, RulingId } from './lessons';
import { useMarkColour, useRuleColours } from './lesson-parts';
import { practiceOf, ruleName, ruleText } from './practice';
import type { TestItem } from './test';
import { QuranWord } from './words';

/** The rulings one chooses from, by what they are of. */
const RULINGS = {
  nun: ['izhar', 'idghamGhunna', 'idghamPlain', 'iqlab', 'ikhfa'], mim: ['mimIkhfa', 'mimIdgham', 'mimIzhar'], lam: ['qamari', 'shamsi'], madd: ['natural', 'muttasil', 'munfasil', 'lazim'],
} as const satisfies Record<string, readonly RulingId[]>;
const kindOf = (ruling: RulingId) => (Object.keys(RULINGS) as (keyof typeof RULINGS)[]).find((kind) => (RULINGS[kind] as readonly RulingId[]).includes(ruling))!;
const KEYS = ['a', 'b', 'c'] as const;
interface Asked {
  ask: string; why: string;
  /** What it is about, over its answers. */
  about?: Example;
  options?: { value: string; label: string }[];
  /** The right option, or the words of each place that answers. */
  right: string; answers?: number[][];
  find?: Example;
  /** The colour of what answers: a ruling's; or in a whole surah's text, where every rule is marked, the number of the one asked for. */
  mark?: MarkId; rule?: number;
}
/** Which of the three orders its answers come in, so that the right one is not always at the head. */
const turned = (id: string) => { const n = [...id].reduce((sum, c) => sum + c.charCodeAt(0), 0) % KEYS.length; return [...KEYS.slice(n), ...KEYS.slice(0, n)]; };

/** A question in words: what is asked, its answers, and what is said after. */
export function askedOf(question: TestItem['asks'], riwayah: Riwayah, script: WarshScript): Asked {
  if (question.kind === 'surah') {
    const { ayahs, finds, font } = practiceOf(question.surah, riwayah, script), { ayah, rule, words } = finds[question.find];
    return { ask: t('tajweed.practice.find', { rule: ruleName(rule) }), why: ruleText(rule, riwayah), right: '', rule, find: { ayahs: [[question.surah, ayahs[ayah].number]], words: ayahs[ayah].words, font }, answers: [words] };
  }
  if (question.kind === 'find') {
    const found = findExample(question.id, riwayah, script);
    return { ask: t(`tajweed.finds.${question.id}.ask`), why: t(`tajweed.finds.${question.id}.why`), find: found, answers: found.answers, right: '', mark: question.mark };
  }
  if (question.kind === 'which') return { ask: t(`tajweed.which.${kindOf(question.ruling)}`), why: t(`tajweed.whichWhy.${question.ruling}`), about: example(question.words, riwayah, script),
    options: RULINGS[kindOf(question.ruling)].map((value) => ({ value, label: t(`tajweed.rulings.${value}`) })), right: question.ruling };
  const { id, words } = question;
  return { ask: t(`tajweed.asks.${id}.ask`), why: t(`tajweed.asks.${id}.why`), ...(words ? { about: example(words, riwayah, script) } : {}),
    options: turned(id).map((value) => ({ value, label: t(`tajweed.asks.${id}.${value}`) })), right: 'a' };
}

/** The answers to choose from: the one chosen in gold. */
export function Options({ asked, given, onAnswer, palette: p }: { asked: Asked; given: string | null; onAnswer: (value: string) => void; palette: ReaderPalette }) {
  return <View accessibilityRole="radiogroup">{asked.options!.map(({ value, label }, i) => {
    const chosen = given === value;
    return <Pressable key={value} accessibilityRole="radio" accessibilityState={{ checked: chosen }} aria-checked={chosen} onPress={() => onAnswer(value)}
      style={({ pressed }) => [s.option, { borderColor: sheetLine(p), borderBottomWidth: i === asked.options!.length - 1 ? 0 : 1, opacity: pressed ? 0.6 : 1 }]}>
      <Seal size={40} on={chosen} palette={p}>{chosen ? <ReaderIcon name="check" color={ON_GOLD} size={17} /> : <View />}</Seal>
      <Text style={{ flex: 1, minWidth: 0, color: chosen ? p.ornament : p.foreground, fontSize: 19, lineHeight: 32, fontFamily: 'ReaderNaskhBold' }}>{label}</Text>
    </Pressable>;
  })}</View>;
}

/** An ayah to look in: a touch on a word answers, and it stands on a ground of its own. `told`: after the test, the places that answer in their colour. */
export function FindInAyah({ asked, given, told = false, onAnswer, palette: p }: { asked: Asked; given: string | null; told?: boolean; onAnswer?: (value: string) => void; palette: ReaderPalette }) {
  const { words, font } = asked.find!, colours = useRuleColours(), one = useMarkColour(asked.mark), colour = asked.rule ? colours[asked.rule - 1] : one, narrow = useWindowDimensions().width < 350, size = told ? 32 : narrow ? 36 : 44;
  const shown = !told ? p.foreground : asked.rule ? colours.map((x, i) => i === asked.rule! - 1 ? x : p.foreground) : colour, right = new Set(asked.answers!.flat());
  return <View style={{ gap: 6 }}>
    {!told && <Text style={{ color: p.mutedForeground, fontSize: 15, lineHeight: 23, textAlign: 'center' }}>{t('tajweed.lesson.find')}</Text>}
    <View style={[s.ayah, { columnGap: size * 0.1 }]}>{words.map((word, i) => {
      const chosen = given === String(i), answers = told && right.has(i);
      return <Pressable key={i} accessibilityRole="button" accessibilityLabel={word.text} accessibilityState={{ selected: chosen, disabled: told }} disabled={told} onPress={() => onAnswer?.(String(i))}
        style={({ pressed }) => [{ paddingHorizontal: size * 0.1, borderRadius: 8 }, chosen && { backgroundColor: withAlpha(told ? answers ? colour : p.destructive : p.ornament, told ? 0.14 : 0.24) }, pressed && { backgroundColor: withAlpha(p.ornament, 0.18) }]}>
        <QuranWord word={word} font={font} size={size} ink={p.foreground} mark={shown} />
        {answers && <View aria-hidden style={{ position: 'absolute', start: size * 0.1, end: size * 0.1, bottom: 0, height: 2, backgroundColor: colour }} />}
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
