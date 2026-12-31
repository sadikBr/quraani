import { expect, test } from 'bun:test';
import data from '../assets/tajweed/warsh-azraq-v1.json';
import bundle from '../assets/quran/mushaf-4.json';
import { expandBundledMushaf } from '../src/lib/quranpedia/bundled';
import { decodeQuran } from '../src/lib/quranpedia/validation';
import { decodeWarshTajweed } from '../src/features/quran-reader/utils/warsh-tajweed';
import { tajweedColor } from '../src/features/quran-reader/utils/tajweed';
import { tajweedTextDocument, tajweedTextState } from '../src/features/quran-reader/utils/tajweed-text-document';
import { createPagePractice, practiceVisibility } from '../src/features/quran-reader/utils/page-practice';
import { readerThemes } from '../src/features/quran-reader/theme';

// The colours are made for the text bundled with the app: a few of its surahs.
const surahs = decodeQuran(expandBundledMushaf(bundle), 4).surahs.filter((s) => [1, 2, 20, 67, 114].includes(s.number));
test('offline Warsh annotations cover all 6,214 ayahs with bounded, ordered color spans', () => {
  expect(data.mushafId).toBe(4);
  expect(data.route).toBe('warsh-al-azraq');
  expect(data.boundary).toBe('stop-at-each-ayah');
  expect(Object.keys(data.ayahs)).toHaveLength(6214);
  expect(new Set(Object.keys(data.ayahs).map((key) => key.split(':')[0])).size).toBe(114);
  for (const [fingerprint, spans] of Object.values(data.ayahs)) {
    const length = Number(fingerprint.split('-')[0]);
    let previous = 0;
    expect(spans.every(([start, end, rule]) => {
      const valid = start >= previous && end > start && end <= length && Number.isInteger(rule) && !!data.rules[rule];
      previous = end;
      return valid;
    })).toBe(true);
  }
  for (const rule of data.rules) for (const dark of [false, true]) {
    expect(tajweedColor(rule, dark, 'unmapped')).not.toBe('unmapped');
  }
});

test('color spans preserve original Warsh spelling, marks, numbering and maddah', () => {
  for (const surah of surahs) {
    const colored = decodeWarshTajweed(surah, data);
    for (const ayah of surah.ayahs) expect(colored[ayah.ayahNumber].map((r) => r.text).join('')).toBe(ayah.text);
  }
  expect(surahs[0].ayahs[0].text).toStartWith('اِ۬لْحَمْدُ');
  // «جَآءَنَا» with its alif and maddah apart, as the source now spells it.
  expect(surahs.find((s) => s.number === 67).ayahs.find((a) => a.ayahNumber === 9).text).toContain('\u062C\u064E\u0627\u0653\u0621\u064E\u0646\u064E\u0627');
});

test('Warsh annotations include its own hamza, inclination and lam rules', () => {
  const baqarah = surahs.find((s) => s.number === 2);
  const colors = decodeWarshTajweed(baqarah, data);
  expect(colors[2].some((r) => r.rule === 'warsh_ibdal' && r.text.includes('و'))).toBe(true);
  expect(colors[2].some((r) => r.rule === 'warsh_lam' && r.text.includes('ل'))).toBe(true);
  expect(colors[3].some((r) => r.rule === 'warsh_naql')).toBe(true);
  const taha = decodeWarshTajweed(surahs.find((s) => s.number === 20), data);
  expect(taha[1].some((r) => r.rule === 'warsh_imala')).toBe(true);
  expect(taha[1].some((r) => r.rule === 'warsh_taqlil')).toBe(true);
});

test('a kasra outside the word of a raa does not thin it', () => {
  // النجوم الطوالع 107 and مذكرة في أحكام الترتيل 20: heavy in بربك, لربك, للرحمن and their like.
  const all = decodeQuran(expandBundledMushaf(bundle), 4).surahs;
  const light = (surah, ayah) => decodeWarshTajweed(all[surah - 1], data)[ayah].filter((r) => r.rule === 'warsh_ra').length;
  for (const [surah, ayah] of [[108, 2], [113, 1], [8, 24]]) expect(`${surah}:${ayah} ${light(surah, ayah)}`).toBe(`${surah}:${ayah} 0`);
  // Light: خبير after its yaa, صدور by its own kasra, كراما after a kasra of its own word.
  for (const [surah, ayah] of [[100, 11], [114, 5], [82, 11], [105, 3]]) expect(light(surah, ayah)).toBeGreaterThan(0);
});

test('a merged dal has no qalqala, and the rules the annotator missed are there', () => {
  const all = decodeQuran(expandBundledMushaf(bundle), 4).surahs;
  const has = (surah, ayah, rule, letter) => decodeWarshTajweed(all[surah - 1], data)[ayah].some((r, i, runs) => r.rule === rule && r.text.startsWith(letter) && (runs[i + 1]?.text ?? '').length > 0);
  for (const [surah, ayah] of [[4, 115], [60, 1], [65, 1]]) expect(decodeWarshTajweed(all[surah - 1], data)[ayah].some((r, i, runs) => r.rule === 'qlq' && r.text.startsWith('د') && /^ [ضظ]/.test(runs[i + 1].text))).toBe(false);
  expect(has(98, 6, 'madda_obligatory', 'ي')).toBe(true);
  expect(has(96, 7, 'idgh_w_ghn', 'ن')).toBe(true);
  expect(has(12, 110, 'ikhf', 'ن')).toBe(true);
  expect(has(11, 42, 'qlq', 'ب')).toBe(true);
});

test('annotations reject Hafs references, changed vowels and invalid offsets', () => {
  const original = surahs[0], ayah = original.ayahs[0];
  expect(() => decodeWarshTajweed({ ...original, ayahs: [{ ...ayah, mushafId: 2 }] }, data)).toThrow();
  expect(() => decodeWarshTajweed({ ...original, ayahs: [{ ...ayah, text: ayah.text.replace('حَمْ', 'حِمْ') }] }, data)).toThrow();
  const malformed = { ...data, ayahs: { ...data.ayahs, '1:1': [data.ayahs['1:1'][0], [[0, ayah.text.length + 1, 0]]] } };
  expect(() => decodeWarshTajweed(original, malformed)).toThrow();
});

test('both Warsh text layouts keep markers and practice visibility with colors', () => {
  const surah = surahs[0], runs = decodeWarshTajweed(surah, data);
  const page = { mushafId: 4, number: 1, ayahs: surah.ayahs };
  const practice = createPagePractice(page);
  for (const layout of ['ayah', 'flowing']) {
    const html = tajweedTextDocument(page.ayahs, layout, 'data:font/ttf;base64,AA==', 36, false, readerThemes.lapis);
    for (const ayah of page.ayahs) expect(html.split(ayah.marker).length - 1).toBe(1);
    expect(html).not.toContain('\u200d');
    const hidden = JSON.parse(tajweedTextState(page.ayahs, runs, true, readerThemes.lapis, null, practiceVisibility(practice, 0)));
    for (let i = 0; i < hidden.length; i++) {
      expect(hidden[i].visible).toBe(0);
      expect(hidden[i].words.join('').replace(/<[^>]+>/g, '')).toBe(page.ayahs[i].text);
    }
    const revealed = JSON.parse(tajweedTextState(page.ayahs, runs, false, readerThemes.light, null, practiceVisibility(practice, 1)));
    expect(revealed[0].visible).toBe(1);
    expect(revealed.slice(1).every((a) => a.visible === 0)).toBe(true);
  }
});
