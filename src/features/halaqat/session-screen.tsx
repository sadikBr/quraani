import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text as NativeText, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { useKeepAwakeWhileShown } from '@/hooks/use-keep-awake-while-shown';
import { ArabicText as Text } from '@/components/arabic-text';
import { PageBar, Section, page } from '@/components/craft/page';
import { NumberSeal, sheetLine } from '@/components/gilding/sheet';
import { Alert, Empty } from '@/components/ui';
import { BoardClasp } from '@/features/practice/pieces';
import { gild } from '@/features/quran-reader/gilding';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { validDate } from '@/features/plans/dates';
import { usePlans } from '@/features/plans/provider';
import { weekdayDateLabel } from '@/features/plans/presentation';
import { formatList, formatNumber, t } from '@/i18n';
import { useHalaqa, useHalaqat } from './provider';
import { absent, activeStudents, assignmentFor, entryOf, heard, newId, sessionClosed, sessionOn, type Attendance, type Entry, type Halaqa, type Student } from './model';
import { AttendancePicker, GradeMark } from './pieces';
import { WordButton } from '@/components/gilding/lines';
import { portionLabel, studentNumber, useHalaqaIndex, displayName } from './shared';
import { ConfirmDialog } from './confirm-dialog';
import { BoardCount, HalaqaBoard, SeatMark, seatsOf, type Seat } from './ring';

/**
 * A session of the halaqa, on a day: its circle on the board (who has been heard, who is here waiting, who is not
 * marked yet, who is away) and what each kind of seat counts, then each participant with the
 * portions they are to recite (or how they went, once heard), the way to hear them, and the roll call.
 */
export function SessionScreen() {
  useKeepAwakeWhileShown('halaqa-session');
  const params = useLocalSearchParams<{ halaqa: string; date: string }>();
  const { palette: p } = useReadingPreferences();
  const { halaqa, ready } = useHalaqa(params.halaqa);
  if (!halaqa || !validDate(params.date)) return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar back={{ label: t('common.back'), onPress: () => router.back() }} palette={p} />
    <View style={page.content}>{ready ? <Empty icon="users" palette={p} title={t('halaqat.notFound')} description={t('halaqat.notFoundDetail')} /> : <ActivityIndicator color={p.mutedForeground} />}</View>
  </SafeAreaView>;
  return <Session halaqa={halaqa} date={params.date} />;
}

