import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { useEmbedded } from '@/components/embedded';
import { AddRow, PageBar, Section, page } from '@/components/craft/page';
import { OpenPage } from '@/components/craft/surface';
import { sheetLine } from '@/components/gilding/sheet';
import { Alert, Button, Empty } from '@/components/ui';
import { useBack } from '@/components/back';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { BoardClasp } from '@/features/practice/pieces';
import { gild } from '@/features/quran-reader/gilding';
import { readerLayout } from '@/features/quran-reader/design';
import { usePlans } from '@/features/plans/provider';
import { weekdayDateLabel } from '@/features/plans/presentation';
import { PlanLoading } from '@/features/plans/components';
import { formatList, t } from '@/i18n';
import { dayOf, JoinedBoard, openSession, placeOf, SupervisedBoard } from './board';
import { useHalaqat, useMembership } from './provider';
import type { JoinedHalaqa } from './membership';
import { Line, Under, WordButton } from '@/components/gilding/lines';
import { EMPTY_CIRCLE, HalaqaBoard, HalaqaRound, seatsOf, type Seat } from './ring';
import { halaqaFacts } from './shared';
import { nextMeeting, type Halaqa } from './model';

/**
 * The user's halaqat: the one whose day it is (or the first) on its board at the head of the page,
 * and the others, those they supervise and those they joined, a line each. Halaqat are shared
 * through the account: signed out, they wait. Shown alone, or in the home screen's «الحلقات» tab
 * without its own bar and title.
 */
