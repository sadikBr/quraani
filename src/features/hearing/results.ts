import type { HeardWord } from './follow';

/** A place to look at in a recitation: words of one ayah next to each other, all left out, or one said differently. */
export interface Spot {
  id: string; ayah: number; first: number; last: number;
  kind: 'missed' | 'wrong';
  heard?: string;
  /** The whole ayah was left out. */
  whole: boolean;
}
export interface Summary {
  spots: Spot[];
  /** Ayahs with words not heard well, and nothing else to say of them. */
  unclear: number[];
  /** Ayahs heard from end to end, every word right. */
  clean: number[];
  ok: number;
  /** Words passed. */
  total: number;
}

/** What a recitation comes to, up to where it stopped. */
export function summarize(words: readonly HeardWord[]): Summary {
  let last = words.length - 1;
  while (last >= 0 && words[last].status !== 'ok') last--;
  const passed = words.slice(0, last + 1);
  const sizes = new Map<number, number>();
  for (const w of words) sizes.set(w.ayah, (sizes.get(w.ayah) ?? 0) + 1);
  const spots: Spot[] = [], states = new Map<number, HeardWord['status'][]>();
  passed.forEach((w, i) => {
    const list = states.get(w.ayah); if (list) list.push(w.status); else states.set(w.ayah, [w.status]);
    if (w.status !== 'missed' && w.status !== 'wrong') return;
    const open = spots[spots.length - 1], before = passed[i - 1];
    if (w.status === 'missed' && open?.kind === 'missed' && open.ayah === w.ayah && before?.status === 'missed') { open.last = w.word; return; }
    spots.push({ id: `${w.ayah}:${w.word}`, ayah: w.ayah, first: w.word, last: w.word, kind: w.status, whole: false, ...(w.heard ? { heard: w.heard } : {}) });
  });
  for (const s of spots) s.whole = s.kind === 'missed' && states.get(s.ayah)?.length === sizes.get(s.ayah) && states.get(s.ayah)!.every((x) => x === 'missed');
  const told = new Set(spots.map((s) => s.ayah));
  return {
    spots,
    unclear: [...states].filter(([ayah, list]) => !told.has(ayah) && list.some((x) => x !== 'ok')).map(([ayah]) => ayah),
    clean: [...states].filter(([ayah, list]) => list.length === sizes.get(ayah) && list.every((x) => x === 'ok')).map(([ayah]) => ayah),
    ok: passed.filter((w) => w.status === 'ok').length, total: passed.length,
  };
}
