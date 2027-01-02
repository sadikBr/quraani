import type { AyahReference } from '@/lib/quranpedia/types';
import type { ReadingPreferences } from '../state/reading-preferences';
import type { PageAyah, QuranPage, ReaderContent, ReaderPaging } from '../types/reader';
import { eighthInHizb, WARSH_EIGHTH_STARTS, warshEighthOf } from './warsh-eighths';
import { t } from '@/i18n';

/**
 * How the reader pages: by the mushaf's pages, or a page per thumun when chosen for Warsh in the
 * text view (the printed pages are the mushaf's own). A goal's reading keeps the mushaf's pages,
 * which its portions are counted in.
 */
export function readerPaging(preferences: Pick<ReadingPreferences, 'riwayah' | 'mode' | 'thumunPages'>, inGoal: boolean): ReaderPaging {
  return !inGoal && preferences.riwayah === 'warsh' && preferences.mode === 'text' && preferences.thumunPages ? 'thumun' : 'mushaf';
}

// eslint-disable-next-line no-restricted-syntax -- a sign of the Quran's text, matched in it
const MARK = '۞';

const paged = new WeakMap<ReaderContent, ReaderContent>();

/**
 * The Warsh content as the reader pages it by thumun: page n is the nth eighth (480 in all), and
 * each ayah's `pageNumber` is its eighth, so the reader's navigation (jumps, the saved position,
 * the index) finds its page as it does a mushaf page. Where the mark stands inside an ayah (12 of
 * them), the ayah is on both pages: up to the mark on one, which is its page, and from the mark on
 * the next (`ayah-part.ts`). The content itself, used everywhere else, is unchanged.
 */
export function paginateByThumun(content: ReaderContent): ReaderContent {
  const cached = paged.get(content);
  if (cached) return cached;
  const groups = new Map<number, PageAyah[]>();
  const put = (ayah: PageAyah) => {
    const group = groups.get(ayah.pageNumber);
    if (group) group.push(ayah); else groups.set(ayah.pageNumber, [ayah]);
  };
  const surahs = content.quran.surahs.map((surah) => ({
    ...surah,
    ayahs: surah.ayahs.map((ayah) => {
      const eighth = warshEighthOf(ayah.surahNumber, ayah.ayahNumber);
      const [surahNumber, ayahNumber] = WARSH_EIGHTH_STARTS[eighth - 1], mark = ayah.text.indexOf(MARK);
      if (mark > 0 && surahNumber === ayah.surahNumber && ayahNumber === ayah.ayahNumber) {
        const begun = { ...ayah, pageNumber: eighth - 1 };
        put({ ...begun, part: { start: 0, end: ayah.text.slice(0, mark).trimEnd().length } });
        put({ ...ayah, pageNumber: eighth, part: { start: mark, end: ayah.text.length } });
        return begun;
      }
      const moved = { ...ayah, pageNumber: eighth };
      put(moved);
      return moved;
    }),
  }));
  const pages: QuranPage[] = [...groups].sort(([a], [b]) => a - b).map(([number, ayahs]) => ({ mushafId: content.quran.id, number, ayahs }));
  const relocate = <T extends { start: AyahReference; pageNumber: number }>(entry: T): T =>
    ({ ...entry, pageNumber: warshEighthOf(entry.start.surahNumber, entry.start.ayahNumber) });
  const result: ReaderContent = {
    quran: { ...content.quran, surahs },
    pages,
    juzIndex: content.juzIndex.map(relocate),
    hizbIndex: content.hizbIndex.map(relocate),
    quarterHizbIndex: content.quarterHizbIndex.map(relocate),
    paging: 'thumun',
  };
  paged.set(content, result);
  return result;
}

/** A thumun page's name: «الحزب ٢ · الثمن ١». */
export const thumunName = (page: number) => t('reader.thumun.position', eighthInHizb(page));

/** The first ayah of a page in the given paging, to carry a reading position to the other. */
export function pageStartAyah(content: ReaderContent, paging: ReaderPaging, page: number): AyahReference | undefined {
  if (paging === 'thumun') {
    const start = WARSH_EIGHTH_STARTS[page - 1];
    return start ? { mushafId: content.quran.id, surahNumber: start[0], ayahNumber: start[1] } : undefined;
  }
  const first = content.pages.find((value) => value.number === page)?.ayahs[0];
  return first ? { mushafId: first.mushafId, surahNumber: first.surahNumber, ayahNumber: first.ayahNumber } : undefined;
}
