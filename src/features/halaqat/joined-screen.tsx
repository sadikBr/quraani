import { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArabicText as Text } from '@/components/arabic-text';
import { PageBar, RowGroup, Section, page } from '@/components/craft/page';
import { OpenPage } from '@/components/craft/surface';
import { sheetLine } from '@/components/gilding/sheet';
import { Alert, Button } from '@/components/ui';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { IconButton } from '@/features/quran-reader/components/ui/reader-chrome';
import { usePlans } from '@/features/plans/provider';
import { weekdayDateLabel } from '@/features/plans/presentation';
import { SwitchRow } from '@/features/plans/components';
import { PersonPhoto } from '@/features/account/avatar';
import { initialOf } from '@/features/account/profile';
import { formatList, t } from '@/i18n';
import { JoinedBoard } from './board';
import { ConfirmDialog } from './confirm-dialog';
import { arrivalOf, clockText, currentAssignment, nextMeeting } from './model';
import { LeadTrack } from './form-parts';
import { HalaqaReminderError, remindersSupported, requestHalaqaReminders } from './notifications';
import { photoOf, type JoinedHalaqa } from './membership';
import { useMembership } from './provider';
import { LawhBoard } from './lawh';
import { Under, WordButton } from '@/components/gilding/lines';
import { Scoreboard } from './scoreboard';
import { KhatmaCard } from './khatma-card';
import { backOrHalaqat, halaqaFacts, useHalaqaIndex } from './shared';
import { StudentRecord } from './student-screen';

/**
 * A halaqa as one of its members sees it, from their own phone: its board (its circle with their
 * own seat in gold and their points this month in the middle, who supervises it, when it meets),
 * their lawh, everyone's points, and their own record. Nothing here changes it: its teachers do.
 */
