import { createArabicMatcher, normalizeArabicSearch, searchableArabic } from '@/features/quran-reader/utils/search';
import type { LessonId, PartId } from '@/features/tajweed/lessons';

/**
 * The books of «المتون», in the order they are listed: the forty hadiths, and four poems on reciting
 * the Quran. Each is a run of numbered units (a hadith, a verse) under chapters; a hadith is a
 * chapter of its own. Their texts are built by `scripts/mutun/build.py` and read only when a book is
 * opened; what is said of them is in the catalog (`i18n/locales/ar/mutun.ts`).
 */
export const BOOK_IDS = ['arbaeen', 'tuhfa', 'jazariyya', 'durar', 'shatibiyya'] as const;
export type BookId = typeof BOOK_IDS[number];
export const isBookId = (value: unknown): value is BookId => BOOK_IDS.includes(value as BookId);

/** How many hadiths or verses each holds, known without reading it. */
export const BOOK_UNITS: Record<BookId, number> = { arbaeen: 42, tuhfa: 61, jazariyya: 109, durar: 243, shatibiyya: 1173 };
export const isPoem = (book: BookId) => book !== 'arbaeen';

export interface Chapter { title: string; from: number; to: number }
/** Who told it, what was said, and who reported it. */
export interface HadithPart { from: string; text: string; by?: string }
export type Verse = [first: string, second: string];
export interface Book { id: BookId; chapters: Chapter[]; /** Of a poem. */ verses?: Verse[]; /** Of the forty hadiths. */ hadiths?: HadithPart[][] }

interface PoemData { chapters: { title: string; from: number }[]; verses: Verse[] }
interface HadithData { hadiths: { title: string; parts: HadithPart[] }[] }
// Read when first opened, not when the app starts.
const poems: Record<Exclude<BookId, 'arbaeen'>, () => PoemData> = {
  tuhfa: () => require('./data/tuhfa.json'), jazariyya: () => require('./data/jazariyya.json'), durar: () => require('./data/durar.json'), shatibiyya: () => require('./data/shatibiyya.json'),
};
const forty = (): HadithData => require('./data/arbaeen.json');

const read = new Map<BookId, Book>();
export function bookOf(id: BookId): Book {
  let book = read.get(id);
  if (!book) {
    if (id === 'arbaeen') {
      const { hadiths } = forty();
      book = { id, chapters: hadiths.map(({ title }, i) => ({ title, from: i + 1, to: i + 1 })), hadiths: hadiths.map((h) => h.parts) };
    } else {
      const { chapters, verses } = poems[id]();
      book = { id, chapters: chapters.map(({ title, from }, i) => ({ title, from, to: (chapters[i + 1]?.from ?? verses.length + 1) - 1 })), verses };
    }
    read.set(id, book);
  }
  return book;
}
/** The chapter a unit is in, by its place. */
export const chapterAt = (book: Book, unit: number) => Math.max(0, book.chapters.findIndex((c) => unit <= c.to));
/** Bare of its marks, as a list shows it. */
export const bare = (text: string) => text.normalize('NFC').replace(/[\u064b-\u065f\u0670\u0640\u06d6-\u06ed]/g, '').replace(/ +/g, ' ').trim();

export interface Found { unit: number; title: string; detail: string }
/** The hadiths or verses that have the words, or the one of that number. Null while nothing is searched. */
export function searchBook(book: Book, query: string): Found[] | null {
  const wanted = normalizeArabicSearch(query), number = /^\d+$/.test(wanted) ? Number(wanted) : 0, matcher = createArabicMatcher(query);
  const show = (unit: number): Found => book.verses ? { unit, title: bare(book.verses[unit - 1][0]), detail: bare(book.verses[unit - 1][1]) }
    : { unit, title: book.chapters[unit - 1].title, detail: bare(book.hadiths![unit - 1][0].text) };
  if (number) return number <= BOOK_UNITS[book.id] ? [show(number)] : [];
  if (!matcher) return null;
  const has = (text: string) => matcher(searchableArabic(bare(text)));
  const units = Array.from({ length: BOOK_UNITS[book.id] }, (_, i) => i + 1);
  const named = book.hadiths ? units.filter((n) => has(book.chapters[n - 1].title)) : [];
  const rest = units.filter((n) => !named.includes(n) && (book.verses ? has(book.verses[n - 1].join(' ')) : book.hadiths![n - 1].some((part) => has(`${part.from} ${part.text}`))));
  return [...named, ...rest].map(show);
}

/** The section of «تعلّم التجويد» that explains a chapter, by the verse it opens with. */
const LESSONS: { [id in BookId]?: Record<number, readonly [LessonId, PartId]> } = {
  tuhfa: { 6: ['nun', 'nun'], 17: ['lips', 'ghunna'], 18: ['mim', 'mimIkhfa'], 24: ['lam', 'lamQamari'], 30: ['merging', 'mithlan'], 35: ['madd', 'maddNatural'], 42: ['madd', 'muttasil'], 48: ['maddSukun', 'lazim'] },
  jazariyya: {
    9: ['makharij', 'makhraj'], 20: ['sifat', 'hams'], 27: ['intro', 'meaning'], 34: ['weight', 'heavy'], 41: ['weight', 'raLight'], 44: ['weight', 'allah'], 62: ['mim', 'mimIkhfa'], 65: ['nun', 'nun'], 69: ['maddSukun', 'lazim'],
    73: ['waqf', 'waqfKinds'], 79: ['ending', 'joined'], 94: ['ending', 'openTa'], 101: ['start', 'wasl'], 104: ['ending', 'endRawm'],
  },
  durar: {
    33: ['opening', 'istiadha'], 36: ['opening', 'between'], 46: ['mim', 'mimSilah'], 52: ['madd', 'silah'], 63: ['madd', 'maddNatural'], 85: ['warshHamza', 'hamzaWord'], 109: ['warshHamza', 'ibdal'], 116: ['warshNaql', 'naqlWords'],
    124: ['merging', 'mithlan'], 140: ['nun', 'nun'], 146: ['warshTaqlil', 'taqlilRa'], 167: ['warshRa', 'raWarsh'], 186: ['warshLam', 'lamWarsh'], 193: ['ending', 'endRawm'], 206: ['warshYaa', 'yaaOpen'], 211: ['warshYaa', 'yaaExtra'],
  },
  shatibiyya: {
    95: ['opening', 'istiadha'], 100: ['opening', 'between'], 158: ['madd', 'silah'], 168: ['madd', 'maddNatural'], 183: ['warshHamza', 'hamzaWord'], 202: ['warshHamza', 'hamzaSame'], 214: ['warshHamza', 'ibdal'], 226: ['warshNaql', 'naqlWords'],
    286: ['nun', 'nun'], 343: ['warshRa', 'raWarsh'], 359: ['warshLam', 'lamWarsh'], 365: ['ending', 'endRawm'], 387: ['warshYaa', 'yaaOpen'], 420: ['warshYaa', 'yaaExtra'], 1134: ['makharij', 'makhraj'],
  },
};
export const lessonOn = (book: BookId, chapter: Chapter) => LESSONS[book]?.[chapter.from];
