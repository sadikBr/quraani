import { useMemo } from 'react';
import { memoryFor } from '@/features/plans/memorization';
import { standingMistakes } from '@/features/plans/mistakes';
import { usePlans } from '@/features/plans/provider';
import type { AyahSpan } from '@/features/plans/types';
import { useHeard } from '@/features/plans/use-mistakes';
import { usePracticeContent } from '@/features/practice/content';
import { useRiwayahPractice } from '@/features/practice/provider';
import type { Riwayah } from '@/features/quran-reader/riwayat';
import { flowersOf } from './garden';
import { pageStrengths } from './strength';

/** The garden as it stands: each page with how well it is known, and the flowers they make (null until the mushaf is read). */
export function useGarden(riwayah: Riwayah) {
  const { index, error, retry } = usePracticeContent(riwayah);
  const { memorization, today } = usePlans();
  const record = useRiwayahPractice(riwayah);
  const heard = useHeard(riwayah);
  const pages = useMemo(() => {
    if (!index) return null;
    let memorized: AyahSpan[] = [];
    try { memorized = memoryFor(memorization, riwayah, index); } catch { memorized = []; }
    return pageStrengths(index, { memorized, places: record.places, heard, standing: standingMistakes(record.places, heard, index), today });
  }, [index, memorization, riwayah, record.places, heard, today]);
  const flowers = useMemo(() => pages && flowersOf(pages), [pages]);
  return { pages, flowers, error, retry };
}
