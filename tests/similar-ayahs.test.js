import { describe, expect, test } from 'bun:test';
import warsh from '../assets/quran/mushaf-4.json';
import hafs from '../assets/quran/mushaf-2.json';
import { expandBundledMushaf } from '../src/lib/quranpedia/bundled';
import { decodeQuran } from '../src/lib/quranpedia/validation';
import { answersRight, ayahOf, choosePlaces, placeFor, placesAt, reshuffled, seededRandom } from '../src/features/practice/engine';
import { endingText, forkOf, MAX_ENDINGS, MIN_SHARED } from '../src/features/practice/similar';
import { placeWords } from '../src/features/practice/place-view';
import { ayahWords } from '../src/features/quran-reader/utils/page-practice';
import { normalizeArabicSearch } from '../src/features/quran-reader/utils/search';

const read = (data, id) => ({ ayahs: decodeQuran(expandBundledMushaf(data), id).surahs.flatMap((s) => s.ayahs) });
const mushafs = { warsh: read(warsh, 4), hafs: read(hafs, 2) };

describe.each(Object.entries(mushafs))('similar ayahs in the %s mushaf', (_name, source) => {
  const words = source.ayahs.map((a) => ayahWords(a.text).map(normalizeArabicSearch));
  test('each parts from the others after the same words, and every way on starts differently', () => {
    let found = 0;
    source.ayahs.forEach((_a, i) => {
      const fork = forkOf(source, i);
      if (!fork) return;
      found++;
      const [own, ...others] = fork.endings;
      expect(own).toEqual({ ayah: i, word: fork.shown });
      expect(others.length).toBeGreaterThan(0);
      expect(fork.endings.length).toBeLessThanOrEqual(MAX_ENDINGS);
      const before = words[i].slice(fork.shown - MIN_SHARED, fork.shown);
      for (const x of others) expect(words[x.ayah].slice(x.word - MIN_SHARED, x.word)).toEqual(before);
      expect(new Set(fork.endings.map((x) => words[x.ayah][x.word])).size).toBe(fork.endings.length);
      expect(new Set(fork.endings.map((x) => endingText(source, x))).size).toBe(fork.endings.length);
    });
    expect(found).toBeGreaterThan(800);
  });

  test('a session asks them over the scope, choices in any order, and hides the rest', () => {
    const places = choosePlaces(source, [{ start: 0, end: 800 }], { cue: 'similar', reach: 'ayah', count: 10 }, undefined, seededRandom(3));
    expect(places).toHaveLength(10);
    for (const place of places) {
      expect(place).toMatchObject({ kind: 'similar', surah: true, end: place.ayah + 1 });
      expect(place.endings.map((x) => x.ayah)).toContain(place.ayah);
      expect(answersRight(place, place.ayah)).toBe(true);
      expect(answersRight(place, place.endings.find((x) => x.ayah !== place.ayah).ayah)).toBe(false);
      const { total, ayahs } = placeWords(source, place);
      expect(ayahs).toHaveLength(1);
      expect(total).toBe(ayahs[0].words.length - place.shown);
    }
    const again = reshuffled(places, seededRandom(9));
    expect(again.map((p) => new Set(p.endings.map((x) => x.ayah)))).toEqual(places.map((p) => new Set(p.endings.map((x) => x.ayah))));
  });
});

test('a well-known pair: «ولا يقبل منها» in Al-Baqarah', () => {
  const source = mushafs.hafs;
  const fork = forkOf(source, ayahOf(source, '2:48'));
  expect(fork.endings.map((x) => `${source.ayahs[x.ayah].surahNumber}:${source.ayahs[x.ayah].ayahNumber}`)).toContain('2:123');
});

test('an ayah like no other is asked to be completed instead', () => {
  const source = mushafs.hafs;
  const alone = source.ayahs.findIndex((_a, i) => i > 300 && !forkOf(source, i) && placeFor(source, i, { cue: 'complete', reach: 'ayah' }, [{ start: 0, end: 6236 }]));
  expect(placeFor(source, alone, { cue: 'similar', reach: 'ayah' }, [{ start: 0, end: 6236 }])).toBeNull();
  expect(placesAt(source, [alone], { cue: 'similar', reach: 'ayah' })[0].kind).toBe('complete');
});
