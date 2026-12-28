import { expect, mock, test } from 'bun:test';
import fs from 'node:fs';
import { MemoryCacheStorage } from '../src/lib/quranpedia/cache';
import { copyName, decodeBackup, encodeBackup, outdated, readable, readName, restoredHalaqat, snapshot } from '../src/features/backup/format';
import { fileSystem, server, temporary } from './helpers/file-system';
import { reactNative } from './helpers/react-native';

mock.module('react-native', reactNative);
mock.module('expo-file-system', fileSystem);
mock.module('../src/features/crash/device', () => ({ appVersion: () => '1.11.0', appBuild: () => '1' }));
mock.module('../src/features/quran-reader/storage/content-storage', () => ({ contentStorage: new MemoryCacheStorage() }));
const { lastName } = await import('../src/features/backup/folder');
const { registerDocument, registerHalaqat } = await import('../src/features/account/registry');
const { copies, restore, saveCopy, turnOff, turnOn, undoRestore, loadBackup } = await import('../src/features/backup/store');

const halaqa = (id, name = 'حلقة') => ({ id, name, riwayah: 'warsh', weekdays: [5], createdOn: '2026-11-01', students: [], sessions: [] });
/** A dataset kept whole: `{ v: 1, items: [] }`; an unknown version can't be read. */
function dataset(key, value, policy = 'ask') {
  let raw = JSON.stringify(value);
  const listeners = new Set();
  return { key, policy, read: () => raw, check(text) { if (JSON.parse(text).v !== 1) throw new Error('newer'); }, empty: (text) => !JSON.parse(text).items.length,
    async replace(next, expected) { if (raw !== expected) return false; raw = next; listeners.forEach((l) => l()); return true; },
    subscribe(l) { listeners.add(l); return () => listeners.delete(l); }, set(next) { raw = JSON.stringify(next); }, get: () => JSON.parse(raw) };
}
const goals = dataset('plans:v1', { v: 1, items: ['ختمة'] }), preferences = dataset('reader:preferences:v1', { v: 1, items: ['ورش'] }, 'restore');
let list = { version: 1, halaqat: [halaqa('halaqa-aa')] };
registerDocument(goals); registerDocument(preferences);
registerHalaqat({ read: () => list, transform(change) { list = change(list); return true; }, subscribe: () => () => {} });

test('a copy holds everything, and says when there is nothing of the user\'s yet', () => {
  const data = snapshot([goals, preferences], list);
  expect(data.empty).toBe(false);
  expect(decodeBackup(encodeBackup(data, 5, '1.11.0'))).toEqual({ format: 'quraani-backup', version: 1, at: 5, app: '1.11.0', documents: { 'plans:v1': { v: 1, items: ['ختمة'] }, 'reader:preferences:v1': { v: 1, items: ['ورش'] } }, halaqat: list });
  // Settings alone are not progress; data still being read makes no copy.
  expect(snapshot([dataset('plans:v1', { v: 1, items: [] }), preferences], { version: 1, halaqat: [] }).empty).toBe(true);
  expect(snapshot([{ ...goals, read: () => undefined }], list)).toBeUndefined();
  expect(snapshot([goals], undefined)).toBeUndefined();
});

test('a file that is not a copy, or is from a newer version, is told apart', () => {
  const issue = (work) => { try { work(); } catch (error) { return error.issue; } };
  expect(issue(() => decodeBackup('صورة'))).toBe('notBackup');
  expect(issue(() => decodeBackup('{"version":1}'))).toBe('notBackup');
  expect(issue(() => decodeBackup('{"format":"quraani-backup","version":2}'))).toBe('newer');
  expect(issue(() => readable({ documents: { 'plans:v1': { v: 9, items: ['x'] } } }, [goals]))).toBe('newer');
});

test('names are read back, and only those are the app\'s', () => {
  expect(copyName(new Date(2026, 11, 8, 9, 7, 5))).toBe('quraani-2026-12-08-090705.json');
  expect(readName('quraani-2026-12-08-090705 (1).json')).toMatchObject({ day: '2026-12-08', time: '09:07' });
  expect(readName('photo.jpg')).toBeNull();
  expect(lastName('content://com.android.externalstorage.documents/tree/primary%3ADocuments%2F%D9%82%D8%B1%D8%A2%D9%86%D9%8A')).toBe('قرآني');
  expect(lastName('content://x/tree/primary%3ADocuments/document/primary%3ADocuments%2Fquraani-2026-12-08-090705.json')).toBe('quraani-2026-12-08-090705.json');
});

