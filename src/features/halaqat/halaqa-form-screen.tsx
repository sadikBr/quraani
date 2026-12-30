import { useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { PageBar, Row, RowGroup, Section, page } from '@/components/craft/page';
import { OpenPage } from '@/components/craft/surface';
import { SheetFoot } from '@/components/gilding/sheet';
import { Alert, Button, Chip } from '@/components/ui';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { Segments } from '@/features/quran-reader/components/ui/reader-chrome';
import type { Riwayah } from '@/features/quran-reader/riwayat';
import { usePlans } from '@/features/plans/provider';
import { SwitchRow } from '@/features/plans/components';
import { weekdaysLabel } from '@/features/plans/recurring';
import { t } from '@/i18n';
import { useHalaqat, useMembership } from './provider';
import { arrivalOf, clockText, NAME_LIMIT, newId, type Clock, type ReminderLead } from './model';
import { HalaqaReminderError, remindersSupported, requestHalaqaReminders } from './notifications';
import { ConfirmDialog } from './confirm-dialog';
import { halaqaFacts, pastHalaqa } from './shared';
import { DayArcade, LeadTrack, NameBoard } from './form-parts';
import { Under, WordButton } from '@/components/gilding/lines';
import { EMPTY_CIRCLE, seatsOf } from './ring';
import { TimeField } from './time-field';

const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];

/**
 * Making a halaqa, or changing one (`?id=`): its name in its circle on its board (how it reads so
 * far under it), its riwayah, its days as seven stars, and the time it meets and
 * when its reminder comes, on a thread running up to the session.
 */
