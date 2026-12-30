import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { AddRow, PageBar, Section, page } from '@/components/craft/page';
import { OpenPage } from '@/components/craft/surface';
import { NumberSeal } from '@/components/gilding/sheet';
import { Alert, Button, Empty } from '@/components/ui';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { IconButton } from '@/features/quran-reader/components/ui/reader-chrome';
import { usePlans } from '@/features/plans/provider';
import { weekdayDateLabel } from '@/features/plans/presentation';
import { formatList, t } from '@/i18n';
import { SupervisedBoard } from './board';
import { useHalaqa, useMembership } from './provider';
import { absent, activeStudents, currentAssignment, entryOf, heard, historyOf, monthStart, scoresOf, sessionOn, type Halaqa, type Student } from './model';
import { photoOf } from './membership';
import { GradeMark } from './pieces';
import { Line, Under, WordButton } from '@/components/gilding/lines';
import { HalaqaRound } from './ring';
import { JoinedHalaqaScreen } from './joined-screen';
import { Scoreboard } from './scoreboard';
import { KhatmaCard } from './khatma-card';
import { backOrHalaqat, portionLabel, studentNumber, useHalaqaIndex, displayName, halaqaFacts } from './shared';

/**
 * A halaqa: its circle on a board as it stands today, and the way into the session, its students
 * with the portion each is on, their points, and its past sessions. A halaqa the user joined as a
 * member shows as they see it.
 */
export function HalaqaScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { palette: p } = useReadingPreferences();
  const { halaqa, ready } = useHalaqa(id);
  const { membership } = useMembership();
  const joined = membership.joined.find((j) => j.halaqa.id === id);
  const back = { label: t('common.back'), onPress: backOrHalaqat };
  if (!halaqa && joined) return <JoinedHalaqaScreen joined={joined} />;
  if (!halaqa) return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar back={back} palette={p} />
    <View style={page.content}>{ready && membership.loaded ? <Empty icon="users" palette={p} title={t('halaqat.notFound')} description={t('halaqat.notFoundDetail')} /> : <ActivityIndicator color={p.mutedForeground} />}</View>
  </SafeAreaView>;
  return <HalaqaDetail halaqa={halaqa} />;
}

