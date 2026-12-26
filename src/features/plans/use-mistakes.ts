import { useMemo } from 'react';
import { useHalaqat, useMembership } from '@/features/halaqat/provider';
import { entryOf } from '@/features/halaqat/model';
import { usePractice } from '@/features/practice/provider';
import { riwayahPractice } from '@/features/practice/progress';
import type { PlanIndex } from './engine';
import { mistakesFor, standingMistakes, type DayMistake, type Heard, type Mistake } from './mistakes';
import { usePlans } from './provider';
import type { RevisionPlan } from './types';

const none: { standing: Mistake[]; today: DayMistake[] } = { standing: [], today: [] };

/** The mistakes that stand in a revision goal's riwayah, and those it brings back today. */
export function useMistakes(plan: RevisionPlan | undefined, index: PlanIndex | undefined) {
  const { today } = usePlans();
  const { state: practice } = usePractice();
  const { state: halaqat } = useHalaqat();
  const { signedIn, membership } = useMembership();
  const riwayah = plan?.riwayah;
  const standing = useMemo(() => {
    if (!riwayah || !index) return none.standing;
    // The user's own recitations: in the halaqat they supervise, as the participant they are; and in those they joined.
    const heard: Heard[] = !signedIn ? [] : [
      ...halaqat.halaqat.map((halaqa) => ({ halaqa, student: halaqa.students.find((s) => s.me)?.id })),
      ...membership.joined.map((j) => ({ halaqa: j.halaqa, student: j.student })),
    ].flatMap(({ halaqa, student }) => student && halaqa.riwayah === riwayah
      ? halaqa.sessions.flatMap((s) => { const entry = entryOf(s, student); return entry ? [{ date: s.date, recitations: entry.recitations }] : []; }) : []);
    return standingMistakes(riwayahPractice(practice, riwayah).places, heard, index);
  }, [riwayah, index, practice, halaqat, membership.joined, signedIn]);
  return useMemo(() => plan ? { standing, today: mistakesFor(plan, standing, today) } : none, [plan, standing, today]);
}
