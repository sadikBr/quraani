import { useMemo } from 'react';
import { router } from 'expo-router';
import { RIWAYAT, type Riwayah } from '@/features/quran-reader/riwayat';
import { weekdaysLabel } from '@/features/plans/recurring';
import { usePlanIndex } from '@/features/plans/use-plan-index';
import { usePlans } from '@/features/plans/provider';
import { memoryFor } from '@/features/plans/memorization';
import type { AyahSpan } from '@/features/plans/types';
import { rangeLabel, type PlanIndex } from '@/features/plans/engine';
import { formatList, t } from '@/i18n';
import { portionAyahs, portionOf, shapeOf, spanOf, validPortion, type Portion, type QuranShape, type Student, type Halaqa } from './model';

/**
 * A participant as the halaqa sees them: the phone's owner (`me`) knows what their own record
 * (محفوظك) holds, besides what they had when they joined.
 */
export function useLinkedStudent<T extends Student | undefined>(student: T, riwayah: Riwayah, index: PlanIndex | undefined, shape: QuranShape | undefined): T {
  const { memorization } = usePlans();
  if (!student?.me || !index || !shape) return student;
  let record: AyahSpan[] = [];
  try { record = memoryFor(memorization, riwayah, index); } catch { record = []; }
  return record.length ? { ...student, known: [...student.known, ...record.map((span) => portionOf(shape, span))] } : student;
}

/** The halaqa's edition, for its ayahs' texts, names and pages, and how its ayahs are counted. */
export function useHalaqaIndex(riwayah: Riwayah) {
  const { index, error, retry } = usePlanIndex(riwayah);
  const shape = useMemo(() => index ? shapeOf(index) : undefined, [index]);
  return { index, shape, error, retry };
}

const surahName = (index: PlanIndex, surah: number) => index.surahNames[surah] ?? '';

/** A portion in words: «سورة الملك ١١–٢٠», «سورة الملك كاملة», «من سورة الإخلاص إلى سورة الناس». */
export function portionLabel(index: PlanIndex, shape: QuranShape, portion: Portion): string {
  if (!validPortion(shape, portion)) return '';
  const { from, to } = portion;
  const wholeFrom = from.ayah === 1, wholeTo = to.ayah === shape.counts[to.surah - 1];
  if (from.surah === to.surah) {
    if (wholeFrom && wholeTo) return t('halaqat.portion.wholeSurah', { surah: surahName(index, from.surah) });
    if (from.ayah === to.ayah) return t('halaqat.portion.oneAyah', { surah: surahName(index, from.surah), ayah: from.ayah });
    return t('halaqat.portion.ayahs', { surah: surahName(index, from.surah), from: from.ayah, to: to.ayah });
  }
  if (wholeFrom && wholeTo) return t('halaqat.portion.surahs', { from: surahName(index, from.surah), to: surahName(index, to.surah) });
  return t('halaqat.portion.across', { fromSurah: surahName(index, from.surah), fromAyah: from.ayah, toSurah: surahName(index, to.surah), toAyah: to.ayah });
}

/** A portion's size and where it is: «٢٠ آية · الصفحات 562–563». */
export function portionDetail(index: PlanIndex, shape: QuranShape, portion: Portion): string {
  if (!validPortion(shape, portion)) return '';
  const span = spanOf(shape, portion);
  return formatList([t('halaqat.ayahCount', { count: portionAyahs(shape, portion) }), rangeLabel(index, span.start, span.end)]);
}

/** A halaqa in a line: its riwayah, its days, and its time. */
export function halaqaFacts(halaqa: Pick<Halaqa, 'riwayah' | 'weekdays' | 'time'>) {
  return formatList([t('common.riwayahOf', { riwayah: RIWAYAT[halaqa.riwayah].label }), halaqa.weekdays.length ? weekdaysLabel(halaqa.weekdays) : t('halaqat.list.noDays'),
    ...(halaqa.time ? [t('halaqat.reminders.at', { time: `${String(halaqa.time.hour).padStart(2, '0')}:${String(halaqa.time.minute).padStart(2, '0')}` })] : [])]);
}

/** A participant's name, and «(أنت)» for the phone's owner. */
export const displayName = (student: Student) => student.me ? t('halaqat.me.you', { name: student.name }) : student.name;

/** A student's mark in lists: their number in the halaqa in a star, as the app numbers things. */
export const studentNumber = (students: { id: string }[], id: string) => students.findIndex((s) => s.id === id) + 1;

/** Back, or to the halaqat when there is nothing to go back to (opened from a link). */
export const backOrHalaqat = () => { if (router.canGoBack()) router.back(); else router.replace('/halaqat'); };
/** Past a halaqa the user left or deleted (and the screen on it): to where they were before, or the halaqat. */
export const pastHalaqa = (screens: number) => { if (router.canDismiss()) router.dismiss(screens); else router.replace('/halaqat'); };
