import type { BookService } from '@/lib/quranpedia/ayah-services';
import type { SavedService } from '@/lib/quranpedia/offline-first';
import { authors } from './authors';

/**
 * What can be kept on the phone to read without a connection, from Quranpedia's own files made for
 * that (quranpedia.net/dumps, its archives of the printed pages, its translations). The list of
 * files is read from the source, so that a book added or corrected there is offered here.
 */
export const SOURCE = 'https://quranpedia.net';
export const LIST_URL = `${SOURCE}/dumps/manifest.json`;

export type MushafPack = 'warsh' | 'hafs' | 'tajweed';
export type BooksKind = Exclude<BookService, 'mutshabeh'>;
interface Base { /** Names it everywhere, and its files on the phone. */ id: string; bytes: number; /** When the source last made its file. */ builtAt?: string }
export type OfflineItem =
  | Base & { kind: 'mushaf'; mushaf: MushafPack }
  | Base & { kind: 'book'; service: BooksKind; book: number; title: string; author: string; year: number | null; fundamental: boolean }
  | Base & { kind: 'service'; service: SavedService }
  | Base & { kind: 'translation'; book: number; title: string; language: string };

/** The archives are the same files the pages come from one by one. The coloured mushaf is made of its pages' fonts and texts. */
export const MUSHAFS: readonly (OfflineItem & { kind: 'mushaf' })[] = [
  { id: 'mushaf-warsh', kind: 'mushaf', mushaf: 'warsh', bytes: 107_500_000 },
  { id: 'mushaf-hafs', kind: 'mushaf', mushaf: 'hafs', bytes: 95_900_000 },
  { id: 'mushaf-tajweed', kind: 'mushaf', mushaf: 'tajweed', bytes: 60_000_000 },
];
export const SERVICES: readonly SavedService[] = ['meanings', 'qiraat', 'similar', 'topics', 'sayings', 'notes', 'fatwa'];
/** Three books are scans of pages, hundreds of megabytes; they are read online. */
const MAX_BYTES = 40_000_000;

const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const records = (value: unknown) => Array.isArray(value) ? value.filter(isRecord) : [];

/** The items of the source's list of files; anything it adds that is not known here is left out. */
export function decodeCatalog(value: unknown): OfflineItem[] {
  if (!isRecord(value) || !Array.isArray(value.files)) throw new Error('Unexpected list of files');
  const items = records(value.files).flatMap((file): OfflineItem[] => {
    const { dataset, title } = file, bytes = Number(file.bytes);
    if (typeof dataset !== 'string' || !(bytes > 0) || bytes > MAX_BYTES) return [];
    const base = { bytes, ...(typeof file.built_at === 'string' ? { builtAt: file.built_at } : {}) };
    const found = /^(tafsir|e3rab|asbab|nasekh)-book-(\d{1,7})$/.exec(dataset);
    if (found && typeof title === 'string' && title.trim()) {
      const book = Number(found[2]), [author = '', year, fundamental] = authors[book] ?? [];
      return [{ id: `book-${book}`, kind: 'book', service: found[1] as BooksKind, book, title: title.trim(), author, year: year ?? null, fundamental: !!fundamental, ...base }];
    }
    const service = SERVICES.find((name) => name === dataset);
    return service ? [{ id: `service-${service}`, kind: 'service', service, ...base }] : [];
  });
  const translations = records(value.translation_books).flatMap((file): OfflineItem[] => {
    const book = Number(/^(\d{1,7})\.json$/.exec(String(file.name))?.[1]), bytes = Number(file.bytes);
    if (!(book > 0) || !(bytes > 0) || bytes > MAX_BYTES || typeof file.title !== 'string' || !file.title.trim()) return [];
    return [{ id: `translation-${book}`, kind: 'translation', book, title: file.title.trim(), language: typeof file.language === 'string' ? file.language.replaceAll('\\/', '/') : '', bytes }];
  });
  if (!items.length) throw new Error('Unexpected list of files');
  return [...items, ...translations];
}

export function urlOf(item: OfflineItem): string {
  switch (item.kind) {
    case 'mushaf': return `${SOURCE}/api-quran-svg/${item.mushaf}.zip`;
    case 'book': return `${SOURCE}/dumps/${item.service}-book-${item.book}.json.gz`;
    case 'service': return `${SOURCE}/dumps/${item.service}.json.gz`;
    case 'translation': return `${SOURCE}/translation-books/${item.book}.json`;
  }
}

/** What reading needs first: the riwayah's printed pages, the short tafsir, and the meanings of rare words. */
export const FIRST_TAFSIR = 'book-2012';
export const essentials = (riwayah: 'warsh' | 'hafs') => [`mushaf-${riwayah}`, FIRST_TAFSIR, 'service-meanings'];
