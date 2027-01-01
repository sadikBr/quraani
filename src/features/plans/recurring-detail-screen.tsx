import { useRef, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { Medallion } from '@/components/craft/marks';
import { Row, RowGroup, Section } from '@/components/craft/page';
import { Badge, IconTile } from '@/components/ui';
import { useReadingPreferences } from '../quran-reader/state/reading-preferences-provider';

import { ReaderButton } from '../quran-reader/components/reading/reader-button';
import { usePlans } from './provider';
import { useGoalBack } from './use-goal-back';
import { usePlanIndex } from './use-plan-index';
import { isRecurringPlan, type ReadingWindow, type RecurringPlan } from './types';
import { assertPlanIndex, nextPortion, recordProgress, setPlanPaused } from './engine';
import { canUndoRecurringProgress, completedOccurrences, nextScheduledDate, occurrenceProgress, recurringMoment, undoRecurringProgress, weekdaysLabel } from './recurring';
import { closingLabel, inWindow, opensOn, windowLabel } from './reading-window';
import { localDate, minuteOf, textMinute } from './dates';
import { shortDate, weekdayDateLabel } from './presentation';
import { Facts, GoalHero, PastLine, SurahBoard } from './gilded-page';
import { RIWAYAT } from '../quran-reader/riwayat';
import { formatList, t } from '@/i18n';
import { DetailAction, DetailScreen, PlanSettingsSheet, d } from './plan-detail-components';
import { Copy, PlanCard, PlanField, PlanLoading, PlanNotice } from './components';
import { beforeEndWithin, reminderLabel } from './reminder';
import { ReminderFields } from './reminder-fields';
import { recentAppointments, WeekdayPicker } from './recurring-components';
import { timeInWindow, useWindowError, WindowFields } from './window-fields';
import { saveWithReminder } from './save-with-reminder';
import { requestPlanReminders, remindersSupported } from './notifications';
import { savedReminderNotice, type ReminderIssue } from './reminder-errors';
import { archiveDeletionDate, restoreArchivedGoal } from './archive';
import { DeleteArchivedGoalDialog } from './archive-components';

const DAYS = ['d0', 'd1', 'd2', 'd3', 'd4', 'd5', 'd6'] as const;

export function RecurringDetail({ plan, initialReminderIssue }: { plan: RecurringPlan; initialReminderIssue?: ReminderIssue }) {
  const { palette: p, update } = useReadingPreferences();
  const { today, minute, commit, reminderError } = usePlans();
  const back = useGoalBack();
  const { index, error, retry } = usePlanIndex(plan.riwayah);
  const [editing, setEditing] = useState(false), [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false), [message, setMessage] = useState(initialReminderIssue ? savedReminderNotice(initialReminderIssue) : '');
  const saving = useRef(false);
  const [name, setName] = useState(plan.name), [days, setDays] = useState(plan.weekdays);
  const [reminder, setReminder] = useState(plan.reminder.enabled), [beforeEnd, setBeforeEnd] = useState(plan.reminder.beforeEnd), [time, setTime] = useState('20:00');
  const [window, setWindow] = useState(plan.window);
  const [atStart, setAtStart] = useState(true), windowError = useWindowError(window);
  const first = nextScheduledDate({ weekdays: days.length ? days : plan.weekdays, startDate: plan.startDate }, today);
  const before = beforeEndWithin(window, first, beforeEnd);
  const changeWindow = (value: ReadingWindow | undefined) => { setWindow(value); setTime(old => timeInWindow(value, old, first)); };
  const [historyLimit, setHistoryLimit] = useState(7);
  const { day, phase } = recurringMoment(plan, today, minute);
  const next = nextPortion(plan, today, minute), progress = occurrenceProgress(plan, day);
  const viewingDate = next?.date ?? day;
  const upcomingProgress = occurrenceProgress(plan, viewingDate);
  let mismatch = '';
  if (index) { try { assertPlanIndex(plan, index); } catch (e) { mismatch = (e as Error).message; } }
  const mutate = async (change: (current: RecurringPlan) => RecurringPlan) => {
    if (saving.current) return false;
    saving.current = true; setBusy(true); setMessage('');
    try { await commit(items => items.map(current => current.id === plan.id && isRecurringPlan(current) ? change(current) : current)); return true; }
    catch (e) { setMessage(e instanceof Error ? e.message : t('recurring.detail.errors.saveChange')); return false; }
    finally { saving.current = false; setBusy(false); }
  };
  const openReading = () => {
    if (!index || !next?.due || mismatch) return;
    const ayah = index.ayahs[next.start];
    update({ riwayah: plan.riwayah });
    router.push({ pathname: '/', params: { surah: String(ayah.surahNumber), ayah: String(ayah.ayahNumber), plan: plan.id, planCycle: String(next.cycle), planSlot: String(next.slot) } });
  };
  const openSettings = () => {
    setName(plan.name); setDays(plan.weekdays); setWindow(plan.window); setReminder(plan.reminder.enabled); setBeforeEnd(plan.reminder.beforeEnd); setAtStart(!plan.window || !!plan.reminder.atStart);
    setTime(`${String(plan.reminder.hour).padStart(2, '0')}:${String(plan.reminder.minute).padStart(2, '0')}`); setMessage(''); setEditing(true);
  };
  const saveSettings = async () => {
    if (saving.current) return;
    if (!name.trim() || name.trim().length > 80 || !days.length || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) { setMessage(t('recurring.detail.errors.settings')); return; }
    if (windowError) { setMessage(windowError); return; }
    if (window && reminder && !atStart && !inWindow(window, textMinute(time), first)) { setMessage(t('recurring.window.reminderOutside', { window: windowLabel(window) })); return; }
    saving.current = true; setBusy(true); setMessage('');
    try {
      const [hour, minute] = time.split(':').map(Number);
      const issue = await saveWithReminder({ ...plan, name: name.trim(), weekdays: days, window, reminder: { enabled: reminder, hour, minute, ...(window && atStart ? { atStart } : {}), ...(before ? { beforeEnd: before } : {}) } }, saved => commit(items => items.map(current =>
        current.id === plan.id && isRecurringPlan(current) ? { ...current, name: saved.name, weekdays: saved.weekdays, window: saved.window, reminder: saved.reminder } : current)), remindersSupported ? requestPlanReminders : undefined);
      if (issue) setMessage(savedReminderNotice(issue));
      setEditing(false);
    } catch (e) { setMessage(e instanceof Error ? e.message : t('goals.errors.saveSettings')); }
    finally { saving.current = false; setBusy(false); }
  };
  const known = index && !mismatch ? index : undefined, begun = !!next && next.start > plan.ranges[next.slot].start;
  const several = known && next && plan.ranges.length > 1 && <View>{plan.ranges.map((range, slot) => <View key={range.surah} style={[d.row, { paddingVertical: 10 }]}>
        <Medallion value={slot + 1} size={30} palette={p} current={upcomingProgress.cursors[slot] === range.end} />
        <Text style={{ color: slot === next.slot ? p.foreground : p.mutedForeground, fontSize: 15, fontWeight: slot === next.slot ? '700' : '400', flex: 1 }}>{known.surahNames[range.surah]}</Text>
        {slot === next.slot && <Badge variant="secondary">{next.start > range.start ? t('recurring.detail.next.continuing') : t('recurring.detail.next.starting')}</Badge>}
      </View>)}</View>;
  const finish = next?.due && <DetailAction icon="check" label={t('recurring.detail.next.finishSurah')} disabled={busy} onPress={() => void mutate(current => recordProgress(current, { cycle: next.cycle, slot: next.slot, to: next.end }, localDate(), minuteOf()))} />;
  const undo = canUndoRecurringProgress(plan, localDate(), minuteOf()) && <DetailAction icon="undo" label={t('recurring.detail.undo')} disabled={busy} onPress={() => void mutate(current => undoRecurringProgress(current, localDate(), minuteOf()))} />;
  // The last appointments: by their weekday for a daily reading, by their date for one that falls on some days.
  const recent = recentAppointments(plan, day, 7, phase !== 'after');
  const when = [weekdaysLabel(plan.weekdays), ...(plan.window ? [windowLabel(plan.window)] : [])].join(' · ');
  const hero = <GoalHero board={<SurahBoard index={known} surahs={plan.ranges.map(range => range.surah)} name={plan.name} detail={when}
      days={recent.map(({ date, state }) => ({ state, label: date === today ? t('common.today') : plan.weekdays.length === 7 ? t(`prayers.week.days.${DAYS[new Date(`${date}T12:00:00Z`).getUTCDay()]}`) : shortDate(date) }))}
      label={formatList([plan.name, when, t('recurring.detail.completedSinceStart', { count: completedOccurrences(plan) })])} />}
    action={known && next?.due ? { title: begun ? t('goals.continueReading') : t('goals.startReading'), onPress: openReading, disabled: busy } : undefined}
    today={plan.status === 'active' && next ? progress.done ? { title: t('recurring.card.status.done'), detail: t('recurring.card.status.upcoming', { date: shortDate(next.date) }), done: true }
      : { title: next.due ? t('recurring.detail.title.dueToday') : t('recurring.detail.next.upcoming'), detail: next.due ? plan.window ? t('recurring.card.status.openUntil', { to: closingLabel(plan.window, next.date, today) }) : t('recurring.detail.completedSinceStart', { count: completedOccurrences(plan) }) : plan.window && opensOn(plan.window, next.date) === today ? t('recurring.card.status.laterToday', { window: windowLabel(plan.window) }) : weekdayDateLabel(next.date) } : undefined}>
    {known && finish}
    {undo}
    {!!several && <View style={{ alignSelf: 'stretch' }}>{several}</View>}
  </GoalHero>;
  return <DetailScreen plan={plan} onBack={back} onSettings={openSettings} hero={hero}>
    <PlanNotice message={message || mismatch || error} retry={error ? retry : undefined} /><PlanNotice message={reminderError} />
    
    {!index && !error && <PlanLoading />}
    
    {plan.status !== 'active' && <PlanCard>
      <View style={[d.row, { gap: 12 }]}><IconTile name={plan.status === 'paused' ? 'pause' : 'archive'} /><View style={d.grow}><Copy title>{plan.status === 'paused' ? t('recurring.detail.paused.title') : t('goals.archived.title')}</Copy></View></View>
      <Copy muted>{plan.status === 'paused' ? t('recurring.detail.paused.body') : archiveDeletionDate(plan) ? t('recurring.detail.archived.deletionOn', { date: shortDate(archiveDeletionDate(plan)!) }) : t('recurring.detail.archived.deletionLater')}</Copy>
      <DetailAction primary label={plan.status === 'paused' ? t('goals.actions.resume') : t('goals.actions.restore')} disabled={busy} onPress={() => void mutate(current => current.status === 'paused' ? setPlanPaused(current, false, localDate()) : restoreArchivedGoal(current))} />
      {plan.status === 'archived' && <DetailAction destructive icon="trash" label={t('goals.actions.delete')} onPress={() => setDeleting(true)} />}
    </PlanCard>}
    
    <Section title={t('recurring.detail.history.title')} palette={p}>
      {plan.occurrences.length ? <View style={{ gap: 6 }}><RowGroup palette={p}>{[...plan.occurrences].reverse().slice(0, historyLimit).map(occurrence => {
        const state = occurrenceProgress(plan, occurrence.date);
        return <PastLine key={occurrence.date} title={weekdayDateLabel(occurrence.date)} detail={state.done ? t('recurring.detail.history.completed') : t('recurring.detail.history.partial', { completed: state.completed, count: plan.ranges.length })} />;
      })}</RowGroup>{plan.occurrences.length > historyLimit && <DetailAction label={t('recurring.detail.history.older')} onPress={() => setHistoryLimit(limit => limit + 14)} />}</View>
        : <Text style={{ color: p.mutedForeground, fontSize: 14 }}>{t('recurring.detail.history.empty')}</Text>}
    </Section>
    <Section title={t('plans.detail.settings')} palette={p}>
      <Facts onEdit={openSettings} items={[
        { title: t('plans.detail.facts.days'), value: weekdaysLabel(plan.weekdays) },
        ...(plan.window ? [{ title: t('plans.detail.facts.time'), value: windowLabel(plan.window) }] : []),
        { title: t('plans.detail.facts.reminder'), value: reminderLabel(plan) },
        { title: t('plans.detail.facts.riwayah'), value: RIWAYAT[plan.riwayah].label, fixed: true },
      ]} />
    </Section>
    {editing && <PlanSettingsSheet onClose={() => { if (!busy) setEditing(false); }}>
      <PlanNotice message={message} />
      <PlanField label={t('goals.name')} value={name} onChange={setName} />
      <View style={{ gap: 10 }}><Text style={{ color: p.foreground, fontSize: 14, fontWeight: '600' }}>{t('recurring.detail.settings.days')}</Text><WeekdayPicker days={days} onChange={setDays} /><Copy muted>{t('recurring.detail.settings.daysNote')}</Copy></View>
      <WindowFields window={window} day={first} days={days} usualHour={plan.reminder.hour} onChange={changeWindow} />
      <ReminderFields label={t('recurring.detail.settings.reminder')} detail={remindersSupported ? t('recurring.detail.settings.reminderDetail') : t('goals.reminder.changeOnPhone')} enabled={reminder} onEnabled={setReminder} time={time} onTime={setTime} beforeEnd={beforeEnd} onBeforeEnd={setBeforeEnd} window={window} day={first} atStart={atStart} onAtStart={setAtStart} />
      <ReaderButton palette={p} selected disabled={busy || !days.length} onPress={() => void saveSettings()}>{t('goals.actions.saveSettings')}</ReaderButton>
      <RowGroup palette={p}>
        {plan.status !== 'archived' && <Row icon={plan.status === 'paused' ? 'play' : 'pause'} palette={p} chevron={false} disabled={busy} title={plan.status === 'paused' ? t('goals.actions.resume') : t('goals.actions.pause')}
          onPress={() => void mutate(current => setPlanPaused(current, current.status === 'active', localDate())).then(saved => { if (saved) setEditing(false); })} />}
        <Row icon={plan.status === 'archived' ? 'restore' : 'archive'} palette={p} chevron={false} disabled={busy} title={plan.status === 'archived' ? t('goals.actions.restore') : t('goals.actions.archive')} detail={t('recurring.detail.settings.archiveNote')}
          onPress={() => void mutate(current => current.status === 'archived' ? restoreArchivedGoal(current) : { ...current, status: 'archived' }).then(saved => { if (saved) setEditing(false); })} />
      </RowGroup>
    </PlanSettingsSheet>}
    {deleting && <DeleteArchivedGoalDialog plan={plan} onClose={() => setDeleting(false)} onDeleted={back} />}
  </DetailScreen>;
}
