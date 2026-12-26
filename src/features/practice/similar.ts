import { ayahWords } from '@/features/quran-reader/utils/page-practice';
import { normalizeArabicSearch } from '@/features/quran-reader/utils/search';

/**
 * Similar ayahs (المتشابهات): places in the mushaf that share a run of words, then part ways. An
 * ayah is shown up to where they part, and how it goes on is chosen among its own words and those
 * of the places like it. Found in the edition's own text, so it works offline and in any riwayah.
 */

interface Source { ayahs: readonly { surahNumber: number; ayahNumber: number; text: string }[] }
/** A way to go on: the words from `word` on, in the ayah at `ayah` (its position in the mushaf). */
export interface Ending { ayah: number; word: number }
export interface Fork {
  /** Words of the ayah shown, up to where the places part. */
  shown: number;
  /** Words shared just before that point (the longest run with one of the others). */
  shared: number;
  /** Its own way on, then the others', the most alike first. */
  endings: Ending[];
}

/** Words the places share at least, before they part. */
export const MIN_SHARED = 4;
/** Words shared by more places than this are a common phrase, not a likeness. */
const MAX_PLACES = 12;
/** Ways on offered at most. */
export const MAX_ENDINGS = 4;
/** Words of the ayah shown at most: more would hide where to look. */
const MAX_SHOWN = 40;
/** Words of each way on that are shown. */
export const ENDING_WORDS = 4;

interface Runs { words: string[][]; places: Map<string, Ending[]>; forks: Map<number, Fork | null> }
const cache = new WeakMap<object, Runs>();

function runsOf(source: Source): Runs {
  const known = cache.get(source.ayahs);
  if (known) return known;
  const words = source.ayahs.map((a) => ayahWords(a.text).map(normalizeArabicSearch));
  // Where each run of `MIN_SHARED` words is followed by another word of its ayah.
  const places = new Map<string, Ending[]>();
  words.forEach((list, ayah) => {
    for (let word = MIN_SHARED; word < list.length; word++) {
      const key = list.slice(word - MIN_SHARED, word).join(' ');
      const at = places.get(key);
      if (at) at.push({ ayah, word }); else places.set(key, [{ ayah, word }]);
    }
  });
  const runs = { words, places, forks: new Map() };
  cache.set(source.ayahs, runs);
  return runs;
}

/** Where an ayah parts from the ones like it (the point with the longest run shared before it), or null. */
export function forkOf(source: Source, ayah: number): Fork | null {
  const { words, places, forks } = runsOf(source);
  const known = forks.get(ayah);
  if (known !== undefined) return known;
  const own = words[ayah] ?? [];
  let best: Fork | null = null;
  for (let word = MIN_SHARED; word < own.length && word <= MAX_SHOWN; word++) {
    const at = places.get(own.slice(word - MIN_SHARED, word).join(' ')) ?? [];
    if (at.length < 2 || at.length > MAX_PLACES) continue;
    const others = at.filter((x) => x.ayah !== ayah && words[x.ayah][x.word] !== own[word]).map((x) => {
      let shared = MIN_SHARED;
      while (shared < word && shared < x.word && own[word - shared - 1] === words[x.ayah][x.word - shared - 1]) shared++;
      return { ...x, shared };
    }).sort((a, b) => b.shared - a.shared || Math.abs(a.ayah - ayah) - Math.abs(b.ayah - ayah));
    if (!others.length || (best && others[0].shared <= best.shared)) continue;
    // Each way on starts with its own word, so that no two can both be right.
    const endings: Ending[] = [{ ayah, word }], taken = new Set([own[word]]), ayahs = new Set([ayah]);
    for (const x of others) {
      const next = words[x.ayah][x.word];
      if (taken.has(next) || ayahs.has(x.ayah) || endings.length >= MAX_ENDINGS) continue;
      taken.add(next); ayahs.add(x.ayah);
      endings.push({ ayah: x.ayah, word: x.word });
    }
    best = { shown: word, shared: others[0].shared, endings };
  }
  forks.set(ayah, best);
  return best;
}

/** A way on as it is offered: its first words, as the mushaf writes them. */
export function endingText(source: Source, { ayah, word }: Ending) {
  const words = ayahWords(source.ayahs[ayah].text);
  const text = words.slice(word, word + ENDING_WORDS).join('').trim();
  return word + ENDING_WORDS < words.length ? `${text} …` : text;
}
