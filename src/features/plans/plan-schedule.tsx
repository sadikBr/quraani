import { View } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { Section } from '@/components/craft/page';
import { formatList, t } from '@/i18n';
import { useReadingPreferences } from '../quran-reader/state/reading-preferences-provider';
import { goalCalendar, type CalendarDay, type PortionPlan } from './calendar';
import { ayahRangeLabel, unitAmount, type PlanIndex } from './engine';
import { ScheduleWeeks, wayOf, type ScheduleDay } from './gilded-page';
import { spanCount } from './memorization';
import { weekdayDateLabel } from './presentation';
import { isSequentialPlan } from './types';

/**
 * A goal's days by the calendar: the weeks gone by, with what was recorded on each day and the days
 * missed, this one, and those to come with what each will hold.
 */
export function GoalSchedule({ plan, index, today, footer }: { plan: PortionPlan; index: PlanIndex; today: string; footer?: string }) {
  const { palette: p } = useReadingPreferences();
  const weeks = goalCalendar(plan, today);
  if (!weeks.length) return null;
  const pages = isSequentialPlan(plan);
  const shown = (day: CalendarDay): ScheduleDay => {
    const { date, state, spans, waiting = 0 } = day;
    const amount = !spans.length ? '' : pages ? unitAmount('pages', spans.reduce((sum, x) => sum + index.ayahs[x.end - 1].pageNumber - index.ayahs[x.start].pageNumber + 1, 0)) : t('session.weekly.ayahCount', { count: spanCount(spans) });
    const note = state === 'missed' ? t('session.weekly.missed') : waiting ? t('session.weekly.waiting', { count: waiting }) : undefined;
    return { date, state, ways: spans.map((x) => wayOf(index, x.start, x.end)), amount, note,
      label: formatList([weekdayDateLabel(date), ...(state === 'done' ? [t('session.weekly.done')] : []), ...spans.map((x) => ayahRangeLabel(index, x.start, x.end)), ...(note ? [note] : [])]) };
  };
  return <View style={{ gap: 6 }}>
    {/* Another day opens it on its own week. */}
    <ScheduleWeeks key={today} today={today} weeks={weeks.map(({ monday, days }) => ({ monday, days: days.map(shown) }))} />
    {!!footer && <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 22 }}>{footer}</Text>}
  </View>;
}

/** The schedule of a khatma or a wird under its title. */
export function PlanSchedule({ plan, index, today }: { plan: Extract<PortionPlan, { cycle: unknown }>; index: PlanIndex; today: string }) {
  const { palette: p } = useReadingPreferences();
  return <Section title={plan.goal.type === 'khatma' ? t('session.plan.khatmaTitle') : t('session.plan.wirdTitle')} palette={p}><GoalSchedule plan={plan} index={index} today={today} /></Section>;
}
