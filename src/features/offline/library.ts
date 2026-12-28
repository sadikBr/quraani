import { Platform } from 'react-native';
import { Directory, File, FileMode, Paths } from 'expo-file-system';
import { gunzipSync, strFromU8 } from 'fflate';
import type { SavedContent, SavedServices } from '@/lib/quranpedia/offline-first';
import type { RelatedText } from '@/lib/quranpedia/related-content';
import type { OfflineItem } from './catalog';
import { ayahPlace, type PackIndex } from './pack';
import { pageFile, readZipEntry, readZipList, type Bytes, type ZipEntry } from './zip';

/** Content is kept on phones only; the web app always asks for it. */
export const offlineSupported = Platform.OS !== 'web';

/** What was downloaded: written last, so a download cut short leaves nothing that looks whole. */
export interface Saved {
  version: 1;
  item: OfflineItem;
  /** Bytes on the phone. */
  bytes: number;
  savedAt: number;
  /** The book, as the source names it, for a book or a translation. */
  book?: RelatedText['book'];
  direction?: 'rtl' | 'ltr';
  language?: { code: string; localName: string };
  /** The file's mark at the source, to know when it changes. */
  mark?: string;
}

export const folder = () => new Directory(Paths.document, 'offline');
export const fileIn = (name: string) => new File(folder(), name);
export const TAJWEED = 'tajweed';
export const inTajweed = (name: string) => new File(new Directory(folder(), TAJWEED), name);

export function readJson<T>(file: File): T | null {
  try { return file.exists ? JSON.parse(file.textSync()) as T : null; } catch { return null; }
}

let saved: Map<string, Saved> | undefined;
const indexes = new Map<string, PackIndex | null>();
const lists = new Map<string, Map<string, ZipEntry> | null>();

export function savedItems(): Map<string, Saved> {
  if (saved) return saved;
  saved = new Map();
  if (!offlineSupported) return saved;
  try {
    const dir = folder();
    if (dir.exists) for (const entry of dir.list()) {
      if (!(entry instanceof File) || !entry.name.endsWith('.meta.json')) continue;
      const value = readJson<Saved>(entry);
      if (value?.version === 1 && entry.name === `${value.item?.id}.meta.json`) saved.set(value.item.id, value);
    }
  } catch { /* Read online, as if nothing was downloaded. */ }
  return saved;
}

/** Forgets what is remembered of an item's files, after they were written or removed. */
export function changed(id: string, value: Saved | null) {
  const next = new Map(savedItems());
  if (value) next.set(id, value); else next.delete(id);
  saved = next;
  indexes.delete(id); lists.delete(id);
}

/** Reads part of a file. */
export function bytesOf(file: File): Bytes {
  return { size: file.size ?? 0, read(offset, length) {
    const handle = file.open(FileMode.ReadOnly);
    try { handle.offset = offset; return handle.readBytes(length); } finally { handle.close(); }
  } };
}

/** An ayah's entry in a downloaded file: null when it has none, undefined when the file is not on the phone. */
function entry<T>(id: string, surah: number, ayah: number): T | null | undefined {
  if (!savedItems().has(id)) return undefined;
  try {
    let index = indexes.get(id);
    if (index === undefined) { index = readJson<PackIndex>(fileIn(`${id}.index.json`)); indexes.set(id, index); }
    if (!index) return undefined;
    const place = index[ayahPlace(surah, ayah)];
    if (!place) return null;
    return JSON.parse(strFromU8(bytesOf(fileIn(`${id}.data`)).read(place[0], place[1]))) as T;
  } catch { return undefined; }
}
const has = (id: string, surah: number, ayah: number) => {
  // Reads the index at most once, never the entry.
  if (indexes.get(id) === undefined) { try { indexes.set(id, readJson<PackIndex>(fileIn(`${id}.index.json`))); } catch { return false; } }
  return !!indexes.get(id)?.[ayahPlace(surah, ayah)];
};

type Texts = Pick<RelatedText, 'texts' | 'citations'>;
const asText = (value: Saved, texts: Texts): RelatedText => ({ book: value.book!, direction: value.direction ?? 'rtl', ...texts });
const all = () => [...savedItems().values()];

export const savedContent: SavedContent = {
  book(id, surah, ayah) {
    const value = savedItems().get(`book-${id}`), texts = value?.book && entry<Texts>(`book-${id}`, surah, ayah);
    return texts ? asText(value!, texts) : texts === null ? null : undefined;
  },
  books: (service, surah, ayah) => all().flatMap(({ item, book }) => item.kind === 'book' && item.service === service && book && has(item.id, surah, ayah)
    ? [{ id: item.book, name: book.name, author: item.author || book.author, year: item.year, fundamental: item.fundamental }] : []),
  service(name, surah, ayah) {
    const value = entry<SavedServices[typeof name]>(`service-${name}`, surah, ayah);
    return value === undefined ? undefined : value ?? ([] as unknown as SavedServices[typeof name]);
  },
  languages(surah, ayah) {
    const found = new Map(all().flatMap((value) => value.item.kind === 'translation' && value.language && has(value.item.id, surah, ayah)
      ? [[value.language.code, { code: value.language.code, name: value.language.localName, localName: value.language.localName, direction: value.direction ?? 'ltr' as const }] as const] : []));
    return [...found.values()];
  },
  translations: (language, surah, ayah) => all().flatMap((value) => {
    if (value.item.kind !== 'translation' || value.language?.code !== language || !value.book) return [];
    const texts = entry<Texts>(value.item.id, surah, ayah);
    return texts ? [asText(value, texts)] : [];
  }),
};

export const hasMushaf = (riwayah: 'warsh' | 'hafs') => savedItems().has(`mushaf-${riwayah}`);
/** A printed page's artwork, from the downloaded mushaf. */
export function savedPage(riwayah: 'warsh' | 'hafs', page: number): string | null {
  const id = `mushaf-${riwayah}`;
  if (!hasMushaf(riwayah)) return null;
  try {
    const source = bytesOf(fileIn(`${id}.zip`));
    let list = lists.get(id);
    if (!list) { list = readZipList(source); lists.set(id, list); }
    const found = list.get(pageFile(page));
    return found ? strFromU8(readZipEntry(source, found)) : null;
  } catch { return null; }
}

/** The coloured mushaf: a surah's text with its rules, and a page's font. */
export function savedTajweed(format: string, surah: number): string | null {
  if (!savedItems().has('mushaf-tajweed')) return null;
  try { return strFromU8(gunzipSync(inTajweed(`${format}-${surah}.gz`).bytesSync())); } catch { return null; }
}
export function savedTajweedFont(page: number): Uint8Array | null {
  if (!savedItems().has('mushaf-tajweed')) return null;
  try { return inTajweed(`p${page}.woff2`).bytesSync(); } catch { return null; }
}
