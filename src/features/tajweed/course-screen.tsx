import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { PageBar, Section } from '@/components/craft/page';
import { ClaspButton, LeatherBand } from '@/components/gilding/boards';
import { Line } from '@/components/gilding/lines';
import { Rail } from '@/components/gilding/pieces';
import { IconSeal } from '@/components/gilding/sheet';
import { DayArcade } from '@/features/halaqat/form-parts';
import { PlanDateField } from '@/features/plans/plan-date-field';
import { ReminderSetupError } from '@/features/plans/reminder-errors';
import { SwitchLine } from '@/features/quran-reader/components/reading/settings-ui';
import { readerLayout } from '@/features/quran-reader/design';
import { gild } from '@/features/quran-reader/gilding';
import { RIWAYAT } from '@/features/quran-reader/riwayat';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { t } from '@/i18n';
import { Contents, openSection, sectionTitle } from './contents';
import { lessonTitle } from './lessons';
import { remindersSupported, requestTajweedReminders } from './notifications';
import { begun, EVERY_DAY, nextPlace, readSoFar, type Place } from './progress';
import { useTajweed } from './provider';
import { openTest } from './test-screen';

/** «تعلّم التجويد»: where one stopped on the leather, a test to take when one likes, then the contents, the days one learns on, and what the course was made from. */
export function CourseScreen() {
  const { palette: p, preferences: { riwayah } } = useReadingPreferences();
  const { state, lessons, ready } = useTajweed();
  const next = nextPlace(state, lessons), { result } = state;
  return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar open title={t('tajweed.title')} palette={p} back={{ label: t('tajweed.back'), onPress: () => router.canGoBack() ? router.back() : router.replace('/') }} />
    <ScrollView showsVerticalScrollIndicator={false}>
      <Next next={next} palette={p} />
      <View style={{ width: '100%', maxWidth: readerLayout.maxWidth, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 12, paddingBottom: 36, gap: 24 }}>
        <Line leading={<IconSeal icon="done" on={!!result && result.good === result.total} palette={p} />} title={t('tajweed.test.title')} detail={result ? t('tajweed.test.last', { good: result.good, total: result.total }) : t('tajweed.test.detail')} role="link" onPress={() => openTest()} palette={p} />
        <Line leading={<IconSeal icon="scroll" palette={p} />} title={t('mutun.title')} detail={t('mutun.link')} role="link" onPress={() => router.push('/mutun')} palette={p} />
        {ready && <Contents at={begun(state) ? next : undefined} onOpen={(place) => openSection(place)} palette={p} />}
        {begun(state) && <Days palette={p} />}
        <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 24 }}>{`${t('tajweed.riwayah', { riwayah: RIWAYAT[riwayah].label })} ${t('tajweed.notice')}`}</Text>
      </View>
    </ScrollView>
  </SafeAreaView>;
}

/** The section to read next, on the leather, with the way into it; how much was read over it. */
function Next({ next, palette: p }: { next?: Place; palette: ReaderPalette }) {
  const { state, lessons } = useTajweed();
  const { hideMuted, foil } = gild(p);
  const started = begun(state), { done, total } = readSoFar(state, lessons), centred = { textAlign: 'center' } as const;
  return <View>
    <LeatherBand palette={p} style={{ alignItems: 'center', paddingTop: 4, paddingBottom: next ? 44 : 22 }}>
      {started && <View accessible accessibilityRole="progressbar" accessibilityLabel={t('tajweed.progressLabel', { done, total })} style={{ alignSelf: 'stretch', paddingHorizontal: 4, marginBottom: 12 }}><Rail value={done / total} palette={p} /></View>}
      {next && <Text style={[centred, { color: hideMuted, fontSize: 16, lineHeight: 26 }]}>{started ? lessonTitle(next.lesson) : t('tajweed.intro')}</Text>}
      <Text accessibilityRole="header" style={[centred, { color: foil, fontSize: next ? 30 : 26, lineHeight: next ? 52 : 44, fontFamily: 'ReaderNaskhBold' }]}>{next ? sectionTitle(next) : t('tajweed.allRead')}</Text>
      {!next && <Text style={[centred, { color: hideMuted, fontSize: 16, lineHeight: 26 }]}>{t('tajweed.allReadDetail')}</Text>}
    </LeatherBand>
    {next && <View style={{ alignItems: 'center', marginTop: -29 }}><ClaspButton label={t(started ? 'tajweed.resume' : 'tajweed.begin')} onPress={() => openSection(next)} palette={p} /></View>}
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
    // A reminder needs days to come on.
    setDays({ reminder: { ...reminder, enabled }, ...(enabled && !weekdays.length ? { weekdays: EVERY_DAY } : {}) });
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
