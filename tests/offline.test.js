import { afterAll, beforeEach, expect, mock, test } from 'bun:test';
import { gzipSync, strToU8, zipSync } from 'fflate';
import { MemoryCacheStorage } from '../src/lib/quranpedia/cache';
import { OfflineFirstClient } from '../src/lib/quranpedia/offline-first';
import { decodeCatalog, urlOf } from '../src/features/offline/catalog';
import { DamagedFile, EntrySplitter, PackWriter, readHeader } from '../src/features/offline/pack';
import { fileSystem, serve, server } from './helpers/file-system';
import { reactNative } from './helpers/react-native';

mock.module('react-native', reactNative);
mock.module('expo-file-system', fileSystem);
mock.module('../src/features/quran-reader/storage/content-storage', () => ({ contentStorage: new MemoryCacheStorage() }));
const originalFetch = globalThis.fetch;
globalThis.fetch = serve;
afterAll(() => { globalThis.fetch = originalFetch; });
beforeEach(() => { server.cut = null; server.asked = []; });
const { begun, installItem, OfflineError, removeItem } = await import('../src/features/offline/installer');
const { hasMushaf, savedContent, savedItems, savedPage } = await import('../src/features/offline/library');
const { isRenewed } = await import('../src/features/offline/store');

// Shaped as Quranpedia's files are (quranpedia.net/dumps, December 2026), texts shortened.
const license = { source: 'https://quranpedia.net', en: 'Said {"surah":1,"ayah":1} in a text' };
const book = { id: 2012, name: 'التفسير الميسر', author: { id: 14362, ar_name: 'مجمع الملك فهد' }, language: { id: 1, code: 'ar', direction: 'rtl' } };
const passage = (surah, ayah, text) => ({ surah, ayah, content: [{ text, part: '1', page: ayah, ayahs: '1' }] });
const ayahs = [passage(1, 1, 'أبتدئ {"surah":9,"ayah":9} قراءة'), ...Array.from({ length: 400 }, (_, i) => passage(2, i + 1, i < 5 ? 'مقطع واحد لخمس آيات' : `تفسير ${i} ${'نص '.repeat(200)}`)), passage(114, 6, 'خاتمة')];
const document = JSON.stringify({ license, book, schema: '/v1/ayah/{surah}/{ayah}/book/2012', ayahs });
const tafsir = { id: 'book-2012', kind: 'book', service: 'tafsir', book: 2012, title: 'التفسير الميسر', author: 'مجمع الملك فهد لطباعة المصحف الشريف', year: null, fundamental: true, bytes: 1000 };
const signal = () => new AbortController().signal;
const packed = gzipSync(strToU8(document));

test('a document is cut into its entries wherever its pieces fall', () => {
  for (const step of [1, 7, 64, 5000]) {
    const bytes = strToU8(JSON.stringify({ license, book, ayahs: ayahs.slice(0, step < 8 ? 9 : 402) })), entries = [];
    let header;
    const splitter = new EntrySplitter((text) => { header = readHeader(text); }, (text) => entries.push(JSON.parse(text)));
    for (let at = 0; at < bytes.length; at += step) splitter.push(bytes.subarray(at, at + step));
    splitter.end();
    expect(entries).toEqual(ayahs.slice(0, step < 8 ? 9 : 402));
    expect(header.book).toEqual(book);
  }
});

test('a document cut short, or of another shape, is refused', () => {
  const run = (text) => { const splitter = new EntrySplitter(() => {}, (entry) => JSON.parse(entry)); splitter.push(strToU8(text)); splitter.end(); };
  expect(() => run(document.slice(0, -30))).toThrow();
  expect(() => run('{"error":"not found"}')).toThrow(DamagedFile);
});

test('a passage given again for the next ayahs is written once', () => {
  const written = [], writer = new PackWriter((bytes) => written.push(...bytes));
  writer.add(2, 1, { a: 1 }); writer.add(2, 2, { a: 1 }); writer.add(2, 3, { a: 2 }); writer.flush();
  expect(writer.index['2:1']).toEqual(writer.index['2:2']);
  expect(writer.index['2:3']).toEqual([7, 7]);
  expect(written.length).toBe(14);
});

