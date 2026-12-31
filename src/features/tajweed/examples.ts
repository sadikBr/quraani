import type { Riwayah } from '@/features/quran-reader/riwayat';
import type { WarshScript } from '@/features/quran-reader/utils/quran-script';

/**
 * The lessons' examples: words of the bundled Quran text, already shaped, each a run of outlines
 * (`scripts/generate-tajweed-lessons.py`). One letter of a word can so take a colour of its own.
 */
export interface DrawnWord {
  text: string;
  /** How far it reaches, in the font's units. */
  width: number;
  /** Its glyphs in fours: which, its place across and down, and whether it is marked. */
  glyphs: number[];
}
interface Drawn { ayahs: [surah: number, ayah: number][]; hafs?: DrawnWord[]; warsh?: DrawnWord[]; mashriqi?: DrawnWord[] }
interface Find extends Drawn { /** The words of each place that answers, by their order. */ answers: number[][] }
interface Data {
  version: number;
  examples: Record<string, Partial<Record<Riwayah, Drawn>>>;
  finds: Record<string, Record<Riwayah, Find>>;
  /** The names of the surahs they are in, by number. */
  names: Record<string, string>;
  /** Outlines: where one starts, then its steps, each from the last. */
  fonts: Record<Riwayah, { upem: number; glyphs: Record<string, [number, number, string]> }>;
}
let loaded: Data | undefined;
// Read when a lesson is first opened, not with the app.
const data = () => (loaded ??= require('@/assets/tajweed/lessons-v1.json') as Data);

export interface Example { ayahs: [number, number][]; words: DrawnWord[]; font: Riwayah }
const drawn = (from: Drawn, riwayah: Riwayah, script: WarshScript): Example =>
  riwayah === 'warsh' && script === 'mashriqi' ? { ayahs: from.ayahs, words: from.mashriqi!, font: 'hafs' } : { ayahs: from.ayahs, words: from[riwayah]!, font: riwayah };

export function example(id: string, riwayah: Riwayah, script: WarshScript): Example {
  const found = data().examples[id]?.[riwayah];
  if (!found) throw new Error(`No example ${id} in ${riwayah}`);
  return drawn(found, riwayah, script);
}
export function findExample(id: string, riwayah: Riwayah, script: WarshScript): Example & { answers: number[][] } {
  const found = data().finds[id]?.[riwayah];
  if (!found) throw new Error(`No ayah ${id} in ${riwayah}`);
  return { ...drawn(found, riwayah, script), answers: found.answers };
}

const paths = new WeakMap<DrawnWord, { ink: string; mark: string }>();
/** A word as two paths, its ink and what is marked in it, in the font's units with the baseline at 0. */
export function wordPaths(word: DrawnWord, font: Riwayah): { ink: string; mark: string } {
  const known = paths.get(word);
  if (known) return known;
  const { glyphs } = data().fonts[font], made = { ink: '', mark: '' };
  for (let i = 0; i < word.glyphs.length; i += 4) {
    const [id, x, y, marked] = word.glyphs.slice(i, i + 4), [x0, y0, steps] = glyphs[id];
    made[marked ? 'mark' : 'ink'] += `M${x + x0} ${y + y0}${steps}`;
  }
  paths.set(word, made);
  return made;
}
export const surahOf = (number: number) => data().names[number];
export const unitsPerEm = (font: Riwayah) => data().fonts[font].upem;
