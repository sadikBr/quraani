import { expect, test } from 'bun:test';
import { applyNotes, decodeNotes, defaultNotesState, groupsAt, groupsOf, mergeNotes, noteAt, notedAyahs, notesOf } from '../src/features/notes/model';

const change = (state, at, value) => applyNotes(state, { riwayah: 'warsh', at, ...value });
const run = (state, ...changes) => changes.reduce((s, [at, value]) => change(s, at, value), state);
const w = (state) => notesOf(state, 'warsh');

test('a note is written, changed and taken away; groups hold ayahs until deleted', () => {
  let s = run(defaultNotesState, [1, { type: 'note', key: '2:255', text: 'أعظم آية' }], [2, { type: 'group', id: 'group-a', name: ' للحفظ ' }], [3, { type: 'member', key: '2:255', group: 'group-a', on: true }]);
  expect(noteAt(w(s), '2:255')).toBe('أعظم آية');
  expect(groupsAt(w(s), '2:255').map((g) => g.name)).toEqual(['للحفظ']);
  s = run(s, [4, { type: 'note', key: '2:255', text: '  ' }], [5, { type: 'ungroup', id: 'group-a' }]);
  expect(notedAyahs(w(s))).toEqual([]);
  expect(groupsOf(w(s))).toEqual([]);
  expect(groupsAt(w(s), '2:255')).toEqual([]);
  // Nothing changes: the same state (nothing to save or sync).
  expect(change(s, 6, { type: 'note', key: '2:255', text: '' })).toBe(s);
  // The other riwayah has its own.
  expect(notesOf(s, 'hafs').groups).toEqual([]);
});

test('two phones: the latest of each note stands, and what was deleted stays deleted', () => {
  const start = run(defaultNotesState, [1, { type: 'note', key: '1:1', text: 'أ' }], [1, { type: 'note', key: '1:2', text: 'ب' }], [1, { type: 'group', id: 'group-a', name: 'للحفظ' }]);
  const phone = run(start, [5, { type: 'note', key: '1:1', text: '' }], [6, { type: 'note', key: '3:1', text: 'ج' }]);
  const account = run(start, [4, { type: 'note', key: '1:1', text: 'قديم' }], [7, { type: 'ungroup', id: 'group-a' }], [8, { type: 'note', key: '1:2', text: 'د' }]);
  for (const merged of [mergeNotes(phone, account), mergeNotes(account, phone)]) {
    expect(notedAyahs(w(merged)).sort()).toEqual(['1:2', '3:1']);
    expect(noteAt(w(merged), '1:2')).toBe('د');
    expect(groupsOf(w(merged))).toEqual([]);
  }
});

test('saved data reads back whole, and unreadable parts are left out', () => {
  const s = run(defaultNotesState, [1, { type: 'note', key: '2:255', text: 'x' }], [2, { type: 'group', id: 'group-a', name: 'g' }], [3, { type: 'ungroup', id: 'group-a' }]);
  expect(decodeNotes(JSON.stringify(s))).toEqual(s);
  expect(decodeNotes('nope')).toEqual(defaultNotesState);
  expect(decodeNotes(JSON.stringify({ version: 1, riwayat: { warsh: { notes: { bad: { text: 'x', at: 1 }, '1:1': { text: 5, at: 1 } }, groups: 3 }, other: {} } }))).toEqual({ version: 1, riwayat: { warsh: { notes: {}, groups: [], members: {} } } });
});
