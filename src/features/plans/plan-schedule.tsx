import { useState } from 'react';
import { Section } from '@/components/craft/page';
import { useReadingPreferences } from '../quran-reader/state/reading-preferences-provider';
import { addDays, dateLabel } from './dates';
import { nextPortion, rangeLabel, unitAmount, type PlanIndex } from './engine';
import { ScheduleWeeks, wayOf, type ScheduleDay } from './gilded-page';
import { formatList, t } from '@/i18n';
import type { SequentialPlan } from './types';

export function PlanSchedule({ plan, index, today }: { plan: SequentialPlan; index: PlanIndex; today: string }) {
  const current = plan.cycle.sessions.findIndex(s => s.end > plan.cycle.cursor);
  // Follow progress to the current week, while keeping manual week navigation local.
  return <WeeklySchedule key={`${plan.cycle.number}:${current}`} plan={plan} index={index} today={today} current={current} />;
}

/**
 * The round's portions a week at a time, as a thread of stars: each portion's number in a star,
 * filled with gold once read, the current one ringed; a tap shows the portion's ayahs.
 */
function WeeklySchedule({ plan, index, today, current }: { plan: SequentialPlan; index: PlanIndex; today: string; current: number }) {
  const { palette: p } = useReadingPreferences();
  const weeks = Math.ceil(plan.cycle.sessions.length / 7);
  const [week] = useState(current < 0 ? weeks - 1 : Math.floor(current / 7));
  const next = nextPortion(plan, today);
  // Where a wird's own dates are not kept, they are counted from the next one.
  const dated = (slot: number) => plan.cycle.progress.find(log => log.to === plan.cycle.sessions[slot].end)?.date ?? (plan.goal.type === 'wird' && next && slot >= next.slot ? addDays(next.date, slot - next.slot) : plan.cycle.sessions[slot].date);
  const days = plan.cycle.sessions.map((session, slot): ScheduleDay => {
    const date = dated(slot), done = session.end <= plan.cycle.cursor, pages = index.ayahs[session.end - 1].pageNumber - index.ayahs[session.start].pageNumber + 1;
    return { key: `${slot}`, date, ways: [wayOf(index, session.start, session.end)], amount: unitAmount('pages', pages), current: slot === current && plan.status === 'active', done,
      label: formatList([t('session.plan.sessionNumber', { number: slot + 1 }), rangeLabel(index, session.start, session.end), dateLabel(date), ...(done ? [t('session.plan.status.done')] : [])]) };
  });
  return <Section title={plan.goal.type === 'khatma' ? t('session.plan.khatmaTitle') : t('session.plan.wirdTitle')} palette={p}>
    <ScheduleWeeks weeks={Array.from({ length: weeks }, (_, i) => days.slice(i * 7, i * 7 + 7))} start={week} today={today} />
  </Section>;
}
