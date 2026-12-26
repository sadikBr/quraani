import type { PlanIndex } from '@/features/plans/engine';
import { addDays } from '@/features/plans/dates';
import type { Heard, Mistake } from '@/features/plans/mistakes';
import type { AyahSpan } from '@/features/plans/types';
import type { PlaceStat } from '@/features/practice/progress';

/**
 * How well each page of the mushaf is known, from what the app already records: what is memorized,
 * the tasmee', and the recitations heard in the halaqat. Pure; tested in `tests/memorization-map.test.js`.
 */
export type Strength =
  /** Not memorized. */
  | 'none'
  /** Memorized; not recited in the last `FRESH_DAYS` days (or never). */
  | 'due'
  /** Recited lately, with no mistake standing. */
  | 'strong'
  /** A hesitation stands. */
  | 'shaky'
  /** A mistake stands. */
  | 'weak';
export const STRENGTHS = ['strong', 'due', 'shaky', 'weak'] as const satisfies readonly Strength[];
/** A page recited well stays strong this long. */
export const FRESH_DAYS = 30;

export interface PageStrength {
  page: number; juz: number;
  /** Its ayahs in the mushaf's order. */
  start: number; end: number;
  /** Of its ayahs, those memorized. */
  memorized: number;
  strength: Strength;
  /** The day it was last recited, in part or whole. */
  last?: string;
  mistakes: Mistake[];
}

const spansOf = new WeakMap<object, { page: number; juz: number; start: number; end: number }[]>();
/** The mushaf's pages, each with its ayahs and the juz' it begins in. */
export function pagesOf(index: Pick<PlanIndex, 'ayahs' | 'juzs'>) {
  let pages = spansOf.get(index.ayahs);
  if (!pages) {
    pages = [];
    let juz = 1;
    for (let i = 0; i < index.ayahs.length; i++) {
      while (juz < 30 && i >= index.juzs[juz]) juz++;
      const page = index.ayahs[i].pageNumber, last = pages[pages.length - 1];
      if (last?.page === page) last.end = i + 1; else pages.push({ page, juz, start: i, end: i + 1 });
    }
    spansOf.set(index.ayahs, pages);
  }
  return pages;
}

export function pageStrengths(index: Pick<PlanIndex, 'ayahs' | 'juzs'>, { memorized, places, heard, standing, today }: {
  memorized: readonly AyahSpan[]; places: Readonly<Record<string, PlaceStat>>; heard: readonly Heard[]; standing: readonly Mistake[]; today: string;
}): PageStrength[] {
  // The last day each ayah was recited. A place of the tasmee' stands for its own ayah.
  const last = new Map<number, string>();
  const at = new Map(index.ayahs.map((a, i) => [`${a.surahNumber}:${a.ayahNumber}`, i]));
  const note = (ayah: number, date: string) => { if ((last.get(ayah) ?? '') < date) last.set(ayah, date); };
  for (const [key, stat] of Object.entries(places)) { const i = at.get(key); if (i !== undefined) note(i, stat.date); }
  for (const { date, recitations } of heard) for (const { portion } of recitations) {
    const from = at.get(`${portion.from.surah}:${portion.from.ayah}`), to = at.get(`${portion.to.surah}:${portion.to.ayah}`);
    if (from !== undefined && to !== undefined) for (let i = from; i <= to; i++) note(i, date);
  }
  const fresh = addDays(today, -FRESH_DAYS);
  return pagesOf(index).map(({ page, juz, start, end }) => {
    const known = memorized.reduce((n, s) => n + Math.max(0, Math.min(s.end, end) - Math.max(s.start, start)), 0);
    const mistakes = standing.filter((m) => m.ordinal >= start && m.ordinal < end);
    let recent: string | undefined;
    for (let i = start; i < end; i++) { const day = last.get(i); if (day && (!recent || day > recent)) recent = day; }
    const strength: Strength = mistakes.some((m) => m.kind === 'wrong') ? 'weak' : mistakes.length ? 'shaky' : !known ? 'none' : recent && recent >= fresh ? 'strong' : 'due';
    return { page, juz, start, end, memorized: known, strength, ...(recent ? { last: recent } : {}), mistakes };
  });
}