function Session({ halaqa, date }: { halaqa: Halaqa; date: string }) {
  const { palette: p } = useReadingPreferences();
  const narrow = useWindowDimensions().width < 370;
  const { change } = useHalaqat();
  const { today } = usePlans();
  const { index, shape } = useHalaqaIndex(halaqa.riwayah);
  const session = sessionOn(halaqa, date);
  // A week after its day the session only shows what was recorded: a tap opens the participant's record.
  const closed = sessionClosed(date, today);
  // The session is made with its first entry; until then it has this id.
  const [sessionId] = useState(() => session?.id ?? newId('session'));
  const [deleting, setDeleting] = useState(false);
  // An absence for a student already heard waits for the teacher to confirm: it drops what they recited.
  const [dropping, setDropping] = useState<{ student: Student; attendance: Attendance } | null>(null);
  // Today's students, and those who have since left but were in it.
  const students = halaqa.students.filter((s) => !s.leftOn || entryOf(session, s.id));
  const unmarked = activeStudents(halaqa).filter((s) => !entryOf(session, s.id));
  const save = (entries: Entry[]) => change({ type: 'saveEntries', halaqa: halaqa.id, date, session: session?.id ?? sessionId, entries });
  const mark = (student: Student, attendance: Attendance, confirmed = false) => {
    const entry = entryOf(session, student.id);
    const away = attendance === 'absent' || attendance === 'excused';
    if (away && heard(entry) && !confirmed) { setDropping({ student, attendance }); return; }
    // Someone absent recites nothing and is given nothing: they keep the portions they had.
    save([entry ? (away ? { student: student.id, attendance, recitations: [], ...(entry.note ? { note: entry.note } : {}) } : { ...entry, attendance })
      : { student: student.id, attendance, recitations: [] }]);
  };
  const done = students.filter((s) => heard(entryOf(session, s.id))).length;
  const away = students.filter((s) => absent(entryOf(session, s.id))).length;
  const seats = seatsOf(halaqa, session, students);
  const count = (seat: Seat) => seats.filter((x) => x === seat).length;
  const everyone = () => save(unmarked.map((s) => ({ student: s.id, attendance: 'present' as const, recitations: [] })));
  return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar title={weekdayDateLabel(date)} back={{ label: t('common.back'), onPress: () => router.back() }} palette={p} flush={students.length > 0} />
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
      {students.length > 0 && <>
        <HalaqaBoard seats={seats} value={done / students.length} palette={p} label={formatList([halaqa.name, t('halaqat.detail.heardOf', { done, total: students.length }), ...(away ? [t('halaqat.detail.away', { count: away })] : [])])}>
          <BoardCount title={halaqa.name} value={done} caption={t('halaqat.detail.ofTotal', { total: students.length })} palette={p} />
        </HalaqaBoard>
        {unmarked.length > 0 && !closed && <BoardClasp label={t('halaqat.session.allPresent')} icon="roll" onPress={everyone} palette={p} />}
        <View style={[s.legend, (!unmarked.length || closed) && { marginTop: 0 }]}>{(['heard', 'present', 'waiting', 'away'] as const).map((seat) => <View key={seat} accessible accessibilityLabel={formatList([t(`halaqat.session.legend.${seat}`), formatNumber(count(seat))])} style={s.key}>
          <View style={{ padding: 4, borderRadius: 20, backgroundColor: gild(p).leather.base }}><SeatMark seat={seat} size={26} base={gild(p).leather.base} gold={gild(p).foil} palette={p} /></View>
          <NativeText style={{ color: count(seat) ? p.foreground : p.mutedForeground, fontSize: 28, lineHeight: 30, fontFamily: 'MarkaziSemiBold' }}>{formatNumber(count(seat))}</NativeText>
          <Text numberOfLines={2} style={{ maxWidth: 82, color: p.mutedForeground, fontSize: 13, lineHeight: 18, textAlign: 'center' }}>{t(`halaqat.session.legend.${seat}`)}</Text>
        </View>)}</View>
      </>}
      <View style={[page.content, { paddingTop: 18, gap: 18 }]}>
        {closed && <Alert palette={p} title={t('halaqat.session.closedTitle')}>{t('halaqat.session.closed')}</Alert>}
        <Section title={t('halaqat.session.students')} palette={p}>
          {!students.length && <Text style={{ color: p.mutedForeground, fontSize: 14 }}>{t('halaqat.detail.noStudents')}</Text>}
          <View>
            {students.map((student, i) => {
              const entry = entryOf(session, student.id);
              const assigned = assignmentFor(halaqa, student, date);
              const missing = absent(entry), done = heard(entry);
              const hear = () => router.push(closed ? { pathname: '/halaqat/student', params: { halaqa: halaqa.id, student: student.id } }
                : { pathname: '/halaqat/recite', params: { halaqa: halaqa.id, date, student: student.id, session: session?.id ?? sessionId } });
              const lines = index && shape ? [
                assigned.new && { kind: t('halaqat.lawh.new'), portion: portionLabel(index, shape, assigned.new) },
                assigned.revision && { kind: t('halaqat.lawh.revision'), portion: portionLabel(index, shape, assigned.revision) },
              ].filter((x): x is { kind: string; portion: string } => !!x) : [];
              return <View key={student.id} style={[s.student, { borderColor: sheetLine(p), borderBottomWidth: i === students.length - 1 ? 0 : 1 }]}>
                <Pressable accessibilityRole="button" accessibilityLabel={formatList([student.name, ...(done ? [t('halaqat.session.heard')] : lines.map((l) => formatList([l.kind, l.portion])))])}
                  accessibilityHint={closed ? t('halaqat.session.recordHint') : t('halaqat.session.hearHint')} onPress={hear} style={({ pressed }) => [s.main, { opacity: pressed || missing ? 0.6 : 1 }]}>
                  <NumberSeal value={studentNumber(halaqa.students, student.id)} on={done} palette={p} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text numberOfLines={1} style={{ color: p.foreground, fontSize: 19, lineHeight: 31, fontFamily: 'ReaderNaskhBold' }}>{displayName(student)}</Text>
                    {done ? <View style={s.grades}>
                      {entry!.recitations.map((r) => <GradeMark key={r.kind} grade={r.grade} palette={p} label={formatList([t(`halaqat.kinds.${r.kind}`), t(`halaqat.grades.${r.grade}`)])} />)}
                    </View> : missing ? <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 21 }}>{t(`halaqat.attendance.${entry!.attendance}`)}</Text>
                      : lines.length ? lines.map((line) => <Text key={line.kind} numberOfLines={1} style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 21 }}>
                        <Text style={{ color: p.ornament, fontWeight: '700' }}>{line.kind}</Text>{'  '}{line.portion}
                      </Text>)
                      : <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 21 }}>{t('halaqat.detail.noPortion')}</Text>}
                  </View>
                  {!missing && !closed && <Text style={{ color: done ? p.mutedForeground : p.ornament, fontSize: 15.5, lineHeight: 24, fontWeight: '700' }}>{done ? t('halaqat.session.edit') : t('halaqat.session.hear')}</Text>}
                </Pressable>
                {!closed && <View style={{ paddingStart: narrow ? 0 : 56 }}><AttendancePicker name={student.name} value={entry?.attendance} onChange={(value) => mark(student, value)} palette={p} /></View>}
              </View>;
            })}
          </View>
        </Section>
        {session && !closed && <WordButton icon="trash" tone={p.destructive} palette={p} onPress={() => setDeleting(true)}>{t('halaqat.session.delete')}</WordButton>}
      </View>
    </ScrollView>
    {dropping && <ConfirmDialog title={t('halaqat.session.dropConfirmTitle')} body={t('halaqat.session.dropConfirmBody', { name: dropping.student.name })}
      confirm={t('halaqat.session.dropConfirm')} onClose={() => setDropping(null)}
      onConfirm={() => { mark(dropping.student, dropping.attendance, true); setDropping(null); }} />}
    {deleting && <ConfirmDialog title={t('halaqat.session.deleteConfirmTitle')} body={t('halaqat.session.deleteConfirmBody')} confirm={t('halaqat.session.delete')}
      onClose={() => setDeleting(false)} onConfirm={() => { setDeleting(false); change({ type: 'deleteSession', halaqa: halaqa.id, date }); router.back(); }} />}
  </SafeAreaView>;
}

const s = StyleSheet.create({
  legend: { flexDirection: 'row', width: '100%', maxWidth: 460, alignSelf: 'center', paddingHorizontal: 10, marginTop: 16 },
  key: { flex: 1, minWidth: 0, alignItems: 'center', gap: 3, paddingHorizontal: 3 },
  student: { paddingVertical: 10, gap: 6 },
  main: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  grades: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 2 },
});
