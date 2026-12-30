import { View } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { useReadingPreferences } from '../quran-reader/state/reading-preferences-provider';
import { ayahRangeLabel, type PlanIndex } from './engine';
import { spanCount } from './memorization';
import { ScheduleWeeks, wayOf, type ScheduleDay } from './gilded-page';
import { weekdayDateLabel } from './presentation';
import { formatList, t } from '@/i18n';
import type { AyahSpan } from './types';

export interface ScheduleSession { date: string; ranges: AyahSpan[]; note?: string }
export interface ScheduleLabels { today: string; next: string; following: string; later: string }
export const MEMORIZATION_LABELS: ScheduleLabels = {
  get today() { return t('session.weekly.memorization.today'); }, get next() { return t('session.weekly.memorization.next'); },
  get following() { return t('session.weekly.memorization.following'); }, get later() { return t('session.weekly.memorization.later'); },
};
export const REVISION_LABELS: ScheduleLabels = {
  get today() { return t('session.weekly.revision.today'); }, get next() { return t('session.weekly.revision.next'); },
  get following() { return t('session.weekly.revision.following'); }, get later() { return t('session.weekly.revision.later'); },
};

/**
 * Sessions a calendar week at a time (Monday first) with a week pager, as a thread of stars: each
 * day of the month in a star, the current session's filled with gold; what each holds under it.
 */
export function WeeklySchedule({ index, sessions, today, footer }: { index: PlanIndex; sessions: ScheduleSession[]; today: string; labels: ScheduleLabels; summary: string; footer: string }) {
  const { palette: p } = useReadingPreferences();
  const weeks = groupSessionsByWeek(sessions);
  return <View style={{ gap: 6 }}>
    <ScheduleWeeks today={today} weeks={weeks.map((week, w) => week.map((session, i): ScheduleDay => ({ key: session.date, date: session.date, ways: session.ranges.map(range => wayOf(index, range.start, range.end)),
      amount: ayahCountLabel(spanCount(session.ranges)), current: w === 0 && i === 0, label: formatList([weekdayDateLabel(session.date), ...session.ranges.map(range => ayahRangeLabel(index, range.start, range.end))]) })))} />
    <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 22 }}>{footer}</Text>
  </View>;
}

function ayahCountLabel(count: number) {
  return t('session.weekly.ayahCount', { count });
}

function groupSessionsByWeek(sessions: ScheduleSession[]) {
  const groups = new Map<string, ScheduleSession[]>();
  for (const session of sessions) {
    const date = new Date(`${session.date}T12:00:00Z`);
    const mondayOffset = (date.getUTCDay() + 6) % 7;
    date.setUTCDate(date.getUTCDate() - mondayOffset);
    const key = date.toISOString().slice(0, 10);
    const group = groups.get(key) ?? [];
    group.push(session);
    groups.set(key, group);
  }
  return [...groups.entries()].sort(([first], [second]) => first.localeCompare(second)).map(([, group]) => group.sort((first, second) => first.date.localeCompare(second.date)));
}

