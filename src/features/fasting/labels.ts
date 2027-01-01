import { hijriDate } from '@/features/prayers/times';
import { formatDate, formatList, formatNumber, t } from '@/i18n';
import type { Fast, FastDay } from './days';

export const weekdayName = (day: string) => formatDate(day, { weekday: 'long' });
/** A Hijri month's name. */
export const hijriMonthName = (month: number) => t(`prayers.hijriMonths.m${month}` as 'prayers.hijriMonths.m1');
/** A year, without a thousands separator. */
export const yearText = (year: number) => formatNumber(year, { useGrouping: false });

/** Why a day is fasted: «يوم عرفة، تُعرض فيه الأعمال». */
export function whyFast({ day, fasts }: FastDay, offset: number): string {
  const word = (fast: Fast) => fast === 'ashura' && hijriDate(day, offset).day === 9 ? t('fasting.why.tasua') : t(`fasting.why.${fast}`);
  return formatList(fasts.map(word));
}
/** A day spoken whole: «الخميس 21 رجب». */
export function hijriDayName(day: string, offset: number): string {
  const { day: number, month } = hijriDate(day, offset);
  return t('fasting.calendar.day', { weekday: weekdayName(day), day: number, month: hijriMonthName(month) });
}