test('a downloaded tafsir is read without the network, ayah by ayah', async () => {
  server.files[urlOf(tafsir)] = { bytes: packed, etag: '"a"' };
  const steps = [];
  await installItem(tafsir, (share, preparing) => steps.push([share, preparing]), signal());
  expect(steps.at(-1)).toEqual([1, true]);
  expect(savedContent.book(2012, 1, 1)).toEqual({ book: { id: 2012, name: 'التفسير الميسر', author: 'مجمع الملك فهد' }, direction: 'rtl', texts: ['أبتدئ {"surah":9,"ayah":9} قراءة'], citations: [{ part: '1', page: 1 }] });
  expect(savedContent.book(2012, 2, 400).texts[0]).toBe(ayahs[400].content[0].text);
  expect(savedContent.book(2012, 114, 6).texts).toEqual(['خاتمة']);
  // Nothing on this ayah, and a book not on the phone.
  expect(savedContent.book(2012, 3, 1)).toBeNull();
  expect(savedContent.book(136, 1, 1)).toBeUndefined();
  expect(savedContent.books('tafsir', 1, 1)).toEqual([{ id: 2012, name: 'التفسير الميسر', author: 'مجمع الملك فهد لطباعة المصحف الشريف', year: null, fundamental: true }]);

  const offline = new OfflineFirstClient(savedContent, { fetch: async () => { throw new TypeError('offline'); } }, 50);
  expect((await offline.getBookContent(1, 1, 2012)).source).toBe('saved');
  expect((await offline.getAyahBooks(1, 1, 'tafsir')).data.map((entry) => entry.id)).toEqual([2012]);
  await expect(offline.getAyahBooks(3, 1, 'tafsir')).rejects.toThrow();
  // A connection that never answers does not hold what the phone has.
  const slow = new OfflineFirstClient(savedContent, { fetch: () => new Promise(() => {}) }, 20);
  expect((await slow.getAyahBooks(1, 1, 'tafsir')).source).toBe('saved');
  // With one, the source's longer list is shown.
  const online = new OfflineFirstClient(savedContent, { fetch: async () => Response.json([{ id: 136, name: 'ابن كثير' }, { id: 2012, name: 'الميسر' }]) }, 1000);
  expect((await online.getAyahBooks(1, 1, 'tafsir')).data.map((entry) => entry.id)).toEqual([136, 2012]);
});

test('a download cut short goes on from where it stopped, or starts again when the file changed', async () => {
  removeItem(tafsir.id);
  server.files[urlOf(tafsir)] = { bytes: packed, etag: '"a"' };
  server.cut = 500;
  const failed = await installItem(tafsir, () => {}, signal()).catch((error) => error);
  expect(failed).toBeInstanceOf(OfflineError);
  expect(failed.issue).toBe('network');
  expect(savedItems().has(tafsir.id)).toBe(false);
  expect(begun(tafsir)).toBeCloseTo(500 / packed.length, 5);
  server.cut = null;
  await installItem(tafsir, () => {}, signal());
  expect(server.asked).toEqual([[urlOf(tafsir), 0], [urlOf(tafsir), 500]]);
  expect(savedContent.book(2012, 114, 6).texts).toEqual(['خاتمة']);

  removeItem(tafsir.id); server.asked = []; server.cut = 500;
  await installItem(tafsir, () => {}, signal()).catch(() => {});
  server.cut = null; server.files[urlOf(tafsir)].etag = '"b"';
  await installItem(tafsir, () => {}, signal());
  expect(server.asked.map(([, from]) => from)).toEqual([0, 0]);
});

test('a damaged file is refused, and what was there before stays readable', async () => {
  server.files[urlOf(tafsir)] = { bytes: gzipSync(strToU8('<html>')), etag: '"c"' };
  const failed = await installItem(tafsir, () => {}, signal()).catch((error) => error);
  expect(failed.issue).toBe('damaged');
  expect(begun(tafsir)).toBe(0);
  expect(savedContent.book(2012, 114, 6).texts).toEqual(['خاتمة']);
  removeItem(tafsir.id);
  expect(savedContent.book(2012, 114, 6)).toBeUndefined();
  expect(savedItems().size).toBe(0);
});

