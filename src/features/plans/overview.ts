import { currentGoal } from './goal-limit';
import { assertPlanIndex, nextPortion, type PlanIndex } from './engine';
import { quarterAmount } from './memorization';
import { revisionPassProgress } from './revision';
import { isMemorizationPlan, isRecurringPlan, isRevisionPlan, type ReadingPlan } from './types';
import { opensOn } from './reading-window';
import { occurrenceProgress, recurringMoment } from './recurring';

export function goalsOverview(plans: ReadingPlan[], today: string, minute?: number) {
  const all = plans.filter(p => p.status !== 'archived');
  const archived = plans.filter(p => p.status === 'archived');
  const next = all.map(p => ({ p, next: nextPortion(p, today, minute) }));
  const due = next.filter(x => x.next?.due).map(x => x.p);
  // Today's, whose time of day has not come yet.
  const later = next.filter(x => x.next && !x.next.due && isRecurringPlan(x.p) && x.p.window && opensOn(x.p.window, x.next.date) === today).map(x => x.p);
  // Count completed portions, including catch-up reading, without counting
  // partially read portions or goals that have been archived.
  const completedToday = all.reduce((count, p) => count + (isMemorizationPlan(p) ? p.progress.filter(log => log.date === today && log.finished).length : isRecurringPlan(p) ? Number(occurrenceProgress(p, recurringMoment(p, today, minute).day).done) : isRevisionPlan(p) ? p.log.filter(log => log.date === today).length : p.cycle.sessions.filter(s =>
    s.end <= p.cycle.cursor && p.cycle.progress.some(log => log.date === today && log.to === s.end)).length), 0);
  return { all, archived, due, later, completedToday };
}

/** How far along a goal is, from 0 to 1: its round, its pass over what is memorized, or the share of the mushaf memorized. A recurring reading has no end to be on the way to. */
export function goalShare(plan: ReadingPlan, index: PlanIndex): number {
  if (isRecurringPlan(plan)) return 0;
  if (isMemorizationPlan(plan)) return quarterAmount(index, plan.memorized) / (index.quarters.length - 1);
  if (isRevisionPlan(plan)) return revisionPassProgress(plan);
  return Math.max(0, Math.min(1, (plan.cycle.cursor - plan.cycle.start) / Math.max(1, plan.totalAyahs - plan.cycle.start)));
}

/**
 * Where one is in reading the mushaf through: the first ayah the current khatma or daily wird has not
 * recorded yet (its ordinal in the edition). Nothing else read or opened moves it. Null without such
 * a goal, or when the edition is not the goal's.
 */
export function wholeReadingPlace(plans: ReadingPlan[], index: PlanIndex): number | null {
  const goal = currentGoal(plans);
  if (!goal || goal.cycle.cursor >= index.ayahs.length) return null;
  try { assertPlanIndex(goal, index); } catch { return null; }
  return goal.cycle.cursor;
}
