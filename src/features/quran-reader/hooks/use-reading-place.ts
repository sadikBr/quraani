import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { readingPositionKey } from '../riwayat';
import { contentStorage } from '../storage/content-storage';
import type { Ayah } from '@/lib/quranpedia/types';
import type { ReaderContent } from '../types/reader';
import { restoreReadingPosition } from '../utils/navigation';
import { pageStartAyah } from '../utils/thumun-pages';

/** Where the reader last was: its ayah and page, and its juz', hizb and quarter of the hizb. */
export interface ReadingPlace { surah: number; ayah: number; page: number; juz: number | null; hizb: number | null; quarter: number | null }

/** An ayah as a place. */
export function placeOf(ayah: Ayah): ReadingPlace {
  const quarter = ayah.hizbQuarter;
  return { surah: ayah.surahNumber, ayah: ayah.ayahNumber, page: ayah.pageNumber, juz: ayah.juzNumber, hizb: quarter === null ? null : Math.ceil(quarter / 4), quarter: quarter === null ? null : (quarter - 1) % 4 + 1 };
}

/** Reads the saved reading position of this edition each time the page is shown (null until known, and before any reading). */
export function useReadingPlace(content: ReaderContent | undefined): ReadingPlace | null {
  const [place, setPlace] = useState<{ id: number; place: ReadingPlace } | null>(null);
  useFocusEffect(useCallback(() => {
    if (!content) return;
    let active = true;
    const id = content.quran.id;
    contentStorage.getItem(readingPositionKey(id)).catch(() => null).then((raw) => {
      if (!active || !raw) return;
      try { if (JSON.parse(raw)?.mushafId !== id) return; } catch { return; }
      const position = restoreReadingPosition(raw, content, (paging, page) => pageStartAyah(content, paging, page));
      const reference = position.ayah ?? content.pages.find((page) => page.number === position.pageNumber)?.ayahs[0];
      const ayah = reference && content.quran.surahs.find((surah) => surah.number === reference.surahNumber)?.ayahs.find((a) => a.ayahNumber === reference.ayahNumber);
      if (!ayah) return;
      setPlace({ id, place: placeOf(ayah) });
    });
    return () => { active = false; };
  }, [content]));
  return content && place?.id === content.quran.id ? place.place : null;
}
