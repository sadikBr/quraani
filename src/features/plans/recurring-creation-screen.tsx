import { useMemo, useRef, useState } from 'react';
import { Keyboard, ScrollView, View } from 'react-native';
import { KeyboardRoom } from '@/components/keyboard-room';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { useReadingPreferences } from '../quran-reader/state/reading-preferences-provider';
import { Segments } from '../quran-reader/components/ui/reader-chrome';
import { ReaderButton } from '../quran-reader/components/reading/reader-button';
import { type Riwayah } from '../quran-reader/riwayat';
import { usePlans } from './provider';
import { usePlanIndex } from './use-plan-index';
import { createRecurringPlan, nextScheduledDate, RECURRING_PRESETS, recurringMoment, weekdaysLabel, type RecurringPreset } from './recurring';
import { windowLabel } from './reading-window';
import { addDays, dateLabel, localDate, minuteOf } from './dates';
import { formatList, t } from '@/i18n';
import { beforeEndWithin } from './reminder';
import { ReminderFields } from './reminder-fields';
import { PlanField, PlanLoading, PlanNotice } from './components';
import { CreationBar, CreationFooter, c } from './goal-creation-components';
import { PlanDateField } from './plan-date-field';
import { SurahSelectionSheet } from './surah-selection-sheet';
import { WeekdayChips } from './recurring-components';
import type { ReadingWindow } from './types';
import { timeInWindow, useWindowError, WindowFields } from './window-fields';
import { saveWithReminder } from './save-with-reminder';
import { remindersSupported, requestPlanReminders } from './notifications';
import { OnSurface, Setting } from '@/components/craft/surface';
import { CreationHero, SurahsBoard } from './gilded-creation';
import { GoalHero, SurahBoard } from './gilded-page';
import { shortDate } from './presentation';

