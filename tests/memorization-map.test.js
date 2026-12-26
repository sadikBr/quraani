import { expect, test } from 'bun:test';
import { FRESH_DAYS, pagesOf, pageStrengths } from '../src/features/memorization-map/strength';
import { bloomed, flowersOf, neediest, snapshot, stageOf } from '../src/features/memorization-map/garden';
import { standingMistakes } from '../src/features/plans/mistakes';

// Five pages of four ayahs, one surah; juz' 2 begins on page 4.
const ayahs = Array.from({ length: 20 }, (_, i) => ({ surahNumber: 1, ayahNumber: i + 1, pageNumber: Math.floor(i / 4) + 1, text: '' }));
const index = { ayahs, juzs: [0, 12, ...Array(28).fill(20), 20] };
const stat = (last, date) => ({ seen: 1, wrong: last === 'wrong' ? 1 : 0, hesitant: last === 'hesitant' ? 1 : 0, last, session: 1, date });
const heard = (date, from, to, marks = []) => ({ date, recitations: [{ kind: 'new', grade: 'good', portion: { from: { surah: 1, ayah: from }, to: { surah: 1, ayah: to } }, marks }] });
const look = ({ places = {}, halaqa = [], memorized = [] }) => pageStrengths(index, { memorized, places, heard: halaqa, standing: standingMistakes(places, halaqa, index), today: '2026-12-26' });

test('pages, their ayahs and juz\'', () => {
  expect(pagesOf(index)).toEqual([0, 4, 8, 12, 16].map((start, i) => ({ page: i + 1, juz: i < 3 ? 1 : 2, start, end: start + 4 })));
});

test('each page takes the worst that stands, else how lately it was recited', () => {
  const pages = look({
    memorized: [{ start: 0, end: 14 }],
    places: { '1:2': stat('wrong', '2026-12-01'), '1:3': stat('good', '2026-12-20'), '1:9': stat('good', '2026-12-20') },
    halaqa: [heard('2026-10-01', 13, 14), heard('2026-12-10', 5, 8, [{ kind: 'hesitation', at: { surah: 1, ayah: 6 } }])],
  });
  expect(pages.map((x) => x.strength)).toEqual(['weak', 'shaky', 'strong', 'due', 'none']);
  expect(pages[3]).toMatchObject({ memorized: 2, last: '2026-10-01' });
  expect(pages[0].mistakes.map((m) => m.key)).toEqual(['1:2']);
});

test('recited well, a page is strong for a month, then due', () => {
  const on = (date) => look({ memorized: [{ start: 0, end: 4 }], halaqa: [heard(date, 1, 4)] })[0].strength;
  expect(FRESH_DAYS).toBe(30);
  expect([on('2026-11-26'), on('2026-11-25')]).toEqual(['strong', 'due']);
});

// Thirty juz' of two pages of two ayahs.
const garden = (known, strengths = {}) => Array.from({ length: 60 }, (_, i) => ({ page: i + 1, juz: Math.floor(i / 2) + 1, start: i * 2, end: i * 2 + 2, memorized: known.includes(i + 1) ? 2 : 0,
  strength: strengths[i + 1] ?? (known.includes(i + 1) ? 'due' : 'none'), mistakes: [] }));
test('the garden starts where the user began, and grows by whole juz\'', () => {
  expect(flowersOf(garden([1, 2, 3]))[0]).toMatchObject({ juz: 1, complete: true, known: 2 });
  const end = flowersOf(garden([60, 59, 58]));
  expect(end[0]).toMatchObject({ juz: 30, complete: true });
  expect(stageOf(end)).toEqual({ stage: 'sprout', juzs: 1, next: 'shrub', left: 2, progress: 0.25 });
  expect(stageOf(flowersOf(garden([])))).toMatchObject({ stage: 'seed', next: 'sprout', left: 1, progress: 0 });
  expect(stageOf(flowersOf(garden(Array.from({ length: 60 }, (_, i) => i + 1))))).toMatchObject({ stage: 'garden', next: null, progress: 1 });
});
test('the page to look after: a mistake first, then the one left the longest; none when all is well', () => {
  const pages = garden([1, 2, 3], { 3: 'shaky' });
  expect(neediest(pages).page).toBe(3);
  pages[2].strength = 'due'; pages[0].last = '2026-10-01'; pages[1].last = '2026-09-01'; pages[2].last = '2026-11-01';
  expect(neediest(pages).page).toBe(2);
  expect(neediest(garden([1], { 1: 'strong' }))).toBeNull();
});
test('pages mastered since the last visit are told once', () => {
  const before = garden([1, 2]), now = garden([1, 2], { 2: 'strong' });
  expect(bloomed(now, undefined)).toEqual([]);
  expect(bloomed(now, snapshot(before)).map((x) => x.page)).toEqual([2]);
  expect(bloomed(now, snapshot(now))).toEqual([]);
});
