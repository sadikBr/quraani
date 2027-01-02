import { expect, test } from 'bun:test';
import bundle from '../assets/quran/mushaf-4.json';
import colours from '../assets/tajweed/warsh-azraq-v1.json';
import { expandBundledMushaf } from '../src/lib/quranpedia/bundled';
import { decodeQuran } from '../src/lib/quranpedia/validation';
import { readerThemes } from '../src/features/quran-reader/theme';
import { endsOnPage, partText } from '../src/features/quran-reader/utils/ayah-part';
import { prepareReaderContent } from '../src/features/quran-reader/utils/content';
import { ayahWords, createPagePractice, practiceVisibility } from '../src/features/quran-reader/utils/page-practice';
import { ayahDestination, restoreReadingPosition } from '../src/features/quran-reader/utils/navigation';
import { tajweedTextDocument, tajweedTextState } from '../src/features/quran-reader/utils/tajweed-text-document';
import { paginateByThumun } from '../src/features/quran-reader/utils/thumun-pages';
import { decodeWarshTajweed } from '../src/features/quran-reader/utils/warsh-tajweed';

const content = prepareReaderContent(decodeQuran(expandBundledMushaf(bundle), 4)), paged = paginateByThumun(content);
const key = (ayah) => `${ayah.surahNumber}:${ayah.ayahNumber}`;
const split = paged.pages.filter((page) => page.ayahs[0].part);

test('every page of a thumun starts at its mark, or opens a surah', () => {
  expect(paged.pages).toHaveLength(480);
  let marked = 0;
  for (const { ayahs } of paged.pages) {
    const shown = ayahs.map(partText);
    if (shown[0].startsWith('۞')) marked++; else expect(ayahs[0].ayahNumber).toBe(1);
    // And no mark is left inside a page.
    expect(shown.join(' ').lastIndexOf('۞')).toBeLessThanOrEqual(0);
  }
  expect(marked).toBe(435);
});

test('an ayah with the mark inside it is on both pages, and nothing of the text is lost or said twice', () => {
  expect(split.map((page) => `${page.number} ${key(page.ayahs[0])}`)).toEqual(['10 2:84', '24 2:195', '30 2:233', '48 3:80', '64 4:19', '74 4:91', '82 4:156', '90 5:34', '338 33:37', '436 59:2', '446 65:6', '458 72:23']);
  for (const page of split) {
    const first = paged.pages[page.number - 2].ayahs.at(-1), rest = page.ayahs[0];
    expect(key(first)).toBe(key(rest));
    expect([first.pageNumber, rest.pageNumber]).toEqual([page.number - 1, page.number]);
    expect(`${partText(first)} ${partText(rest)}`).toBe(rest.text);
    expect([endsOnPage(first), endsOnPage(rest)]).toEqual([false, true]);
    // Going to the ayah opens where it begins.
    expect(ayahDestination(paged, rest.surahNumber, rest.ayahNumber).pageNumber).toBe(page.number - 1);
    // A place saved on the second page stays there.
    const saved = { mushafId: 4, pageNumber: page.number, ayah: { mushafId: 4, surahNumber: rest.surahNumber, ayahNumber: rest.ayahNumber }, scrollY: 12, paging: 'thumun' };
    expect(restoreReadingPosition(JSON.stringify(saved), paged).pageNumber).toBe(page.number);
  }
  const text = (pages) => pages.flatMap((page) => page.ayahs.map(partText)).join(' ');
  expect(text(paged.pages)).toBe(text(content.pages));
});

test('the parts keep their colours, their hidden words and one number', () => {
  const strip = (html) => html.replace(/<[^>]+>/g, '');
  for (const page of split) for (const { ayahs, number, mushafId } of [paged.pages[page.number - 2], page]) {
    const practice = createPagePractice({ ayahs, number, mushafId }), at = ayahs.findIndex((ayah) => ayah.part), ayah = ayahs[at];
    expect(practice.ayahs[at].words).toEqual(ayahWords(partText(ayah)));
    const surah = content.quran.surahs[ayah.surahNumber - 1];
    const runs = decodeWarshTajweed(surah, colours);
    const state = JSON.parse(tajweedTextState([ayah], runs, false, readerThemes.light, null, practiceVisibility(practice, 0)))[0];
    expect(strip(state.words.join(''))).toBe(partText(ayah));
    // The same colours as in the whole ayah.
    const whole = JSON.parse(tajweedTextState([{ ...ayah, part: undefined }], runs, false, readerThemes.light, null))[0].words;
    const own = state.words.map((word) => word.trimEnd()), from = ayah.part.start ? whole.length - own.length : 0;
    expect(own.slice(1, -1)).toEqual(whole.slice(from, from + own.length).slice(1, -1));
    const html = tajweedTextDocument([ayah], 'flowing', 'data:', 32, false, readerThemes.light);
    expect(html.includes(`>${ayah.marker}</span>`)).toBe(endsOnPage(ayah));
  }
});