export function JoinedHalaqaScreen({ joined }: { joined: JoinedHalaqa }) {
  const { palette: p } = useReadingPreferences();
  const { today } = usePlans();
  const { membership, refresh, leave } = useMembership();
  const { index, shape, error, retry } = useHalaqaIndex(joined.halaqa.riwayah);
  const [leaving, setLeaving] = useState(false);
  const [leaveFailed, setLeaveFailed] = useState(false);
  const { halaqa } = joined;
  const student = halaqa.students[0];
  const assigned = currentAssignment(halaqa, student);
  const meets = nextMeeting(halaqa, today);
  const teachers = joined.teachers.filter((x) => x.name);
  const when = meets === today ? t('halaqat.list.meetsToday') : meets ? t('halaqat.list.nextMeeting', { date: weekdayDateLabel(meets) }) : t('halaqat.list.noDays');
  return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar title={halaqa.name} back={{ label: t('common.back'), onPress: backOrHalaqat }} palette={p} flush
      actions={membership.refreshing ? <ActivityIndicator color={p.mutedForeground} /> : <IconButton name="sync" label={t('halaqat.sharing.refresh')} palette={p} onPress={() => void refresh()} />} />
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
      <JoinedBoard joined={joined} />
      <OpenPage palette={p}><View style={[page.content, { paddingTop: 0, gap: 26 }]}>
        <View style={{ alignItems: 'center', gap: 6 }}>
          <Text style={{ color: meets === today ? p.ornament : p.foreground, fontSize: 19, lineHeight: 31, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{when}</Text>
          <Under palette={p}>{halaqaFacts(halaqa)}</Under>
          {teachers.length > 0 && <View style={s.teachers}>
            <View style={{ flexDirection: 'row' }}>{teachers.slice(0, 3).map((x, i) => <View key={i} style={{ borderRadius: 16, backgroundColor: p.background, marginStart: i ? -10 : 0 }}>
              <PersonPhoto size={30} photo={photoOf(membership, x.avatar)} cacheKey={x.avatar} initial={initialOf(x.name, t('halaqat.sharing.noInitial'))} palette={p} />
            </View>)}</View>
            <Text style={{ flexShrink: 1, color: p.mutedForeground, fontSize: 14.5, lineHeight: 22 }}>{t('halaqat.list.taughtBy', { name: formatList(teachers.map((x) => x.name)) })}</Text>
          </View>}
        </View>
        {membership.problem && <Alert icon="cloud-alert" palette={p}>{t('halaqat.sharing.offline')}</Alert>}
        {error ? <Alert variant="destructive" palette={p} action={<Button variant="outline" size="sm" palette={p} icon="restore" onPress={retry}>{t('common.retry')}</Button>}>{error}</Alert>
          : !index || !shape ? <ActivityIndicator color={p.mutedForeground} style={{ marginVertical: 24 }} /> : <Section title={t('halaqat.sharing.myLawh')} palette={p}>
            <LawhBoard index={index} shape={shape} lines={[
              { title: t('halaqat.lawh.new'), portion: assigned.new, emptyText: t('halaqat.sharing.noNew') },
              ...(assigned.revision ? [{ title: t('halaqat.lawh.revision'), portion: assigned.revision, emptyText: t('halaqat.sharing.noRevision') }] : []),
            ]} />
          </Section>}
        <KhatmaCard halaqa={halaqa.id} />
        {joined.roster.length > 0 && <Section title={t('halaqat.sharing.board')} palette={p}>
          <Scoreboard palette={p} rows={joined.roster.map((r) => ({ key: r.student, name: r.name, photo: photoOf(membership, r.avatar), cacheKey: r.avatar, total: r.total, recent: r.recent, me: r.me }))} />
        </Section>}
        {index && shape && <StudentRecord halaqa={halaqa} student={student} index={index} shape={shape} self />}
        <View style={{ borderTopWidth: 1, borderColor: sheetLine(p), paddingTop: 8 }}><MemberReminderCard halaqa={halaqa} /></View>
        <WordButton icon="log-out" tone={p.destructive} palette={p} onPress={() => { setLeaveFailed(false); setLeaving(true); }}>{t('halaqat.sharing.leave')}</WordButton>
        {leaveFailed && <Alert variant="destructive" palette={p}>{t('halaqat.sharing.leaveFailed')}</Alert>}
      </View></OpenPage>
    </ScrollView>
    {leaving && <ConfirmDialog icon="log-out" title={t('halaqat.sharing.leaveTitle')} body={t('halaqat.sharing.leaveMemberBody', { name: halaqa.name })}
      confirm={t('halaqat.sharing.leave')} onClose={() => setLeaving(false)}
      onConfirm={() => { setLeaving(false); leave(halaqa.id).then(backOrHalaqat, () => setLeaveFailed(true)); }} />}
  </SafeAreaView>;
}

/**
 * A member's own reminder before the halaqa's sessions, on this phone: off, or when it comes, on
 * the thread running up to the session. It needs the halaqa's days and time, which its
 * supervisors set.
 */
function MemberReminderCard({ halaqa }: { halaqa: JoinedHalaqa['halaqa'] }) {
  const { palette: p } = useReadingPreferences();
  const { reminderOf, setReminder } = useMembership();
  const [message, setMessage] = useState('');
  const lead = reminderOf(halaqa.id);
  const { time } = halaqa;
  const turn = async (on: boolean) => {
    setMessage('');
    if (!on) { await setReminder(halaqa.id, undefined); return; }
    try { await requestHalaqaReminders(); } catch (e) {
      setMessage(e instanceof HalaqaReminderError ? e.message : t('halaqat.reminders.unavailable'));
      return;
    }
    // As its supervisor reminds themselves, to begin with.
    await setReminder(halaqa.id, halaqa.reminder?.before ?? 60);
  };
  const detail = !time ? t('halaqat.sharing.reminderNoTime') : !remindersSupported ? t('halaqat.reminders.phoneOnly') : t('halaqat.sharing.reminderDetail');
  return <View style={{ gap: 8 }}>
    <RowGroup palette={p}>
      <SwitchRow key="remind" icon="bell" label={t('halaqat.reminders.remind')} detail={detail} checked={!!time && lead !== undefined}
        disabled={!time || !remindersSupported} onChange={(on) => void turn(on)} />
      {time && lead !== undefined && <View key="lead" style={s.lead}>
        <Text style={{ color: p.mutedForeground, fontSize: 13, fontWeight: '600' }}>{t('halaqat.reminders.lead')}</Text>
        <LeadTrack value={lead} onChange={(next) => void setReminder(halaqa.id, next)} palette={p} />
        <Text style={{ color: halaqa.weekdays.length ? p.foreground : p.warning, fontSize: 13, lineHeight: 21, textAlign: 'center' }}>
          {halaqa.weekdays.length ? t('halaqat.reminders.arrives', { time: clockText(arrivalOf(time, lead)) }) : t('halaqat.sharing.reminderNoDays')}
        </Text>
      </View>}
    </RowGroup>
    {!!message && <Alert variant="destructive" palette={p}>{message}</Alert>}
  </View>;
}

const s = StyleSheet.create({
  lead: { paddingHorizontal: 14, paddingTop: 4, paddingBottom: 16, gap: 10 },
  teachers: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 4 },
});
