import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { PageBar, Section } from '@/components/craft/page';
import { ClaspButton, LeatherBand } from '@/components/gilding/boards';
import { Line } from '@/components/gilding/lines';
import { Rail } from '@/components/gilding/pieces';
import { NumberSeal, pairs, sheetLine } from '@/components/gilding/sheet';
import { DayArcade } from '@/features/halaqat/form-parts';
import { PlanDateField } from '@/features/plans/plan-date-field';
import { ReminderSetupError } from '@/features/plans/reminder-errors';
import { SwitchLine } from '@/features/quran-reader/components/reading/settings-ui';
import { readerLayout } from '@/features/quran-reader/design';
import { gild } from '@/features/quran-reader/gilding';
import { RIWAYAT } from '@/features/quran-reader/riwayat';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { formatList, t } from '@/i18n';
import { lessonTitle, questionsOf, surahName, type Lesson } from './lessons';
import { remindersSupported, requestTajweedReminders } from './notifications';
import { begun, nextLesson } from './progress';
import { useTajweed } from './provider';

export const openLesson = (lesson: Lesson) => router.push({ pathname: '/tajweed/[lesson]', params: { lesson: lesson.id } });

/** «تعلّم التجويد»: the lesson that comes next on the leather, then all of them in order, the days one learns on, and what the course was made from. */
export function CourseScreen() {
  const { palette: p, preferences: { riwayah } } = useReadingPreferences();
  const { state, lessons } = useTajweed();
  const chapters = [...new Set(lessons.map((l) => l.chapter))];
  return <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar open title={t('tajweed.title')} palette={p} back={{ label: t('tajweed.back'), onPress: () => router.canGoBack() ? router.back() : router.replace({ pathname: '/home', params: { tab: 'goals' } }) }} />
    <ScrollView showsVerticalScrollIndicator={false}>
      <Next palette={p} />
      <View style={{ width: '100%', maxWidth: readerLayout.maxWidth, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 22, paddingBottom: 36, gap: 28 }}>
        {chapters.map((chapter) => <Section key={chapter} title={t(`tajweed.chapters.${chapter}`)} palette={p}>
          {chapter === 'surahs' ? <Surahs lessons={lessons.filter((l) => l.surah)} palette={p} /> : <View>{lessons.filter((l) => l.chapter === chapter).map((lesson, i, all) => <LessonLine key={lesson.id} lesson={lesson} last={i === all.length - 1} palette={p} />)}</View>}
        </Section>)}
        {begun(state) && <Days palette={p} />}
        <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 24 }}>{`${t('tajweed.riwayah', { riwayah: RIWAYAT[riwayah].label })} ${t('tajweed.notice')}`}</Text>
      </View>
    </ScrollView>
  </SafeAreaView>;
}