export function HalaqaFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { palette: p, preferences } = useReadingPreferences();
  const { state, change } = useHalaqat();
  const { roleOf, leave } = useMembership();
  const { today } = usePlans();
  const existing = state.halaqat.find((h) => h.id === id);
  const [name, setName] = useState(existing?.name ?? '');
  const [riwayah, setRiwayah] = useState<Riwayah>(existing?.riwayah ?? preferences.riwayah);
  const [days, setDays] = useState<number[]>(existing?.weekdays ?? []);
  const [deleting, setDeleting] = useState(false);
  const [time, setTime] = useState<Clock | undefined>(existing?.time);
  const [lead, setLead] = useState<ReminderLead | undefined>(existing?.reminder?.before);
  const [message, setMessage] = useState('');
  const [leaving, setLeaving] = useState(false);
  const [leaveFailed, setLeaveFailed] = useState(false);
  // Only its owner deletes a halaqa; a co-teacher leaves it.
  const owner = !existing || roleOf(existing.id) === 'owner';
  // A reminder is asked for notifications when it is turned on.
  const remind = async (on: boolean) => {
    setMessage('');
    if (!on) { setLead(undefined); return; }
    try { await requestHalaqaReminders(); } catch (error) {
      setMessage(error instanceof HalaqaReminderError ? error.message : t('halaqat.reminders.unavailable'));
      return;
    }
    setLead(60);
  };
  // The riwayah counts the halaqa's ayahs: it is fixed once a portion is recorded by it.
  const locked = !!existing && (existing.sessions.length > 0 || existing.students.some((s) => s.known.length || s.first));
  const valid = !!name.trim() && name.trim().length <= NAME_LIMIT;
  const save = () => {
    if (!valid) return;
    Keyboard.dismiss();
    const halaqaId = existing?.id ?? newId('halaqa');
    change({ type: 'saveHalaqa', halaqa: { id: halaqaId, name: name.trim(), riwayah, weekdays: [...days].sort((a, b) => a - b),
      ...(time ? { time } : {}), ...(time && lead !== undefined ? { reminder: { before: lead } } : {}), createdOn: existing?.createdOn ?? today } });
    if (existing) router.back();
    else router.replace({ pathname: '/halaqat/[id]', params: { id: halaqaId } });
  };
  const back = { label: t('common.back'), onPress: () => router.back() };
  return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <PageBar title={existing ? t('halaqat.form.editTitle') : t('halaqat.form.newTitle')} back={back} palette={p} flush />
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 32 }}>
        <NameBoard value={name} onChange={setName} seats={existing ? seatsOf(existing, undefined) : EMPTY_CIRCLE} palette={p} />
        <OpenPage palette={p}><View style={[page.content, { paddingTop: 0, gap: 26 }]}>
        <Under palette={p}>{halaqaFacts({ riwayah, weekdays: days, time })}</Under>
        <Section title={t('halaqat.form.riwayah')} palette={p}>
          {locked ? <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 21 }}>{t('halaqat.form.riwayahLocked')}</Text>
            : <Segments palette={p} value={riwayah} onChange={setRiwayah} options={[{ value: 'warsh', label: t('common.riwayah.warsh.name') }, { value: 'hafs', label: t('common.riwayah.hafs.name') }]} />}
        </Section>
        <Section title={t('halaqat.form.days')} palette={p}
          action={<Chip palette={p} label={t('common.weekdays.everyDay')} selected={days.length === 7} onPress={() => setDays(days.length === 7 ? [] : EVERY_DAY)} />}>
          <DayArcade days={days} onChange={setDays} palette={p} />
          <Text accessibilityLiveRegion="polite" style={{ color: days.length ? p.foreground : p.mutedForeground, fontSize: 14, fontWeight: '600', textAlign: 'center' }}>
            {days.length ? weekdaysLabel(days) : t('halaqat.list.noDays')}
          </Text>
          <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 22, textAlign: 'center', marginTop: -6 }}>{t('halaqat.form.daysHint')}</Text>
        </Section>
        <Section title={t('halaqat.reminders.title')} palette={p}>
          <RowGroup palette={p}>
            <Row key="time" icon="clock" palette={p} title={t('halaqat.reminders.time')} detail={time ? undefined : t('halaqat.form.noTime')}
              trailing={time ? <View style={s.time}>
                <TimeField label={t('halaqat.reminders.time')} value={clockText(time)} onChange={(value) => { const [hour, minute] = value.split(':').map(Number); setTime({ hour, minute }); }} />
                <Button size="sm" variant="ghost" icon="close" palette={p} label={t('halaqat.form.clearTime')} onPress={() => { setTime(undefined); setLead(undefined); }} />
              </View> : <Button size="sm" variant="outline" icon="plus" palette={p} onPress={() => setTime({ hour: 17, minute: 0 })}>{t('halaqat.form.setTime')}</Button>} />
            {time && <SwitchRow key="remind" icon="bell" label={t('halaqat.reminders.remind')} detail={remindersSupported ? t('halaqat.reminders.remindDetail') : t('halaqat.reminders.phoneOnly')}
              checked={lead !== undefined} disabled={!remindersSupported} onChange={(on) => void remind(on)} />}
            {time && lead !== undefined && <View key="lead" style={s.lead}>
              <Text style={{ color: p.mutedForeground, fontSize: 13, fontWeight: '600' }}>{t('halaqat.reminders.lead')}</Text>
              <LeadTrack value={lead} onChange={setLead} palette={p} />
              <Text style={{ color: days.length ? p.foreground : p.warning, fontSize: 13, lineHeight: 21, textAlign: 'center' }}>
                {days.length ? t('halaqat.reminders.arrives', { time: clockText(arrivalOf(time, lead)) }) : t('halaqat.reminders.needsDays')}
              </Text>
            </View>}
          </RowGroup>
          {!!message && <Alert variant="destructive" palette={p}>{message}</Alert>}
        </Section>
        {existing && owner && <WordButton icon="trash" tone={p.destructive} palette={p} onPress={() => setDeleting(true)}>{t('halaqat.form.delete')}</WordButton>}
        {existing && !owner && <View style={{ gap: 8 }}>
          <WordButton icon="log-out" tone={p.destructive} palette={p} onPress={() => { setLeaveFailed(false); setLeaving(true); }}>{t('halaqat.sharing.leave')}</WordButton>
          {leaveFailed && <Alert variant="destructive" palette={p}>{t('halaqat.sharing.leaveFailed')}</Alert>}
        </View>}
        </View></OpenPage>
      </ScrollView>
      <SheetFoot words={valid ? undefined : t('halaqat.form.nameNeeded')} disabled={!valid} onPress={save} label={existing ? t('halaqat.form.saveChanges') : t('halaqat.form.create')} palette={p} />
    </KeyboardAvoidingView>
    {deleting && existing && <ConfirmDialog title={t('halaqat.form.deleteConfirmTitle')} body={t('halaqat.form.deleteConfirmBody', { name: existing.name })}
      confirm={t('halaqat.form.delete')} onClose={() => setDeleting(false)}
      onConfirm={() => { setDeleting(false); change({ type: 'deleteHalaqa', halaqa: existing.id }); router.dismiss(2); }} />}
    {leaving && existing && <ConfirmDialog icon="log-out" title={t('halaqat.sharing.leaveTitle')} body={t('halaqat.sharing.leaveTeacherBody', { name: existing.name })}
      confirm={t('halaqat.sharing.leave')} onClose={() => setLeaving(false)}
      onConfirm={() => { setLeaving(false); leave(existing.id).then(() => pastHalaqa(2), () => setLeaveFailed(true)); }} />}
  </SafeAreaView>;
}

const s = StyleSheet.create({
  time: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  lead: { paddingHorizontal: 14, paddingTop: 4, paddingBottom: 16, gap: 10 },
});