export function HalaqatScreen() {
  const { palette: p } = useReadingPreferences();
  const { state, ready, error, reminderError } = useHalaqat();
  const { signedIn, membership } = useMembership();
  const { today } = usePlans();
  const embedded = useEmbedded();
  const back = useBack();
  const create = () => router.push('/halaqat/new');
  const join = () => router.push('/halaqat/join');
  const Frame = embedded ? View : SafeAreaView;
  const { halaqat } = state, { joined } = membership;
  const loading = !ready || signedIn === undefined || !membership.loaded;
  const lead = halaqat.find((h) => dayOf(h, today).live) ?? halaqat[0], leadJoined = lead ? undefined : joined.find((j) => nextMeeting(j.halaqa, today) === today) ?? joined[0];
  const supervised = halaqat.filter((h) => h !== lead), others = joined.filter((j) => j !== leadJoined);
  const none = signedIn !== false && !loading && !lead && !leadJoined;
  const shown = signedIn !== false && !loading && !!(lead || leadJoined);
  return <Frame style={{ flex: 1, backgroundColor: p.background }}>
    {!embedded && <PageBar title={t('halaqat.list.title')} palette={p} back={back} flush={shown || none} />}
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
      {shown && <>
        {lead ? <SupervisedBoard halaqa={lead} named /> : <JoinedBoard joined={leadJoined!} named />}
        <View style={s.under}><Under palette={p}>{lead ? dayOf(lead, today).status : statusOf(leadJoined!, today)}</Under></View>
      </>}
      {none && <>
        <HalaqaBoard seats={EMPTY_CIRCLE} palette={p}><Text style={{ color: gild(p).foil, fontSize: 30, lineHeight: 50, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{t('halaqat.list.empty.title')}</Text></HalaqaBoard>
        <BoardClasp icon="plus" label={t('halaqat.list.create')} onPress={create} palette={p} />
      </>}
      <View style={s.content}>
        {signedIn === false ? <Empty icon="users" motif="circle" palette={p} title={t('halaqat.sharing.signedOutTitle')} description={t('halaqat.sharing.signedOutBody')}>
          <Button size="lg" icon="user" palette={p} onPress={() => router.push('/account/sign-in')} block>{t('halaqat.sharing.signIn')}</Button>
        </Empty> : <>
          {error && <Alert variant="destructive" palette={p}>{t('halaqat.storage.error')}</Alert>}
          {reminderError && <Alert variant="destructive" palette={p}>{t('halaqat.reminders.syncFailed')}</Alert>}
          {loading ? <PlanLoading /> : none ? <View style={{ gap: 14 }}>
            <Under palette={p}>{t('halaqat.list.empty.description')}</Under>
            <WordButton icon="user-plus" palette={p} onPress={join}>{t('halaqat.list.join')}</WordButton>
          </View> : <>
            {supervised.length > 0 && <Section title={t('halaqat.list.supervised')} palette={p}><View>{supervised.map((halaqa, i) => <SupervisedLine key={halaqa.id} halaqa={halaqa} last={i === supervised.length - 1} />)}</View></Section>}
            {others.length > 0 && <Section title={t('halaqat.list.joined')} palette={p}><View>{others.map((x, i) => <JoinedLine key={x.halaqa.id} joined={x} last={i === others.length - 1} />)}</View></Section>}
            <OpenPage palette={p}><View style={(supervised.length > 0 || others.length > 0) && { borderTopWidth: 1, borderColor: sheetLine(p), paddingTop: 6 }}>
              <AddRow title={t('halaqat.list.create')} detail={t('halaqat.list.createDetail')} onPress={create} palette={p} icon="users" />
              <AddRow title={t('halaqat.list.join')} detail={t('halaqat.list.joinDetail')} onPress={join} palette={p} icon="user-plus" />
            </View></OpenPage>
          </>}
        </>}
      </View>
    </ScrollView>
  </Frame>;
}

/** A halaqa the user supervises: its circle as it stands today, its name and when it meets; today's session a tap away. */
function SupervisedLine({ halaqa, last }: { halaqa: Halaqa; last: boolean }) {
  const { palette: p } = useReadingPreferences(), { today } = usePlans();
  const { students, session, status, live } = dayOf(halaqa, today);
  const start = live && students.length > 0;
  return <Line palette={p} last={last} leading={<HalaqaRound seats={seatsOf(halaqa, session)} value={students.length} palette={p} />} title={halaqa.name} detail={students.length ? status : t('halaqat.list.noStudents')}
    label={formatList([halaqa.name, t('halaqat.studentCount', { count: students.length }), status])} action={start ? t(session ? 'halaqat.detail.continue' : 'halaqat.detail.start') : undefined}
    onPress={() => start ? openSession(halaqa, today) : router.push({ pathname: '/halaqat/[id]', params: { id: halaqa.id } })} />;
}
const statusOf = ({ halaqa }: JoinedHalaqa, today: string) => { const meets = nextMeeting(halaqa, today); return meets === today ? t('halaqat.list.meetsToday') : meets ? t('halaqat.list.nextMeeting', { date: weekdayDateLabel(meets) }) : t('halaqat.list.noDays'); };
/** A halaqa the user joined: their points this month and their place among the others, and when it meets. */
function JoinedLine({ joined, last }: { joined: JoinedHalaqa; last: boolean }) {
  const { palette: p } = useReadingPreferences(), { today } = usePlans(), { halaqa, roster } = joined, { mine, rank, total } = placeOf(joined), status = statusOf(joined, today);
  const points = formatList([t('halaqat.list.myPoints', { count: mine }), ...(rank ? [t('halaqat.list.myRank', { rank, total })] : [])]);
  return <Line palette={p} last={last} leading={<HalaqaRound seats={roster.map((r): Seat => r.me ? 'me' : 'waiting')} value={rank} palette={p} />} title={halaqa.name} detail={`${points}\n${status}`}
    label={formatList([halaqa.name, t('halaqat.list.member'), points, status, halaqaFacts(halaqa)])} onPress={() => router.push({ pathname: '/halaqat/[id]', params: { id: halaqa.id } })} />;
}

const s = StyleSheet.create({
  under: { paddingHorizontal: 16, paddingTop: 12 },
  content: { ...page.content, width: '100%', maxWidth: readerLayout.maxWidth, alignSelf: 'center', paddingTop: 22, gap: 24 },
});
