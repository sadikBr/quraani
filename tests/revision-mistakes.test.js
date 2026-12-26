import { expect, test } from 'bun:test';
import { mistakesFor, MISTAKES_A_DAY, returnDay, reviewMistake, standingMistakes } from '../src/features/plans/mistakes';
import { validateRevisionPlan } from '../src/features/plans/revision';
import { addDays } from '../src/features/plans/dates';

// Three surahs of ten ayahs.
const index = { ayahs: Array.from({ length: 30 }, (_, i) => ({ surahNumber: Math.floor(i / 10) + 1, ayahNumber: i % 10 + 1 })) };
const day = '2026-12-01';
const stat = (last, date = day) => ({ seen: 1, wrong: 0, hesitant: 0, last, session: 1, date });
const plan = { id: 'plan-r', name: 'مراجعة', riwayah: 'warsh', goal: { type: 'revision', dailyQuarters: 1 }, weekdays: [0, 1, 2, 3, 4, 5, 6], startDate: day, status: 'active', reminder: { enabled: false, hour: 6, minute: 0 },
  corpus: 'x', totalAyahs: 30, memorized: [{ start: 0, end: 20 }], quarters: [0, 30], pass: 1, portionStart: 0, cursor: 0, availableDate: day, revision: 1, log: [] };
const portion = (from, to) => ({ from: { surah: from[0], ayah: from[1] }, to: { surah: to[0], ayah: to[1] } });
const heard = (date, marks, span = portion([1, 1], [1, 10])) => ({ date, recitations: [{ kind: 'revision', portion: span, grade: 'good', marks }] });

test('mistakes come from the tasmee\' and the halaqa, one per ayah, the latest', () => {
  const list = standingMistakes({ '1:2': stat('wrong'), '1:3': stat('good'), '2:1': stat('hesitant', '2026-12-03'), '9:9': stat('wrong') },
    [heard('2026-12-02', [{ kind: 'mistake', at: { surah: 1, ayah: 5 } }, { kind: 'hesitation', at: { surah: 1, ayah: 5 } }, { kind: 'hesitation', at: { surah: 1, ayah: 2 } }, { kind: 'mistake' }])], index);
  expect(list.map((m) => [m.key, m.kind, m.date, m.source])).toEqual([['1:2', 'hesitant', '2026-12-02', 'halaqa'], ['1:5', 'wrong', '2026-12-02', 'halaqa'], ['2:1', 'hesitant', '2026-12-03', 'practice']]);
});
test('reciting a place well later clears it', () => {
  const missed = heard('2026-12-02', [{ kind: 'mistake', at: { surah: 1, ayah: 5 } }]);
  expect(standingMistakes({ '1:5': stat('good', '2026-12-03') }, [missed], index)).toEqual([]);
  expect(standingMistakes({ '1:5': stat('good', '2026-12-01') }, [missed], index)).toHaveLength(1);
  expect(standingMistakes({}, [missed, heard('2026-12-09', [])], index)).toEqual([]);
  // A later session of another portion, or with a mark whose ayah isn't known, says nothing of it.
  expect(standingMistakes({}, [missed, heard('2026-12-09', [], portion([2, 1], [2, 5]))], index)).toHaveLength(1);
  expect(standingMistakes({}, [missed, heard('2026-12-09', [{ kind: 'mistake' }])], index)).toHaveLength(1);
});
test('a place returns further and further apart, until it holds', () => {
  const standing = standingMistakes({ '1:2': stat('wrong') }, [], index);
  let current = plan, date = day;
  expect(mistakesFor(current, standing, date)).toEqual([]);
  const seen = [];
  for (let i = 0; i < 60; i++) {
    date = addDays(date, 1);
    const [due] = mistakesFor(current, standing, date);
    if (!due) continue;
    seen.push(date);
    current = reviewMistake(current, due, true, date, standing);
    expect(mistakesFor(current, standing, date).map((m) => m.revised)).toEqual([true]);
  }
  expect(seen).toEqual(['2026-12-02', '2026-12-05', '2026-12-12', '2026-12-28']);
  expect(() => validateRevisionPlan(current)).not.toThrow();
  // Missed again: it starts over.
  const again = standingMistakes({ '1:2': stat('wrong', '2027-01-10') }, [], index);
  expect(returnDay(again[0], current.reviews['1:2'])).toBe('2027-01-11');
});
test('marking a place can be taken back, as it was', () => {
  const standing = standingMistakes({ '1:2': stat('wrong') }, [], index);
  const first = reviewMistake(plan, standing[0], true, '2026-12-02', standing);
  expect(reviewMistake(first, standing[0], true, '2026-12-02', standing)).toBe(first);
  expect(reviewMistake(first, standing[0], false, '2026-12-02', standing).reviews).toEqual({});
  const second = reviewMistake(first, standing[0], true, '2026-12-05', standing);
  const back = reviewMistake(second, standing[0], false, '2026-12-05', standing);
  expect(back.reviews).toEqual(first.reviews);
  expect(mistakesFor(back, standing, '2026-12-05')).toHaveLength(1);
  // The review of a mistake that no longer stands goes.
  expect(reviewMistake(second, { ...standing[0], key: '1:4', ordinal: 3 }, true, '2026-12-05', [{ ...standing[0], key: '1:4' }]).reviews['1:2']).toBeUndefined();
});
test('a few a day, mistakes first, only of what is memorized, and only when wanted', () => {
  const places = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`1:${i + 1}`, stat(i < 4 ? 'hesitant' : 'wrong')]));
  const standing = standingMistakes({ ...places, '3:1': stat('wrong') }, [], index);
  const due = mistakesFor(plan, standing, '2026-12-05');
  expect(due).toHaveLength(MISTAKES_A_DAY);
  expect(due.every((m) => m.kind === 'wrong' && m.key !== '3:1')).toBe(true);
  const after = due.reduce((p, m) => reviewMistake(p, m, true, '2026-12-05', standing), plan);
  expect(mistakesFor(after, standing, '2026-12-05').every((m) => m.revised)).toBe(true);
  expect(mistakesFor({ ...plan, followMistakes: false }, standing, '2026-12-05')).toEqual([]);
  expect(mistakesFor({ ...plan, status: 'paused' }, standing, '2026-12-05')).toEqual([]);
});
test('saved reviews are checked', () => {
  for (const reviews of [[], { x: { of: day, on: day, times: 1 } }, { '1:1': { of: day, on: 'x', times: 1 } }, { '1:1': null }, { '1:1': { of: day, on: day, times: 0 } }].slice(1)) expect(() => validateRevisionPlan({ ...plan, reviews })).toThrow();
});
