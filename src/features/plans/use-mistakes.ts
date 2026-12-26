import { useMemo } from 'react';
import { useHalaqat, useMembership } from '@/features/halaqat/provider';
import { entryOf } from '@/features/halaqat/model';
import { usePractice } from '@/features/practice/provider';
import { riwayahPractice } from '@/features/practice/progress';
import type { Riwayah } from '@/features/quran-reader/riwayat';
import type { PlanIndex } from './engine';
import { mistakesFor, standingMistakes, type DayMistake, type Heard, type Mistake } from './mistakes';
import { usePlans } from './provider';
import type { RevisionPlan } from './types';

const none: { standing: Mistake[]; today: DayMistake[] } = { standing: [], today: [] };

const noHeard: Heard[] = [];
/**
 * The user's own recitations heard in a riwayah: in the halaqat they supervise, as the participant
 * they are; and in those they joined.
 */
export function useHeard(riwayah: Riwayah | undefined): Heard[] {
  const { state: halaqat } = useHalaqat();
  const { signedIn, membership } = useMembership();
  return useMemo(() => !signedIn || !riwayah ? noHeard : [
    ...halaqat.halaqat.map((halaqa) => ({ halaqa, student: halaqa.students.find((s) => s.me)?.id })),
    ...membership.joined.map((j) => ({ halaqa: j.halaqa, student: j.student })),
  ].flatMap(({ halaqa, student }) => student && halaqa.riwayah === riwayah
    ? halaqa.sessions.flatMap((s) => { const entry = entryOf(s, student); return entry ? [{ date: s.date, recitations: entry.recitations }] : []; }) : []),
  [riwayah, halaqat, membership.joined, signedIn]);
}

/** The mistakes that stand in a revision goal's riwayah, and those it brings back today. */
export function useMistakes(plan: RevisionPlan | undefined, index: PlanIndex | undefined) {
  const { today } = usePlans();
  const { state: practice } = usePractice();
  const riwayah = plan?.riwayah;
  const heard = useHeard(riwayah);
  const standing = useMemo(() => {
    if (!riwayah || !index) return none.standing;
    return standingMistakes(riwayahPractice(practice, riwayah).places, heard, index);
  }, [riwayah, index, practice, heard]);
  return useMemo(() => plan ? { standing, today: mistakesFor(plan, standing, today) } : none, [plan, standing, today]);
}
