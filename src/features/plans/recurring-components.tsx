import { Chip } from '@/components/ui';
import { DayArcade } from '../halaqat/form-parts';
import { View } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { useReadingPreferences } from '../quran-reader/state/reading-preferences-provider';
import { GoalCardFrame, useGoalStart, type TrailState } from './goal-card';
import { shortDate } from './presentation';
import { t } from '@/i18n';
import { addDays } from './dates';
import { usePlans } from './provider';
import { completedOccurrences, occurrenceProgress, recurringMoment, scheduledOn, weekdaysLabel } from './recurring';
import { closingLabel, opensOn, windowLabel } from './reading-window';
import type { RecurringPlan } from './types';

const usualDays = () => [{ label: t('common.weekdays.everyDay'), value: [0, 1, 2, 3, 4, 5, 6] }, { label: t('recurring.weekdayPicker.fridayOnly'), value: [5] }];
const sameDays = (a: number[], b: number[]) => a.length === b.length && a.every(value => b.includes(value));
/** The usual choices of days, each in one tap. */
export function WeekdayChips({ days, onChange, options = usualDays() }: { days: number[]; onChange: (days: number[]) => void; options?: { label: string; value: number[] }[] }) {
  const { palette: p } = useReadingPreferences();
  return <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>{options.map(option =>
    <Chip key={option.label} palette={p} label={option.label} selected={sameDays(option.value, days)} onPress={() => onChange(option.value)} />)}</View>;
}

/** Days of the week as an arcade of arches, with quick choices above them and what is chosen said under them. */
export function WeekdayPicker({ days, onChange, quickOptions = usualDays(), emptyLabel }: {
  days: number[]; onChange: (days: number[]) => void; quickOptions?: { label: string; value: number[] }[];
  /** Said when no day is chosen, where days are optional (otherwise choosing one is asked for). */
  emptyLabel?: string;
}) {
  const { palette: p } = useReadingPreferences();
  // What is chosen is said by the quick choice itself, when it is one of them.
  const said = quickOptions.some(option => sameDays(option.value, days));
  return <View style={{ gap: 12 }}>
    <WeekdayChips days={days} onChange={onChange} options={quickOptions} />
    <DayArcade days={days} onChange={onChange} palette={p} />
    {!said && <Text accessibilityLiveRegion="polite" style={{ color: days.length || emptyLabel ? p.mutedForeground : p.destructive, fontSize: 13 }}>{days.length ? weekdaysLabel(days) : emptyLabel ?? t('recurring.weekdayPicker.chooseDay')}</Text>}
  </View>;
}

/** A goal's last appointments (up to `count`, today's last when it is one), each as it went. `waiting`: today's can still be read. */
export function recentAppointments(plan: RecurringPlan, today: string, count = 7, waiting = true) {
  const dates: string[] = [];
  for (let back = 1; back <= 7 * count && dates.length < count - 1; back++) {
    const date = addDays(today, -back);
    if (date < plan.startDate) break;
    if (scheduledOn(plan, date)) dates.unshift(date);
  }
  if (scheduledOn(plan, today)) dates.push(today);
  return dates.map(date => {
    const state = occurrenceProgress(plan, date);
    const trail: TrailState = state.done ? 'done' : state.read ? 'partial' : date === today && waiting ? 'today' : 'missed';
    return { date, state: trail };
  });
}

/** A recurring reading on the list: its last appointments as beads, today's ringed while it waits. */
export function RecurringGoalCard({ plan, today }: { plan: RecurringPlan; today: string }) {
  const { index, next, start } = useGoalStart(plan, today);
  const { minute } = usePlans();
  const { day, phase } = recurringMoment(plan, today, minute), { window } = plan;
  const progress = occurrenceProgress(plan, day);
  const status = plan.status === 'paused' ? t('goals.status.paused') : progress.done ? t('recurring.card.status.done') : next?.due ? window ? t('recurring.card.status.openUntil', { to: closingLabel(window, next.date, today) }) : t('recurring.card.status.dueToday') : next && window && opensOn(window, next.date) === today ? t('recurring.card.status.laterToday', { window: windowLabel(window) }) : next ? t('recurring.card.status.upcoming', { date: shortDate(next.date) }) : t('goals.status.archived');
  const recent = recentAppointments(plan, day, 7, phase !== 'after');
  return <GoalCardFrame id={plan.id} name={plan.name} kind="recurring" surahs={{ numbers: plan.ranges.map(range => range.surah), name: index?.surahNames[plan.ranges[0].surah] }} summary={[t('recurring.summary', { days: weekdaysLabel(plan.weekdays) }), ...(window ? [windowLabel(window)] : [])].join(' · ')}
    status={status} due={!!next?.due} done={progress.done} muted={plan.status !== 'active'} start={start}
    portion={next?.due && index ? index.surahNames[plan.ranges[next.slot].surah] : undefined}
    progress={{ trail: recent.map(x => x.state), label: t('recurring.card.completedOccurrences', { count: completedOccurrences(plan) }), quiet: true,
      value: next?.due && progress.read ? t('recurring.card.todayProgress', { completed: progress.completed, count: plan.ranges.length }) : t('recurring.card.surahsPerOccurrence', { count: plan.ranges.length }) }} />;
}

