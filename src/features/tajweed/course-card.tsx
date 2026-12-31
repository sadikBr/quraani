import { router } from 'expo-router';
import { GildedGoal } from '@/features/plans/gilded-goal';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { TodayRow } from '@/features/quran-reader/components/home/gilded-home';
import { formatList, t } from '@/i18n';
import { openSection, sectionTitle } from './contents';
import { lessonTitle } from './lessons';
import { begun, nextPlace, readOn, readSoFar } from './progress';
import { useTajweed } from './provider';

/** The course among the goals, once it is begun: a binding of its own, gilded as far as it was read, with the way on. */
export function CourseCard() {
  const { palette: p } = useReadingPreferences();
  const { state, lessons, today } = useTajweed();
  if (!begun(state)) return null;
  const next = nextPlace(state, lessons), { done, total } = readSoFar(state, lessons), percent = Math.floor(done / total * 100);
  const detail = next ? sectionTitle(next) : t('tajweed.allRead'), label = formatList([t('tajweed.title'), detail]);
  return <GildedGoal name={t('tajweed.title')} kind="tajweed" detail={detail} done={!next || readOn(state, today)} muted={false} label={label} hint={t('tajweed.progressLabel', { done, total })} onPress={() => router.push('/tajweed')} palette={p}
    progress={{ share: done / total, label: '', value: t('plans.percent', { percent }) }} start={next ? { label: t('tajweed.today.label', { lesson: detail }), ready: true, onPress: () => openSection(next) } : undefined} />;
}

/** The section to read next on «اليوم», on the days one learns; checked once something was read today. */
export function CourseToday() {
  const { palette: p } = useReadingPreferences();
  const { state, lessons, today } = useTajweed();
  const next = nextPlace(state, lessons), done = readOn(state, today);
  if (!begun(state) || !next || !state.days.weekdays.includes(new Date(`${today}T12:00:00`).getDay())) return null;
  const title = sectionTitle(next);
  return <TodayRow title={title} detail={done ? t('tajweed.today.done') : t('tajweed.today.detail', { lesson: lessonTitle(next.lesson) })} done={done} share={done ? 1 : 0} action={t('home.now.begin')}
    label={t('tajweed.today.label', { lesson: title })} onPress={() => openSection(next)} palette={p} />;
}