test('a service and a translation are kept as the ayah sheet shows them', async () => {
  const meanings = { id: 'service-meanings', kind: 'service', service: 'meanings', bytes: 1000 };
  server.files[urlOf(meanings)] = { etag: '"m"', bytes: gzipSync(strToU8(JSON.stringify({ license, schema: 'x', data: [
    { surah: 1, ayah: 1, meanings: [{ book_info: { id: 491, name: 'السراج', author: 'الخضيري' }, words: [{ text: 'بسم', meaning: '<p>أبتدئ</p>' }] }] }, { surah: 1, ayah: 2, meanings: [] }] }))) };
  await installItem(meanings, () => {}, signal());
  expect(savedContent.service('meanings', 1, 1)).toEqual([{ book: { id: 491, name: 'السراج', author: 'الخضيري' }, words: [{ word: 'بسم', meaning: 'أبتدئ' }] }]);
  expect(savedContent.service('meanings', 5, 1)).toEqual([]);
  expect(savedContent.service('topics', 1, 1)).toBeUndefined();

  const french = { id: 'translation-1949', kind: 'translation', book: 1949, title: 'الترجمة الفرنسية', language: 'Français', bytes: 1000 };
  server.files[urlOf(french)] = { bytes: strToU8(JSON.stringify({ id: 1949, name: 'الترجمة الفرنسية - المنتدى الإسلامي', language: 'Français', locale_code: 'fr', direction: 'ltr',
    ayahs: [{ ayah_number: 1, surah_number: 1, page_number: 1, translated_text: '1. Au nom d’Allah' }] }, null, 4)) };
  await installItem(french, () => {}, signal());
  expect(savedContent.languages(1, 1)).toEqual([{ code: 'fr', name: 'Français', localName: 'Français', direction: 'ltr' }]);
  expect(savedContent.translations('fr', 1, 1).map((entry) => [entry.book.id, entry.texts[0]])).toEqual([[1949, '1. Au nom d’Allah']]);
  expect(savedContent.translations('en', 1, 1)).toEqual([]);
  removeItem(meanings.id); removeItem(french.id);
});

test('a page is read out of the mushaf\'s archive, which must hold them all', async () => {
  const warsh = { id: 'mushaf-warsh', kind: 'mushaf', mushaf: 'warsh', bytes: 1000 };
  const pages = Object.fromEntries(Array.from({ length: 604 }, (_, i) => [`${String(i + 1).padStart(3, '0')}.svg`, strToU8(`<svg id="content">الصفحة ${i + 1}</svg>`)]));
  server.files[urlOf(warsh)] = { bytes: zipSync({ ...pages, '003.json': strToU8('{}') }), etag: '"z"' };
  await installItem(warsh, () => {}, signal());
  expect(hasMushaf('warsh')).toBe(true);
  expect(savedPage('warsh', 1)).toContain('الصفحة 1<');
  expect(savedPage('warsh', 604)).toContain('الصفحة 604<');
  expect(savedPage('hafs', 1)).toBeNull();
  removeItem(warsh.id);
  delete pages['300.svg'];
  server.files[urlOf(warsh)] = { bytes: zipSync(pages), etag: '"y"' };
  expect((await installItem(warsh, () => {}, signal()).catch((error) => error)).issue).toBe('damaged');
  expect(hasMushaf('warsh')).toBe(false);
});

test('the source\'s list gives what is offered, without scans of pages or unknown files', () => {
  const items = decodeCatalog({ files: [
    { name: 'tafsir-book-136.json.gz', dataset: 'tafsir-book-136', section: 'tafsir_books', title: 'تفسير القرآن العظيم', bytes: 8000000, built_at: '2026-12-25T16:34:59+00:00' },
    { name: 'tafsir-book-322.json.gz', dataset: 'tafsir-book-322', title: 'البحر المحيط', bytes: 189238854 },
    { name: 'meanings.json.gz', dataset: 'meanings', title: 'معاني', bytes: 748779 }, { name: 'morphology.json.gz', dataset: 'morphology', title: 'x', bytes: 3 },
  ], translation_books: [{ name: '1949.json', title: 'الترجمة الفرنسية', language: 'Kurdî \\/ كوردی', bytes: 2094337, url: 'http://localhost/x' }] });
  expect(items.map((item) => item.id)).toEqual(['book-136', 'service-meanings', 'translation-1949']);
  expect(items[0]).toMatchObject({ author: 'ابن كثير', year: 774, fundamental: true });
  expect(items[2].language).toBe('Kurdî / كوردی');
  expect(urlOf(items[0])).toBe('https://quranpedia.net/dumps/tafsir-book-136.json.gz');
  expect(urlOf(items[2])).toBe('https://quranpedia.net/translation-books/1949.json');
  expect(() => decodeCatalog({ message: 'x' })).toThrow();
});

test('a corrected copy is offered once the one on the phone is a month old', () => {
  const day = 86400_000, saved = { savedAt: 0, item: { ...tafsir, builtAt: '2026-10-01' } }, item = { ...tafsir, builtAt: '2026-12-01', bytes: 1001 };
  expect(isRenewed(item, saved, new Set(), 10 * day)).toBe(false);
  expect(isRenewed(item, saved, new Set(), 40 * day)).toBe(true);
  expect(isRenewed({ ...item, bytes: 1000 }, saved, new Set(), 40 * day)).toBe(false);
});
