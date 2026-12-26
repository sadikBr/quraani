import type { HeardWord } from './follow';

/** A place the recitation was held at: words of one ayah next to each other, left out, said differently, or shown before they were said. */
export interface Spot {
  id: string; ayah: number; first: number; last: number;
  kind: 'missed' | 'wrong' | 'hint';
  heard?: string;
  /** How many more times it was tried without success. */
  tries: number;
  /** Shown to the reciter. */
  hinted: boolean;
  /** Said right in the end. */
  fixed: boolean;
}
/** How an ayah went: from memory without a stop, with one, or not said to its end. */
export type AyahState = 'clean' | 'helped' | 'open';
export interface Summary {
  spots: Spot[];
  /** Ayahs with words not heard well, and nothing else to say of them. */
  unclear: number[];
  /** Ayahs heard from end to end, every word right the first time. */
  clean: number[];
  /** Words said; those of them that needed no stop and no hint; the most of these in a row. */
  total: number; first: number; streak: number;
  /** Every ayah of the portion, in order. */
  ayahs: { ayah: number; state: AyahState }[];
  done: boolean;
}

/** Words in a row just said without a stop or a hint. */
export function streakAt(words: readonly HeardWord[], at: number) {
  let n = 0;
  while (n < at && !words[at - 1 - n].slip && !words[at - 1 - n].hinted) n++;
  return n;
}

/** What a recitation comes to, up to where it stopped. */
export function summarize(words: readonly HeardWord[]): Summary {
  const spots: Spot[] = [], groups = new Map<number, HeardWord[]>();
  let total = 0, first = 0, streak = 0, run = 0;
  words.forEach((w, i) => {
    const group = groups.get(w.ayah); if (group) group.push(w); else groups.set(w.ayah, [w]);
    const helped = !!w.slip || !!w.hinted;
    if (w.status) { total++; if (helped) run = 0; else { first++; streak = Math.max(streak, ++run); } }
    if (!helped) return;
    const kind = w.slip?.kind ?? 'hint', open = spots[spots.length - 1], before = words[i - 1];
    if (open && open.kind === kind && kind !== 'wrong' && open.ayah === w.ayah && before.word === open.last) {
      open.last = w.word; open.tries = Math.max(open.tries, w.slip?.tries ?? 0); open.hinted ||= !!w.hinted; open.fixed &&= !!w.status;
    } else spots.push({ id: `${w.ayah}:${w.word}`, ayah: w.ayah, first: w.word, last: w.word, kind, tries: w.slip?.tries ?? 0, hinted: !!w.hinted, fixed: !!w.status, ...(w.slip?.heard ? { heard: w.slip.heard } : {}) });
  });
  const all = [...groups], told = new Set(spots.map((s) => s.ayah));
  const said = (list: HeardWord[]) => list.every((w) => w.status);
  return {
    spots, total, first, streak,
    unclear: all.filter(([ayah, list]) => !told.has(ayah) && list.some((w) => w.status === 'unclear')).map(([ayah]) => ayah),
    clean: all.filter(([ayah, list]) => !told.has(ayah) && list.every((w) => w.status === 'ok')).map(([ayah]) => ayah),
    ayahs: all.map(([ayah, list]) => ({ ayah, state: !said(list) ? 'open' : told.has(ayah) ? 'helped' : 'clean' })),
    done: words.every((w) => w.status),
  };
}
