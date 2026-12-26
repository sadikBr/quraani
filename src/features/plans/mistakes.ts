import type { Portion, Recitation } from '@/features/halaqat/model';
import type { PlaceStat } from '@/features/practice/progress';
import { addDays } from './dates';
import type { PlanIndex } from './engine';
import type { MistakeReview, RevisionPlan } from './types';

/**
 * The places a revision goal brings back sooner than its turn through the memorized Quran: those
 * missed or hesitated over in the tasmee' or heard so in a halaqa. Each returns after a day, then
 * further and further apart until it holds; a new mistake there starts it over. Worked out from the
 * records themselves; the goal only notes which were revised (`reviews`). Pure, tested in
 * `tests/revision-mistakes.test.js`.
 */
export interface Mistake {
  /** Its surah and ayah («2:255»). */
  key: string;
  ordinal: number;
  kind: 'wrong' | 'hesitant';
  /** The day it was made. */
  date: string;
  source: 'practice' | 'halaqa';
}
/** Days before a place returns: after the mistake, then after each time it was revised. */
export const RETURNS = { wrong: [1, 3, 7, 16], hesitant: [1, 7] } as const;
/** The most places brought back in a day. */
export const MISTAKES_A_DAY = 5;

export interface Heard { date: string; recitations: readonly Recitation[] }

const covers = ({ from, to }: Portion, surah: number, ayah: number) =>
  (surah > from.surah || (surah === from.surah && ayah >= from.ayah)) && (surah < to.surah || (surah === to.surah && ayah <= to.ayah));

const ordinals = new WeakMap<object, Map<string, number>>();
function ordinalsOf(index: Pick<PlanIndex, 'ayahs'>) {
  let map = ordinals.get(index.ayahs);
  if (!map) ordinals.set(index.ayahs, map = new Map(index.ayahs.map((a, i) => [`${a.surahNumber}:${a.ayahNumber}`, i])));
  return map;
}

/**
 * The mistakes that still stand, one per ayah (the latest; of the same day, the worse): from the
 * tasmee' (`places`, whose last grade was not «أتقنت») and from the halaqat (`heard`: the marks put
 * at an ayah). Reciting the place well later, in either, clears it.
 */
export function standingMistakes(places: Readonly<Record<string, PlaceStat>>, heard: readonly Heard[], index: Pick<PlanIndex, 'ayahs'>): Mistake[] {
  const at = ordinalsOf(index);
  const found = new Map<string, Mistake>();
  const add = (key: string, kind: Mistake['kind'], date: string, source: Mistake['source']) => {
    const ordinal = at.get(key), known = found.get(key);
    if (ordinal === undefined || (known && (known.date > date || (known.date === date && (known.kind === 'wrong' || kind === 'hesitant'))))) return;
    found.set(key, { key, ordinal, kind, date, source });
  };
  for (const [key, stat] of Object.entries(places)) if (stat.last !== 'good') add(key, stat.last, stat.date, 'practice');
  const recited = heard.flatMap(({ date, recitations }) => recitations.map((r) => ({ date, portion: r.portion, marks: r.marks })));
  for (const { date, marks } of recited) {
    for (const mark of marks) if (mark.at) add(`${mark.at.surah}:${mark.at.ayah}`, mark.kind === 'mistake' ? 'wrong' : 'hesitant', date, 'halaqa');
  }
  for (const [key, mistake] of found) {
    const [surah, ayah] = key.split(':').map(Number);
    const place = places[key];
    const mastered = place?.last === 'good' && place.date > mistake.date;
    // (Marks without a place can't clear anything: which ayah they were on isn't known.)
    const heardWell = recited.some((r) => r.date > mistake.date && covers(r.portion, surah, ayah) && r.marks.every((m) => m.at && (m.at.surah !== surah || m.at.ayah !== ayah)));
    if (mastered || heardWell) found.delete(key);
  }
  return [...found.values()].sort((a, b) => a.ordinal - b.ordinal);
}

/** The day a place returns; undefined once it held as many times as it had to. */
export function returnDay(mistake: Mistake, review: MistakeReview | undefined): string | undefined {
  // Revised for an earlier mistake: this one starts it over.
  if (!review || review.of !== mistake.date) return addDays(mistake.date, RETURNS[mistake.kind][0]);
  const wait: number | undefined = RETURNS[mistake.kind][review.times];
  return wait === undefined ? undefined : addDays(review.on, wait);
}

export interface DayMistake extends Mistake { revised: boolean }
/**
 * The places for `today`: those revised already, then those due, the mistakes before the
 * hesitations and the longest waiting first, `MISTAKES_A_DAY` in all (the rest come tomorrow). Only
 * what the goal holds as memorized.
 */
export function mistakesFor(plan: RevisionPlan, mistakes: readonly Mistake[], today: string): DayMistake[] {
  if (plan.status !== 'active' || plan.followMistakes === false || today < plan.startDate) return [];
  const mine = mistakes.filter((m) => plan.memorized.some((r) => r.start <= m.ordinal && m.ordinal < r.end));
  const reviewOf = (m: Mistake) => { const review = plan.reviews?.[m.key]; return review?.of === m.date ? review : undefined; };
  const revised = mine.filter((m) => reviewOf(m)?.on === today).map((m) => ({ ...m, revised: true }));
  const due = mine.flatMap((m) => {
    const day = reviewOf(m)?.on === today ? undefined : returnDay(m, plan.reviews?.[m.key]);
    return day && day <= today ? [{ ...m, day }] : [];
  }).sort((a, b) => (a.kind === b.kind ? 0 : a.kind === 'wrong' ? -1 : 1) || a.day.localeCompare(b.day) || a.ordinal - b.ordinal)
    .slice(0, Math.max(0, MISTAKES_A_DAY - revised.length)).map(({ day: _day, ...m }) => ({ ...m, revised: false }));
  return [...due, ...revised].sort((a, b) => a.ordinal - b.ordinal);
}

/** Notes that a place was revised today, or takes that back. Reviews of mistakes that no longer stand are dropped. */
export function reviewMistake(plan: RevisionPlan, mistake: Mistake, revised: boolean, today: string, standing: readonly Mistake[]): RevisionPlan {
  const dates = new Map(standing.map((m) => [m.key, m.date]));
  const reviews = Object.fromEntries(Object.entries(plan.reviews ?? {}).filter(([key, r]) => dates.get(key) === r.of));
  const current: MistakeReview | undefined = reviews[mistake.key];
  if (revised) {
    if (current?.on === today) return plan;
    reviews[mistake.key] = { of: mistake.date, on: today, times: (current?.times ?? 0) + 1, ...(current ? { before: current.on } : {}) };
  } else {
    if (current?.on !== today) return plan;
    if (current.times > 1 && current.before) reviews[mistake.key] = { of: current.of, on: current.before, times: current.times - 1 };
    else delete reviews[mistake.key];
  }
  return { ...plan, reviews };
}
