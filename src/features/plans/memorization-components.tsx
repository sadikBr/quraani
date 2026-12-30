import { GoalCardFrame, useGoalStart } from './goal-card';
import { shortDate } from './presentation';
import { formatList, t } from '@/i18n';
import { quarterAmount, quarterLabel, spanCount } from './memorization';
import type { AyahSpan, MemorizationPlan } from './types';
import { ayahRangeLabel, type PlanIndex } from './engine';
import { juzShares } from './plan-detail-components';

/** How much of the mushaf is memorized: its share, each juz' of it, and the one being memorized. */
export function memorizedFigures(index: PlanIndex, ranges: AyahSpan[]) {
  const quarters = quarterAmount(index, ranges), total = index.quarters.length - 1, done = spanCount(ranges) === index.ayahs.length;
  const percent = done ? 100 : Math.min(99, Math.floor(quarters / total * 100));
  const shares = juzShares(index, ranges), complete = shares.filter(x => x >= 1).length, current = shares.findIndex(x => x < 1);
  const summary = complete === 30 ? t('memorization.juzChart.all') : t('memorization.juzChart.complete', { count: complete });
  return { quarters, done, percent, shares, complete, current, summary,
    label: formatList([t('memorization.hero.progressLabel'), t('memorization.percent', { percent }), t('memorization.hero.label'), current >= 0 ? t('memorization.juzChart.labelWithCurrent', { summary, juz: current + 1 }) : summary]) };
}

/** A memorization goal on the list: one bead a juz' memorized whole. */
export function MemorizationGoalCard({ plan, today }: { plan: MemorizationPlan; today: string }) {
  const { index, next, start } = useGoalStart(plan, today);
  const fraction = index ? quarterAmount(index, plan.memorized) / (index.quarters.length - 1) : null;
  const percent = spanCount(plan.memorized) === plan.totalAyahs ? 100 : fraction === null ? null : Math.min(99, Math.floor(fraction * 100));
  const whole = index ? juzShares(index, plan.memorized).filter(x => x >= 1).length : 0;
  const status = plan.status === 'archived' ? t('goals.status.archived') : plan.status === 'paused' ? t('goals.status.paused') : plan.status === 'completed' ? t('memorization.card.completed') : next?.due ? t('memorization.card.due') : t('memorization.card.next', { date: shortDate(next!.date) });
  return <GoalCardFrame id={plan.id} name={plan.name} kind="memorization" summary={t('memorization.card.description', { amount: quarterLabel(plan.goal.weeklyQuarters) })}
    status={status} due={!!next?.due} done={!next?.due && plan.progress.some(log => log.date === today && log.finished)} muted={plan.status !== 'active'} start={start}
    portion={next?.due && index ? ayahRangeLabel(index, next.start, next.end) : undefined}
    progress={{ count: 30, done: whole, size: 7, max: 30, share: percent === 100 ? 1 : fraction ?? 0, label: t('memorization.memorizedAyahs', { count: spanCount(plan.memorized) }), value: percent === null ? undefined : t('memorization.percent', { percent }) }} />;
}