/** What comes next, on the leather, with the way into it; how far the course has come over it. */
function Next({ palette: p }: { palette: ReaderPalette }) {
  const { state, lessons } = useTajweed();
  const { hideMuted, foil } = gild(p);
  const next = nextLesson(state, lessons), done = lessons.filter((l) => state.lessons[l.id]?.done).length, started = begun(state);
  const words = !next ? { over: t('tajweed.allDone'), title: '', under: t('tajweed.allDoneDetail') }
    : { over: started ? t('tajweed.number', { number: next.number }) : t('tajweed.intro'), title: lessonTitle(next), under: '' };
  return <View>
    <LeatherBand palette={p} style={{ alignItems: 'center', paddingTop: 4, paddingBottom: next ? 44 : 22 }}>
      {started && <View accessible accessibilityRole="progressbar" accessibilityLabel={t('tajweed.progressLabel', { done, total: lessons.length })} style={{ alignSelf: 'stretch', paddingHorizontal: 4, marginBottom: 12 }}><Rail value={done / lessons.length} palette={p} /></View>}
      <Text style={{ color: next ? hideMuted : foil, fontSize: next ? 16 : 26, lineHeight: next ? 26 : 44, fontFamily: next ? undefined : 'ReaderNaskhBold', textAlign: 'center' }}>{words.over}</Text>
      {!!words.title && <Text accessibilityRole="header" style={{ color: foil, fontSize: 32, lineHeight: 56, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{words.title}</Text>}
      {!!words.under && <Text style={{ color: hideMuted, fontSize: 16, lineHeight: 26, textAlign: 'center' }}>{words.under}</Text>}
    </LeatherBand>
    {next && <View style={{ alignItems: 'center', marginTop: -29 }}><ClaspButton label={!started ? t('tajweed.begin') : state.lessons[next.id]?.part ? t('tajweed.resume') : t('tajweed.next')} onPress={() => openLesson(next)} palette={p} /></View>}
  </View>;
}

function LessonLine({ lesson, last, palette: p }: { lesson: Lesson; last: boolean; palette: ReaderPalette }) {
  const { state } = useTajweed();
  const saved = state.lessons[lesson.id], title = lessonTitle(lesson), done = !!saved?.done;
  const detail = done ? t('tajweed.lessonDone') : saved?.part ? t('tajweed.lessonStarted') : t('tajweed.questions', { count: questionsOf(lesson) });
  return <Line leading={<NumberSeal value={lesson.number} on={done} palette={p} />} title={title} detail={detail} label={formatList([t('tajweed.numbered', { number: lesson.number, title }), detail])} role="link" last={last} onPress={() => openLesson(lesson)} palette={p}
    end={done && !!saved.total ? <Text style={{ color: p.ornament, fontSize: 15.5, lineHeight: 24, fontWeight: '600' }}>{t('tajweed.score', { good: saved.good!, total: saved.total })}</Text> : undefined} />;
}

/** The surahs to practise on, two to a line: each a star, gold once it is done, and its name. */
function Surahs({ lessons, palette: p }: { lessons: readonly Lesson[]; palette: ReaderPalette }) {
  const { state } = useTajweed();
  return <View>
    <Text style={{ marginTop: -8, marginBottom: 6, color: p.mutedForeground, fontSize: 15, lineHeight: 24 }}>{t('tajweed.practice.detail')}</Text>
    {pairs(lessons).map((pair, i, all) => <View key={pair[0].id} style={{ flexDirection: 'row', borderColor: sheetLine(p), borderBottomWidth: i === all.length - 1 ? 0 : 1 }}>{pair.map((lesson) => {
      const saved = state.lessons[lesson.id], done = !!saved?.done, title = lessonTitle(lesson), score = done && saved.total ? t('tajweed.score', { good: saved.good!, total: saved.total }) : '';
      return <Pressable key={lesson.id} accessibilityRole="link" accessibilityLabel={formatList([t('tajweed.numbered', { number: lesson.number, title }), ...(done ? [t('tajweed.lessonDone')] : [])])} onPress={() => openLesson(lesson)}
        style={({ pressed }) => ({ flex: 1, minWidth: 0, minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 10, opacity: pressed ? 0.6 : 1 })}>
        <NumberSeal value={lesson.number} on={done} palette={p} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ color: p.foreground, fontSize: 19, lineHeight: 30, fontFamily: 'ReaderNaskhBold' }}>{surahName(lesson.surah!)}</Text>
          {!!score && <Text style={{ color: p.ornament, fontSize: 14.5, lineHeight: 21, fontWeight: '600' }}>{score}</Text>}
        </View>
      </Pressable>;
    })}{pair.length === 1 && <View style={{ flex: 1 }} />}</View>)}
  </View>;
}

/** The days one learns on, and a reminder on them. */
function Days({ palette: p }: { palette: ReaderPalette }) {
  const { state: { days: { weekdays, reminder } }, setDays } = useTajweed();
  const [message, setMessage] = useState('');
  const toggle = async (enabled: boolean) => {
    setMessage('');
    if (enabled) try { await requestTajweedReminders(); } catch (error) {
      setMessage(error instanceof ReminderSetupError && error.issue === 'permission' ? t('tajweed.days.denied') : t('tajweed.days.failed'));
      return;
    }
    setDays({ reminder: { ...reminder, enabled } });
  };
  const time = `${String(reminder.hour).padStart(2, '0')}:${String(reminder.minute).padStart(2, '0')}`;
  return <Section title={t('tajweed.days.title')} palette={p}>
    <Text style={{ marginTop: -8, color: p.mutedForeground, fontSize: 15, lineHeight: 24 }}>{weekdays.length ? t('tajweed.days.detail') : t('tajweed.days.none')}</Text>
    <DayArcade days={weekdays} onChange={(value) => setDays({ weekdays: value })} palette={p} />
    {remindersSupported && <>
      <SwitchLine icon="bell" title={t('tajweed.days.reminder')} detail={t('tajweed.days.reminderDetail')} checked={reminder.enabled} onChange={(on) => void toggle(on)} last palette={p} />
      {reminder.enabled && <PlanDateField label={t('tajweed.days.time')} mode="time" value={time} onChange={(value) => { const [hour, minute] = value.split(':').map(Number); setDays({ reminder: { enabled: true, hour, minute } }); }} />}
    </>}
    {!!message && <Text accessibilityLiveRegion="polite" style={{ color: p.destructive, fontSize: 15, lineHeight: 24 }}>{message}</Text>}
  </Section>;
}
