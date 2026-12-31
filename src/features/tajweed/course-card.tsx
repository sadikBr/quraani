import { router } from 'expo-router';
import { GildedGoal } from '@/features/plans/gilded-goal';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { TodayRow } from '@/features/quran-reader/components/home/gilded-home';
import { formatList, t } from '@/i18n';
import { openLesson } from './course-screen';
import { lessonTitle } from './lessons';
import { begun, finishedOn, nextLesson } from './progress';
import { useTajweed } from './provider';

/** The course among the goals, once it is begun: a binding of its own, gilded as far as its lessons are done, with the way into the next one. */
export function CourseCard() {
  const { palette: p } = useReadingPreferences();
  const { state, lessons, today } = useTajweed();
  if (!begun(state)) return null;
  const next = nextLesson(state, lessons), done = lessons.filter((l) => state.lessons[l.id]?.done).length, percent = Math.floor(done / lessons.length * 100);
  const detail = next ? t('tajweed.numbered', { number: next.number, title: lessonTitle(next) }) : t('tajweed.allDone');
  const label = formatList([t('tajweed.title'), detail]);
  return <GildedGoal name={t('tajweed.title')} kind="tajweed" detail={detail} done={!next || !!finishedOn(state, lessons, today)} muted={false} label={label} hint={t('tajweed.progressLabel', { done, total: lessons.length })} onPress={() => router.push('/tajweed')} palette={p}
    progress={{ share: done / lessons.length, label: '', value: t('plans.percent', { percent }) }} start={next ? { label: t('tajweed.today.label', { lesson: detail }), ready: true, onPress: () => openLesson(next) } : undefined} />;
}

/** The next lesson on «اليوم», on the days one learns; checked once a lesson is finished today. */
export function CourseToday() {
  const { palette: p } = useReadingPreferences();
  const { state, lessons, today } = useTajweed();
  const finished = finishedOn(state, lessons, today), next = nextLesson(state, lessons);
  if (!begun(state) || !state.days.weekdays.includes(new Date(`${today}T12:00:00`).getDay())) return null;
  const lesson = finished ?? next;
  if (!lesson) return null;
  const title = lessonTitle(lesson), number = t('tajweed.number', { number: lesson.number });
  const under = state.lessons[lesson.id]?.part;
  return <TodayRow title={title} detail={finished ? t('tajweed.today.done') : t('tajweed.today.detail', { number })} done={!!finished} share={finished ? 1 : under ? under / lesson.parts.length : 0} action={t(under ? 'home.now.resume' : 'home.now.begin')}
    label={t('tajweed.today.label', { lesson: t('tajweed.numbered', { number: lesson.number, title }) })} onPress={() => finished ? router.push('/tajweed') : openLesson(lesson)} palette={p} />;
}