function HalaqaDetail({ halaqa }: { halaqa: Halaqa }) {
  const { palette: p } = useReadingPreferences();
  const { today } = usePlans();
  const { index, shape, error, retry } = useHalaqaIndex(halaqa.riwayah);
  const { membership, people, roleOf } = useMembership();
  // Who joined from their accounts, for their photos on the board.
  useEffect(() => { void people(halaqa.id).catch(() => {}); }, [halaqa.id, people]);
  const [showFormer, setShowFormer] = useState(false);
  const students = activeStudents(halaqa), former = halaqa.students.filter((s) => s.leftOn);
  const past = [...halaqa.sessions].filter((s) => s.date !== today).sort((a, b) => b.date.localeCompare(a.date));
  const todaySession = sessionOn(halaqa, today);
  const invite = () => router.push({ pathname: '/halaqat/members', params: { halaqa: halaqa.id } });
  const avatarOf = (student: string) => membership.people[halaqa.id]?.find((x) => x.student === student)?.avatar;
  const board = scoresOf(halaqa, monthStart(today)).map((score) => {
    const student = students.find((x) => x.id === score.student)!, avatar = avatarOf(score.student);
    return { key: score.student, name: student.name, me: !!student.me, photo: photoOf(membership, avatar), cacheKey: avatar, total: score.total, recent: score.recent };
  });
  const openStudent = (student: Student) => router.push({ pathname: '/halaqat/student', params: { halaqa: halaqa.id, student: student.id } });
  return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar title={halaqa.name} back={{ label: t('common.back'), onPress: backOrHalaqat }} palette={p} flush
      actions={<>
        <IconButton name="users" label={t('halaqat.detail.people')} palette={p} onPress={invite} />
        <IconButton name="settings" label={t('halaqat.detail.settings')} palette={p} onPress={() => router.push({ pathname: '/halaqat/new', params: { id: halaqa.id } })} />
      </>} />
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
      <SupervisedBoard halaqa={halaqa} />
      <OpenPage palette={p}><View style={[page.content, { paddingTop: 12, gap: 26 }]}>
        <Under palette={p}>{students.length ? formatList([...(roleOf(halaqa.id) === 'teacher' ? [t('halaqat.list.coTeacher')] : []), halaqaFacts(halaqa)]) : t('halaqat.detail.addFirst')}</Under>
        {error && <Alert variant="destructive" palette={p} action={<Button variant="outline" size="sm" palette={p} icon="restore" onPress={retry}>{t('common.retry')}</Button>}>{error}</Alert>}
        <Section title={t('halaqat.detail.students')} detail={students.length ? t('halaqat.studentCount', { count: students.length }) : undefined} palette={p}>
          <View>
            {students.map((student) => {
              const assigned = currentAssignment(halaqa, student);
              const last = historyOf(halaqa, student.id).find((h) => h.entry.recitations.length)?.entry.recitations.find((r) => r.kind === 'new');
              // Heard today: their star is all gold, as their seat in the circle.
              return <Line key={student.id} palette={p} onPress={() => openStudent(student)} title={displayName(student)}
                leading={<NumberSeal value={studentNumber(halaqa.students, student.id)} on={heard(entryOf(todaySession, student.id))} palette={p} />}
                detail={index && shape && assigned.new ? t('halaqat.detail.onPortion', { portion: portionLabel(index, shape, assigned.new) }) : t('halaqat.detail.noPortion')}
                end={last && <GradeMark grade={last.grade} palette={p} />} />;
            })}
            {!students.length && <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 22 }}>{t('halaqat.detail.noStudents')}</Text>}
            <AddRow title={t('halaqat.detail.addStudent')} detail={t('halaqat.detail.addStudentDetail')} onPress={invite} palette={p} icon="user-plus" />
          </View>
        </Section>
        <KhatmaCard halaqa={halaqa.id} />
        {students.length > 0 && <Section title={t('halaqat.sharing.board')} palette={p}><Scoreboard rows={board} palette={p} /></Section>}
        {!!past.length && <Section title={t('halaqat.detail.past')} palette={p}><View>
          {past.slice(0, 30).map((session, i, all) => {
            const came = session.entries.filter((e) => !absent(e)).length, recited = session.entries.filter((e) => heard(e)).length;
            // That day's circle: who was heard, who came, who was away.
            const seats = session.entries.map((e) => heard(e) ? 'heard' as const : absent(e) ? 'away' as const : 'present' as const);
            return <Line key={session.id} palette={p} last={i === all.length - 1} title={weekdayDateLabel(session.date)} leading={<HalaqaRound seats={seats} size={48} palette={p} />}
              detail={t('halaqat.detail.pastSummary', { came, recited })} onPress={() => router.push({ pathname: '/halaqat/session', params: { halaqa: halaqa.id, date: session.date } })} />;
          })}
        </View></Section>}
        {!!former.length && <Section title={t('halaqat.detail.former')} palette={p}
          action={<WordButton palette={p} onPress={() => setShowFormer((x) => !x)}>{showFormer ? t('halaqat.detail.hide') : t('halaqat.detail.show')}</WordButton>}>
          {showFormer && <View>
            {former.map((student, i) => <Line key={student.id} palette={p} last={i === former.length - 1} leading={<View style={{ opacity: 0.55 }}><NumberSeal value={studentNumber(halaqa.students, student.id)} palette={p} /></View>} title={student.name} detail={t('halaqat.detail.leftOn', { date: weekdayDateLabel(student.leftOn!) })} onPress={() => openStudent(student)} />)}
          </View>}
        </Section>}
      </View></OpenPage>
    </ScrollView>
  </SafeAreaView>;
}