test('the last copy of each of seven days is kept, and of each of three months', () => {
  const copy = (day, time = '090000') => readName(`quraani-${day}-${time}.json`);
  const days = ['01', '02', '03', '04', '05', '06', '07', '08', '09'].map((d) => copy(`2026-12-${d}`));
  const early = copy('2026-12-09', '080000'), november = copy('2026-11-30'), october = copy('2026-10-31'), september = copy('2026-09-30');
  expect(outdated([...days, early, copy('2026-11-10'), november, october, september]).map((c) => c.name).sort())
    .toEqual(['quraani-2026-09-30-090000.json', 'quraani-2026-11-10-090000.json', 'quraani-2026-12-01-090000.json', 'quraani-2026-12-02-090000.json', 'quraani-2026-12-09-080000.json']);
});

test('halaqat begun since stay; signed in, those on the phone stay as the account knows them', () => {
  const phone = { version: 1, halaqat: [halaqa('halaqa-aa', 'الآن'), halaqa('halaqa-new')] }, copy = { version: 1, halaqat: [halaqa('halaqa-aa', 'قبل'), halaqa('halaqa-bb')] };
  expect(restoredHalaqat(phone, copy, false).halaqat.map((h) => [h.id, h.name])).toEqual([['halaqa-aa', 'قبل'], ['halaqa-bb', 'حلقة'], ['halaqa-new', 'حلقة']]);
  expect(restoredHalaqat(phone, copy, true).halaqat.map((h) => [h.id, h.name])).toEqual([['halaqa-aa', 'الآن'], ['halaqa-new', 'حلقة'], ['halaqa-bb', 'حلقة']]);
});

test('chosen once, the folder gets a copy whenever something changed, and one can be put back and undone', async () => {
  await loadBackup();
  server.picked = null;
  expect(await turnOn()).toBe(false);
  const folder = server.picked = temporary();
  fs.writeFileSync(`${folder}/photo.jpg`, 'x');
  expect(saveCopy()).toBe(false);
  expect(await turnOn()).toBe(true);
  expect(copies(folder)).toHaveLength(1);
  // Nothing changed: nothing written.
  expect(saveCopy()).toBe(false);
  // Changed at once: the later copy is the one kept.
  goals.set({ v: 1, items: ['ختمة', 'ورد'] });
  expect(saveCopy()).toBe(true);
  expect(copies(folder)).toHaveLength(1);
  expect(fs.readFileSync(`${folder}/${copies(folder)[0].name}`, 'utf8')).toContain('ورد');
  goals.set({ v: 1, items: ['ختمة'] });
  expect(saveCopy()).toBe(true);
  const text = fs.readFileSync(`${folder}/${copies(folder)[0].name}`, 'utf8');

  goals.set({ v: 1, items: [] }); list = { version: 1, halaqat: [halaqa('halaqa-later')] };
  await restore(text, false);
  expect(goals.get().items).toEqual(['ختمة']);
  expect(list.halaqat.map((h) => h.id)).toEqual(['halaqa-aa', 'halaqa-later']);
  await undoRestore(false);
  expect(goals.get().items).toEqual([]);
  expect(list.halaqat.map((h) => h.id)).toEqual(['halaqa-later']);

  // A copy that can't be used whole changes nothing.
  const newer = JSON.parse(text); newer.documents['reader:preferences:v1'].v = 9;
  await expect(restore(JSON.stringify(newer), false)).rejects.toMatchObject({ issue: 'newer' });
  expect(goals.get().items).toEqual([]);
});

test('a phone emptied of its data leaves the copies alone; a lost folder is noticed', () => {
  const folder = server.picked, had = copies(folder).map((c) => c.name);
  goals.set({ v: 1, items: [] }); list = { version: 1, halaqat: [] };
  expect(saveCopy(true)).toBe(false);
  expect(copies(folder).map((c) => c.name)).toEqual(had);
  goals.set({ v: 1, items: ['ورد'] });
  fs.rmSync(folder, { recursive: true });
  expect(saveCopy()).toBe(false);
  fs.mkdirSync(folder);
  // Back in place, the next one is made even if nothing else changed.
  expect(saveCopy()).toBe(true);
  turnOff();
  expect(saveCopy(true)).toBe(false);
  expect(copies(folder)).toHaveLength(1);
});
