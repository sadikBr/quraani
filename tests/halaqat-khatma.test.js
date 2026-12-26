import { expect, test } from 'bun:test';
import { MemoryCacheStorage } from '../src/lib/quranpedia/cache';
import { createKhatmaStore, freeCount, khatmaFrom, khatmaProblem, readCount } from '../src/features/halaqat/khatma';

const answer = (parts = [], extra = {}) => ({ role: 'member', finished: 0, khatma: { id: 'k1', number: 1, started_at: '2026-12-26', completed_at: null, parts, ...extra } });
const part = (juz, extra = {}) => ({ juz, student: 'student-a', name: 'أحمد', avatar: null, mine: false, done: false, ...extra });

test('what the account sends is read, odd rows left out', () => {
  const { khatma, supervisor } = khatmaFrom(answer([part(5, { done: true }), part(2, { mine: true }), part(31), part(5)]));
  expect(khatma.parts.map((p) => p.juz)).toEqual([2, 5]);
  expect([supervisor, readCount(khatma), freeCount(khatma)]).toEqual([false, 1, 28]);
  expect(khatmaFrom({ role: 'teacher', finished: 2, khatma: null })).toEqual({ supervisor: true, finished: 2 });
  expect(() => khatmaFrom(null)).toThrow();
});
test('problems are told apart', () => {
  expect(khatmaProblem({ kind: 'network' })).toBe('network');
  expect(khatmaProblem(new Error('juz_taken'))).toBe('taken');
  expect(khatmaProblem(new Error('khatma_closed'))).toBe('closed');
  expect(khatmaProblem(new Error('not_in_halaqa'))).toBe('unsynced');
  expect(khatmaProblem(new Error('Could not find the function'))).toBe('failed');
});
test('it shows offline as it last stood; a juz\' someone else took first is read again', async () => {
  const storage = new MemoryCacheStorage();
  let taken = [];
  const api = {
    halaqaKhatma: async () => answer(taken),
    takeJuz: async (_h, _k, juz) => { if (taken.some((p) => p.juz === juz)) throw new Error('juz_taken'); taken = [...taken, part(juz, { mine: true })]; return answer(taken); },
  };
  const make = (over = {}) => createKhatmaStore({ user: 'u', halaqa: 'halaqa-1', api: { ...api, ...over }, storage });
  const store = make();
  await store.refresh();
  expect(await store.take(3)).toBe(true);
  taken = [...taken, part(4)];
  expect(await store.take(4)).toBe(false);
  expect(store.getState().problem).toBe('taken');
  expect(store.getState().view.khatma.parts.map((p) => p.juz)).toEqual([3, 4]);
  const offline = make({ halaqaKhatma: async () => { throw Object.assign(new Error('offline'), { kind: 'network' }); } });
  await offline.refresh();
  expect(offline.getState()).toMatchObject({ loading: false, problem: 'network' });
  expect(offline.getState().view.khatma.parts).toHaveLength(2);
});
