import type { PageStrength, Strength } from './strength';

/**
 * «روضة المحفوظ»: the mushaf as a garden of thirty flowers, a petal for each page. What it says of
 * the user's memorization, worked out from the pages' strengths. Pure; tested in
 * `tests/memorization-map.test.js`.
 */
export interface Flower {
  juz: number; pages: PageStrength[];
  /** Every ayah of it memorized. */
  complete: boolean;
  /** Pages memorized, whole or in part. */
  known: number;
}

/** The thirty, in the order they are memorized: from the last juz' when that is where the user began. */
export function flowersOf(pages: readonly PageStrength[]): Flower[] {
  const flowers: Flower[] = [];
  for (const page of pages) { const last = flowers[flowers.length - 1]; if (last?.juz === page.juz) last.pages.push(page); else flowers.push({ juz: page.juz, pages: [page], complete: false, known: 0 }); }
  for (const f of flowers) { f.known = f.pages.filter((x) => x.memorized).length; f.complete = f.pages.every((x) => x.memorized === x.end - x.start); }
  const half = flowers.length / 2, count = (list: Flower[]) => list.reduce((n, f) => n + f.known, 0);
  return count(flowers.slice(half)) > count(flowers.slice(0, half)) ? flowers.reverse() : flowers;
}

/** What the garden has grown to, by whole juz' memorized. */
export const STAGES = [['seed', 0], ['sprout', 1], ['shrub', 3], ['tree', 5], ['orchard', 10], ['meadow', 20], ['garden', 30]] as const;
export type Stage = typeof STAGES[number][0];
export function stageOf(flowers: readonly Flower[]): { stage: Stage; juzs: number; next: Stage | null; left: number; progress: number } {
  const juzs = flowers.filter((f) => f.complete).length;
  let i = STAGES.length - 1;
  while (STAGES[i][1] > juzs) i--;
  const next = STAGES[i + 1];
  if (!next) return { stage: STAGES[i][0], juzs, next: null, left: 0, progress: 1 };
  // The juz' under way counts by its pages: the fullest of those not whole yet.
  const under = Math.max(0, ...flowers.filter((f) => !f.complete).map((f) => f.pages.filter((x) => x.memorized === x.end - x.start).length / f.pages.length));
  return { stage: STAGES[i][0], juzs, next: next[0], left: next[1] - juzs, progress: Math.min(1, (juzs + under - STAGES[i][1]) / (next[1] - STAGES[i][1])) };
}

/** The page to look after first: a mistake, then a hesitation, then the one left the longest. */
export function neediest(pages: readonly PageStrength[]): PageStrength | null {
  const rank: Partial<Record<Strength, number>> = { weak: 0, shaky: 1, due: 2 };
  return pages.filter((x) => rank[x.strength] !== undefined)
    .sort((a, b) => rank[a.strength]! - rank[b.strength]! || b.mistakes.length - a.mistakes.length || (a.last ?? '').localeCompare(b.last ?? '') || b.memorized - a.memorized)[0] ?? null;
}

const LETTERS: Record<Strength, string> = { none: 'n', due: 'd', strong: 's', shaky: 'h', weak: 'w' };
/** The garden as it was left, to tell what opened since: a letter for each page. */
export const snapshot = (pages: readonly PageStrength[]) => [...pages].sort((a, b) => a.page - b.page).map((x) => LETTERS[x.strength]).join('');
/** The pages mastered since `before`; none the first time. */
export function bloomed(pages: readonly PageStrength[], before: string | undefined): PageStrength[] {
  const list = [...pages].sort((a, b) => a.page - b.page);
  return before?.length === list.length ? list.filter((x, i) => x.strength === 'strong' && before[i] !== 's') : [];
}
