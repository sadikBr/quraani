import { GoalCardFrame, useGoalStart } from './goal-card';
import { shortDate } from './presentation';
import { formatList, formatNumber, t } from '@/i18n';
import { mergeSpans, quarterLabel } from './memorization';
import { normalizeRevision, revisionDay, revisionPassLength, revisionPassProgress } from './revision';
import { ayahRangeLabel, type PlanIndex } from './engine';
import { juzShares } from './plan-detail-components';
import type { RevisionPlan } from './types';

export function revisionDaysLabel(count: number) { return t('revision.days', { count }); }
export function dailyAmountLabel(quarters: number) { return t('revision.dailyAmount', { amount: quarterLabel(quarters) }); }

/** How far the pass has gone: its share, the juz' memorized and those revised in it, and the one it is in. */
export function passFigures(plan: RevisionPlan, index: PlanIndex) {
  const progress = revisionPassProgress(plan), empty = !plan.memorized.length;
  const percent = Math.min(progress >= 1 ? 100 : 99, Math.floor(progress * 100));
  const cursor = normalizeRevision(plan).cursor, memorized = mergeSpans(plan.memorized);
  const held = juzShares(index, memorized);
  const revised = juzShares(index, memorized.flatMap(r => r.start >= cursor ? [] : [{ start: r.start, end: Math.min(r.end, cursor) }]));
  const current = held.findIndex((x, i) => x - revised[i] > 0.0001), count = held.filter(x => x > 0).length;
  const pass = empty ? t('revision.title') : t('revision.hero.pass', { ordinal: ordinalLabel(plan.pass) });
  return { progress, empty, percent, held, revised, current, count, pass,
    label: formatList([t('revision.hero.progressLabel'), t('revision.percent', { percent }), pass, ...(empty ? [] : [t('revision.band.label', { count })])]) };
}

const ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'] as const;
function ordinalLabel(n: number) {
  const ordinal = ORDINALS[n - 1];
  return ordinal ? t(`revision.hero.ordinal.${ordinal}`) : formatNumber(n);
}

/** A revision goal on the list: one bead a day of the pass. */
export function RevisionGoalCard({ plan, today }: { plan: RevisionPlan; today: string }) {
  const { index, next, start } = useGoalStart(plan, today);
  const day = revisionDay(plan, today);
  const doneToday = plan.log.some(log => log.date === today);
  const progress = revisionPassProgress(plan);
  const days = revisionPassLength(plan);
  const passDays = plan.log.filter(log => log.pass === plan.pass).length;
  const status = plan.status === 'archived' ? t('goals.status.archived') : plan.status === 'paused' ? t('goals.status.paused') : !plan.memorized.length ? t('revision.card.chooseToStart')
    : day?.due ? t('revision.card.due') : doneToday ? t('revision.card.doneToday') : day ? t('revision.card.next', { date: shortDate(day.date) }) : '';
  return <GoalCardFrame id={plan.id} name={plan.name} kind="revision" summary={`${t('goals.types.revision')} · ${t('revision.perSession', { amount: quarterLabel(plan.goal.dailyQuarters) })}`}
    status={status} due={!!day?.due} done={doneToday && !day?.due} muted={plan.status !== 'active'} start={start}
    portion={day?.due && next && index ? ayahRangeLabel(index, next.start, day.spans.at(-1)!.end) : undefined}
    progress={plan.memorized.length ? { count: Math.max(1, days), done: Math.min(passDays, days), share: progress,
      label: `${t('revision.passNumber', { pass: plan.pass })} · ${plan.log.length ? t('revision.card.daysRevised', { count: plan.log.length }) : t('revision.card.notStarted')}`,
      value: t('revision.percent', { percent: Math.floor(progress * 100) }) } : undefined} />;
}
