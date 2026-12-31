import type { Riwayah } from '@/features/quran-reader/riwayat';
import { tajweedRuleKey, toldByRiwayah, type TajweedRuleKey } from '@/features/quran-reader/utils/tajweed-rules';
import type { WarshScript } from '@/features/quran-reader/utils/quran-script';
import { t } from '@/i18n';
import type { DrawnWord } from './examples';
import type { PracticeSurah } from './lessons';

/**
 * The short surahs to practise on, every rule in them marked by its number, and what is asked of
 * them (`scripts/generate-tajweed-lessons.py`). The outlines are the lessons' own (`examples.ts`).
 */
interface Drawn { ayahs: number[]; words: DrawnWord[][]; mashriqi?: DrawnWord[][]; /** Which ayah, by its place; the rule's number; the words that have it. */ finds: [ayah: number, rule: number, words: number[]][] }
interface Data { version: number; /** The colours' own names, in the order of their numbers, from 1. */ rules: string[]; surahs: Record<string, Record<Riwayah, Drawn>> }
let loaded: Data | undefined;
const data = () => (loaded ??= require('@/assets/tajweed/practice-v1.json') as Data);

export interface Practice {
  font: Riwayah;
  ayahs: { number: number; words: DrawnWord[] }[];
  finds: { ayah: number; rule: number; words: number[] }[];
}
export function practiceOf(surah: PracticeSurah, riwayah: Riwayah, script: WarshScript): Practice {
  const { ayahs, words, mashriqi, finds } = data().surahs[surah][riwayah], eastern = riwayah === 'warsh' && script === 'mashriqi';
  return { font: eastern ? 'hafs' : riwayah, ayahs: ayahs.map((number, i) => ({ number, words: (eastern ? mashriqi! : words)[i] })), finds: finds.map(([ayah, rule, at]) => ({ ayah, rule, words: at })) };
}
/** The rules in a word, by number, from its beginning. */
export const rulesOf = (word: DrawnWord): number[] => [...new Set(word.glyphs.filter((mark, i) => i % 4 === 3 && mark))].reverse();

export const ruleKey = (rule: number): TajweedRuleKey => tajweedRuleKey(data().rules[rule - 1])!;
export const ruleName = (rule: number) => t(`reader.tajweedRules.${ruleKey(rule)}.name`);
export function ruleText(rule: number, riwayah: Riwayah) {
  const key = ruleKey(rule);
  return riwayah === 'warsh' && toldByRiwayah(key) ? t(`reader.tajweedRules.${key}.warsh`) : t(`reader.tajweedRules.${key}.text`);
}

/** The colours' own names, in the order of the rules' numbers. */
export const ruleColours = (): readonly string[] => data().rules;
