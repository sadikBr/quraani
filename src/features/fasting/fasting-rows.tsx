import { router } from 'expo-router';
import { Row } from '@/components/craft/page';
import { shiftDay } from '@/features/prayers/times';
import { useNow } from '@/features/prayers/provider';
import { TodayRow } from '@/features/quran-reader/components/home/gilded-home';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { formatList, t } from '@/i18n';
import { comingFasts } from './days';
import { weekdayName, whyFast } from './labels';
import { fastedOn } from './log';
import { useFasting } from './provider';

const open = () => router.push('/fasting');

/** From this hour, «اليوم» tells of the day to fast tomorrow. */
const EVENING = 17;
/** On «اليوم», when the day, or the next one from the evening on, is among those the user chose to fast. */
export function FastingToday() {
  const { palette: p } = useReadingPreferences();
  const { state, ready, today, offset } = useFasting();
  const evening = useNow(60_000).getHours() >= EVENING;
  if (!ready || !state.chosen.fasts.length) return null;
  const on = (day: string) => { const next = comingFasts(day, state.chosen.fasts, offset)[0]; return next?.day === day ? next : undefined; };
  const tomorrow = evening ? on(shiftDay(today, 1)) : undefined, next = tomorrow ?? on(today);
  if (!next) return null;
  const title = t(tomorrow ? 'fasting.row.tomorrow' : 'fasting.row.today'), done = !tomorrow && !!fastedOn(state, today);
  const detail = done ? t('fasting.row.done') : formatList([weekdayName(next.day), whyFast(next, offset)]);
  return <TodayRow title={title} detail={detail} share={done ? 1 : 0} done={done} label={formatList([title, detail])} onPress={open} palette={p} />;
}

/** The line on «الصلاة» that opens the page, with the next day to fast. */
export function FastingLink() {
  const { palette: p } = useReadingPreferences();
  const { state, ready, today, offset } = useFasting();
  const next = ready ? comingFasts(today, state.chosen.fasts, offset)[0] : undefined;
  const until = next ? Math.round((Date.parse(next.day) - Date.parse(today)) / 86_400_000) : 0;
  return <Row icon="moon" role="link" title={t('fasting.title')} detail={next ? t('fasting.link.next', { day: weekdayName(next.day), when: t('fasting.when', { count: until }) }) : t('fasting.link.empty')} palette={p} onPress={open} />;
}