export function RecurringCreationScreen({ preset }: { preset?: RecurringPreset }) {
  const initial = preset ? RECURRING_PRESETS[preset] : undefined;
  const { palette: p, preferences } = useReadingPreferences();
  const { commit, today } = usePlans();
  const [id] = useState(() => `plan-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`);
  const [riwayah, setRiwayah] = useState<Riwayah>(preferences.riwayah);
  const [surahs, setSurahs] = useState<number[]>(initial ? [...initial.surahs] : []);
  const [days, setDays] = useState<number[]>(initial ? [...initial.weekdays] : [0, 1, 2, 3, 4, 5, 6]);
  const [name, setName] = useState(initial?.name ?? '');
  const [startDate, setStartDate] = useState(localDate);
  const [reminder, setReminder] = useState(false), [beforeEnd, setBeforeEnd] = useState<number>();
  const [time, setTime] = useState(`${String(initial?.hour ?? 20).padStart(2, '0')}:00`);
  const [window, setWindow] = useState<ReadingWindow>();
  const [atStart, setAtStart] = useState(true), windowError = useWindowError(window);
  // The first day it is read on, whose prayer times its window shows.
  const first = days.length ? nextScheduledDate({ weekdays: days, startDate }, startDate) : startDate;
  const before = beforeEndWithin(window, first, beforeEnd);
  const changeWindow = (value: ReadingWindow | undefined) => { setWindow(value); setTime(old => timeInWindow(value, old, first)); };
  const [step, setStep] = useState<0 | 1>(0), [choosing, setChoosing] = useState(false);
  const [busy, setBusy] = useState(false), [message, setMessage] = useState('');
  const saving = useRef(false), scroll = useRef<ScrollView>(null);
  const { index, error, retry } = usePlanIndex(riwayah);
  const fallbackName = surahs.length === 1 && index ? t('recurring.creation.fallbackNameSurah', { surah: index.surahNames[surahs[0]] }) : t('recurring.creation.fallbackName');
  const preview = useMemo(() => {
    if (!index) return {};
    try {
      if (startDate < today) throw new Error(t('goals.errors.startDate'));
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new Error(t('goals.errors.reminderTime'));
      if (windowError) throw new Error(windowError);
      // Made once today's window has closed (or the next day's has opened): it begins with the next day's, so today's is not one missed.
      const moment = recurringMoment({ weekdays: days, startDate, window }, today, minuteOf()), closed = startDate === today && (moment.phase === 'after' || moment.day > today);
      const [hour, minute] = time.split(':').map(Number);
      return { plan: createRecurringPlan({ name: name.trim() || fallbackName, riwayah, surahs, weekdays: days, startDate: closed ? addDays(today, 1) : startDate, ...(window ? { window } : {}), reminder: { enabled: reminder, hour, minute, ...(window && atStart ? { atStart } : {}), ...(before ? { beforeEnd: before } : {}) } }, index, id) };
    } catch (e) { return { error: e instanceof Error ? e.message : t('goals.errors.checkChoices') }; }
  }, [index, startDate, today, time, name, fallbackName, riwayah, surahs, days, window, windowError, atStart, reminder, before, id]);
  const changeStep = (value: 0 | 1) => {
    if (busy || (value === 1 && !preview.plan)) return;
    Keyboard.dismiss(); setStep(value); setMessage(''); scroll.current?.scrollTo({ y: 0, animated: false });
  };
  const save = async () => {
    if (!preview.plan || saving.current) return;
    saving.current = true; setBusy(true); setMessage(''); Keyboard.dismiss();
    try {
      const reminderIssue = await saveWithReminder(preview.plan, plan => commit(items => items.some(p => p.id === id) ? items : [...items, plan]), remindersSupported ? requestPlanReminders : undefined);
      router.replace({ pathname: '/plans/[id]', params: { id, made: '1', ...(reminderIssue ? { reminderIssue } : {}) } });
    } catch (e) { setMessage(e instanceof Error ? e.message : t('goals.errors.saveGoal')); }
    finally { saving.current = false; setBusy(false); }
  };
  const upcoming: string[] = [];
  if (preview.plan) for (let i = 0; i < 3; i++) upcoming.push(nextScheduledDate(preview.plan, i ? addDays(upcoming[i - 1], 1) : preview.plan.startDate));
  const when = window ? `${weekdaysLabel(days)} · ${windowLabel(window)}` : weekdaysLabel(days), manner = surahs.length > 1 ? t('recurring.creation.sessions.several') : t('recurring.creation.sessions.single');
  const yours = <>
    <PlanField label={t('goals.name')} value={name} onChange={setName} placeholder={fallbackName} />
    <ReminderFields label={t('recurring.creation.reminder')} detail={remindersSupported ? t('recurring.creation.reminderDetail') : t('goals.reminder.enableOnPhone')} enabled={reminder} onEnabled={setReminder} time={time} onTime={setTime} beforeEnd={beforeEnd} onBeforeEnd={setBeforeEnd} window={window} day={first} atStart={atStart} onAtStart={setAtStart} />
  </>;
  // The goal's own board opens each step, as it will on the goal's page.
  const gilded = <OnSurface>{step === 0 ? <>
    <SurahsBoard index={index} surahs={surahs} days={days} onDays={setDays} onChoose={() => { Keyboard.dismiss(); setChoosing(true); }} />
    <WeekdayChips days={days} onChange={setDays} />
    <WindowFields window={window} day={first} days={days} usualHour={initial?.hour ?? 20} onChange={changeWindow} />
    <Setting title={t('recurring.creation.what.riwayah')} under palette={p}><Segments palette={p} value={riwayah} onChange={setRiwayah} options={[{ value: 'warsh', label: t('common.riwayah.warsh.name') }, { value: 'hafs', label: t('common.riwayah.hafs.name') }]} /></Setting>
    <PlanDateField label={t('goals.startingFrom')} mode="date" value={startDate} onChange={setStartDate} minimum={today} />
  </> : <>
    <CreationHero><GoalHero board={<SurahBoard index={index} surahs={surahs} name={name || fallbackName} detail={when} days={upcoming.map((date) => ({ state: date === today ? 'today' : 'missed', label: date === today ? t('common.today') : shortDate(date) }))} label={formatList([name || fallbackName, when, ...upcoming.map(dateLabel)])} />}>
      <Text style={{ color: p.mutedForeground, fontSize: 15, lineHeight: 23, textAlign: 'center' }}>{manner}</Text>
    </GoalHero></CreationHero>
    <View style={{ gap: 16 }}>{yours}</View>
  </>}</OnSurface>;
  return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <KeyboardRoom>
      <CreationBar kind="recurring" label={t('goals.types.recurring')} back={{ label: step ? t('recurring.creation.backToSetup') : t('goals.backToGoalTypes'), onPress: () => { if (step) changeStep(0); else router.back(); } }} disabled={busy} />
      <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={c.content}>
        
        {/* Always a native view: blocking touches while saving makes it one, and unblocking
            would flatten it away again, which, with the content changing at the same time,
            crashed Android's renderer (a view inserted while it still had a parent). */}
        <View collapsable={false} pointerEvents={busy ? 'none' : 'auto'} style={{ gap: 24 }}>
          {gilded}
        </View>
        <PlanNotice message={error} retry={retry} />{!index && !error && <PlanLoading />}
      </ScrollView>
      <CreationFooter>
        <PlanNotice message={message || (surahs.length && days.length && preview.error !== windowError ? preview.error : undefined)} />
        {!surahs.length || !days.length ? <Text style={{ color: p.mutedForeground, fontSize: 13, textAlign: 'center' }}>{t('recurring.creation.chooseToContinue')}</Text> : null}
        <ReaderButton palette={p} selected disabled={!preview.plan || busy} onPress={() => step ? void save() : changeStep(1)}>{busy ? t('goals.saving') : step ? t('recurring.creation.create') : t('recurring.creation.reviewSchedule')}</ReaderButton>
      </CreationFooter>
      {choosing && index && <SurahSelectionSheet index={index} selected={surahs} onClose={() => setChoosing(false)} onSave={value => { setSurahs(value); setChoosing(false); }} />}
    </KeyboardRoom>
  </SafeAreaView>;
}
