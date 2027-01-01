import { useState } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { page, PageBar, Section } from '@/components/craft/page';
import { ClaspButton } from '@/components/gilding/boards';
import { Line, Under, WordButton } from '@/components/gilding/lines';
import { MONTH, MonthRing } from '@/components/gilding/pieces';
import { Alert, SwitchMark } from '@/components/ui';
import { ReminderSetupError } from '@/features/plans/reminder-errors';
import { PlanDateField } from '@/features/plans/plan-date-field';
import { hijriDate } from '@/features/prayers/times';
import { gild } from '@/features/quran-reader/gilding';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { formatList, t } from '@/i18n';
import { FastingCalendar } from './calendar';
import { closedDay, comingFasts, FASTS, hijriMonth } from './days';
import { fastedOn } from './log';
import { hijriMonthName, weekdayName, whyFast } from './labels';
import { remindersSupported, requestFastingReminders } from './notifications';
import { OwedDays } from './owed';
import { useFasting } from './provider';

const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

/**
 * «صيام التطوع»: the next day to fast hanging from the head of the page, this Hijri month as a ring
 * with its days fasted in gold, and on the day itself the clasp that marks it; then the month as a
 * calendar, where any day past is marked; the days of Ramadan still to make up; and which days are
 * fasted, with the reminder the evening before. Before any are chosen, the choice comes first.
 */
export function FastingScreen() {
  const { palette: p } = useReadingPreferences();
  const { state, error, ready } = useFasting();
  const chosen = state.chosen.fasts.length > 0;
  return <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar flush title={t('fasting.title')} back={{ label: t('common.back'), onPress: () => router.canGoBack() ? router.back() : router.replace('/home') }} palette={p} />
    {ready && <ScrollView showsVerticalScrollIndicator={false}>
      <NextFast />
      <View style={[page.content, { paddingTop: 16, gap: 30 }]}>
        {error && <Alert variant="destructive" palette={p}>{t('fasting.storageError')}</Alert>}
        {!chosen && <Choices />}
        <FastingCalendar />
        <OwedDays />
        {chosen && <Choices />}
        <Reminder />
        <View style={{ alignItems: 'center', gap: 2 }}>
          <Under palette={p}>{t('fasting.note')}</Under>
          <WordButton icon="calendar" onPress={() => router.push('/prayer-settings')} palette={p}>{t('fasting.noteAction')}</WordButton>
        </View>
      </View>
    </ScrollView>}
  </SafeAreaView>;
}

/** The next day to fast, of those chosen (of all of them while none is), in the ring of the month. */
function NextFast() {
  const { palette: p } = useReadingPreferences(), { foil, hide, hideMuted } = gild(p);
  const { state, today, offset, mark } = useFasting();
  const width = Math.min(useWindowDimensions().width, 460), k = width / MONTH.width;
  const month = hijriMonth(today, offset), fasted = month.days.map((day) => !!fastedOn(state, day));
  const next = comingFasts(today, state.chosen.fasts.length ? state.chosen.fasts : FASTS, offset)[0];
  if (!next) return null;
  const name = weekdayName(next.day), until = daysBetween(today, next.day), on = until === 0;
  const when = on ? hijriDate(next.day, offset) : undefined, date = when ? t('fasting.calendar.date', { day: when.day, month: hijriMonthName(when.month) }) : t('fasting.when', { count: until });
  const head = t(on ? 'fasting.row.today' : 'fasting.next'), done = !!fastedOn(state, today), open = on && !done && !closedDay(today, offset);
  return <View style={{ alignItems: 'center' }}>
    <View accessible accessibilityRole="header" accessibilityLabel={formatList([head, name, date, whyFast(next, offset)])}>
      <MonthRing width={width} toward={month.days.filter((day) => day <= today).length / month.days.length} days={fasted} palette={p}>
        <Text numberOfLines={1} style={{ color: hideMuted, fontSize: 15, lineHeight: 22 }}>{head}</Text>
        <Text numberOfLines={1} style={[s.gilded, { color: foil, fontSize: 31 * k, lineHeight: 48 * k }]}>{name}</Text>
        <Text numberOfLines={1} style={{ color: hide, fontSize: 16, lineHeight: 24, fontWeight: '600' }}>{date}</Text>
      </MonthRing>
    </View>
    {open && <View style={{ marginTop: (MONTH.foot - MONTH.height) * k - 18 }}><ClaspButton label={t('fasting.mark')} onPress={() => mark(today, 'own')} palette={p} /></View>}
    <View style={{ paddingHorizontal: 24, paddingTop: 10, alignItems: 'center' }}>
      <Text accessibilityLiveRegion="polite" style={{ color: p.foreground, fontSize: 18, lineHeight: 30, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{on && done ? t('fasting.marked') : whyFast(next, offset)}</Text>
      {on && done && <WordButton icon="undo" onPress={() => mark(today, 'none')} palette={p}>{t('fasting.undo')}</WordButton>}
    </View>
  </View>;
}

/** Which days are fasted: each kind with the hadith about it. */
function Choices() {
  const { palette: p } = useReadingPreferences();
  const { state: { chosen }, choose } = useFasting();
  return <Section title={t('fasting.choose.title')} palette={p} style={{ gap: 0 }}>
    <Text style={{ color: p.mutedForeground, fontSize: 14.5, lineHeight: 23 }}>{t('fasting.choose.detail')}</Text>
    {FASTS.map((fast, i) => {
      const on = chosen.fasts.includes(fast), name = t(`fasting.choose.${fast}.name`), detail = t(`fasting.choose.${fast}.detail`);
      return <Line key={fast} role="switch" checked={on} title={name} detail={detail} lines={6} label={formatList([name, detail])} end={<SwitchMark checked={on} palette={p} />} last={i === FASTS.length - 1} onPress={() => choose(fast, !on)} palette={p} />;
    })}
  </Section>;
}

const clock = (hour: number, minute: number) => `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
/** The reminder on the evening before each day chosen. */
function Reminder() {
  const { palette: p } = useReadingPreferences();
  const { state: { reminder, chosen }, setReminder } = useFasting();
  const [message, setMessage] = useState('');
  const { enabled, hour, minute } = reminder, none = !chosen.fasts.length;
  const toggle = async () => {
    setMessage('');
    if (!enabled) {
      try { await requestFastingReminders(); } catch (error) { setMessage(error instanceof ReminderSetupError ? error.message : t('adhkar.reminders.unavailable')); return; }
    }
    setReminder({ enabled: !enabled, hour, minute });
  };
  return <View style={{ gap: 10 }}>
    <Line role="switch" checked={enabled} title={t('fasting.reminder.title')} detail={none ? t('fasting.reminder.chooseFirst') : remindersSupported ? t('fasting.reminder.detail') : t('fasting.reminder.phoneOnly')} disabled={none || !remindersSupported}
      end={<SwitchMark checked={enabled && !none} palette={p} />} last onPress={() => void toggle()} palette={p} />
    {enabled && !none && remindersSupported && <PlanDateField label={t('fasting.reminder.time')} mode="time" value={clock(hour, minute)}
      onChange={(value) => { const [h, m] = value.split(':').map(Number); setReminder({ enabled, hour: h, minute: m }); }} />}
    {!!message && <Alert variant="destructive" palette={p}>{message}</Alert>}
  </View>;
}

const s = StyleSheet.create({
  gilded: { fontFamily: 'ReaderNaskhBold', textAlign: 'center', textShadowColor: '#00000088', textShadowOffset: { width: 0, height: 1.5 }, textShadowRadius: 2 },
});
