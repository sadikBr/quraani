import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { TodayRow } from '@/features/quran-reader/components/home/gilded-home';
import { t } from '@/i18n';
import { openSection, sectionTitle } from './contents';
import { lessonTitle } from './lessons';
import { begun, nextPlace, readOn } from './progress';
import { useTajweed } from './provider';

/** The section to read next on «اليوم», on the days chosen for it, if any; checked once something was read today. */
export function CourseToday() {
  const { palette: p } = useReadingPreferences();
  const { state, lessons, today } = useTajweed();
  const next = nextPlace(state, lessons), done = readOn(state, today);
  if (!begun(state) || !next || !state.days.weekdays.includes(new Date(`${today}T12:00:00`).getDay())) return null;
  const title = sectionTitle(next);
  return <TodayRow title={title} detail={done ? t('tajweed.today.done') : t('tajweed.today.detail', { lesson: lessonTitle(next.lesson) })} done={done} share={done ? 1 : 0} action={t('home.now.begin')}
    label={t('tajweed.today.label', { lesson: title })} onPress={() => openSection(next)} palette={p} />;
}
