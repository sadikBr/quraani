import { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text as NativeText, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { PageBar, Section, page } from '@/components/craft/page';
import { Cord } from '@/components/gilding/pieces';
import { sheetLine } from '@/components/gilding/sheet';
import { Alert, Button, Empty } from '@/components/ui';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { IconButton, ReaderIcon } from '@/features/quran-reader/components/ui/reader-chrome';
import { spanCount } from '@/features/plans/memorization';
import { weekdayDateLabel } from '@/features/plans/presentation';
import { formatList, formatNumber, t } from '@/i18n';
import { useHalaqa, useHalaqat } from './provider';
import { ATTENDANCE, attendanceOf, currentAssignment, historyOf, markCount, memorizedBy, sessionClosed, totalAyahs, type Halaqa, type Portion, type QuranShape, type RecitationKind, type Student } from './model';
import type { PlanIndex } from '@/features/plans/engine';
import { usePlans } from '@/features/plans/provider';
import { LawhBoard } from './lawh';
import { AttendanceGem, GradeMark } from './pieces';
import { Line, Under, WordButton } from '@/components/gilding/lines';
import { portionLabel, useHalaqaIndex, displayName, useLinkedStudent } from './shared';
import { PortionSheet } from './portion-sheet';

/**
 * A student: the portions they are on (their lawh, and their revision), how much they have
 * memorized, how often they came, and every recitation with its grade and marks.
 */
export function StudentScreen() {
  const params = useLocalSearchParams<{ halaqa: string; student: string }>();
  const { palette: p } = useReadingPreferences();
  const { halaqa, ready } = useHalaqa(params.halaqa);
  const student = halaqa?.students.find((s) => s.id === params.student);
  if (!halaqa || !student) return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar back={{ label: t('common.back'), onPress: () => router.back() }} palette={p} />
    <View style={page.content}>{ready ? <Empty icon="users" palette={p} title={t('halaqat.notFound')} description={t('halaqat.notFoundDetail')} /> : <ActivityIndicator color={p.mutedForeground} />}</View>
  </SafeAreaView>;
  return <StudentDetail halaqa={halaqa} student={student} />;
}

function StudentDetail({ halaqa, student }: { halaqa: Halaqa; student: Student }) {
  const { palette: p } = useReadingPreferences();
  const { change } = useHalaqat();
  const { index, shape, error, retry } = useHalaqaIndex(halaqa.riwayah);
  const [choosing, setChoosing] = useState<RecitationKind | null>(null);
  const assigned = currentAssignment(halaqa, student);
  const history = historyOf(halaqa, student.id);
  // The portions they are on were given by their last session that gave any, or when they joined.
  const giver = history.find((h) => h.entry.next);
  const reassign = (kind: RecitationKind, portion: Portion | undefined) => {
    const next = { ...assigned, [kind]: portion };
    const clean = { ...(next.new ? { new: next.new } : {}), ...(next.revision ? { revision: next.revision } : {}) };
    if (giver) change({ type: 'saveEntries', halaqa: halaqa.id, date: giver.session.date, session: giver.session.id, entries: [{ ...giver.entry, next: clean }] });
    else change({ type: 'saveStudent', halaqa: halaqa.id, student: { ...student, first: clean } });
  };
  return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar title={displayName(student)} back={{ label: t('common.back'), onPress: () => router.back() }} palette={p}
      actions={<IconButton name="settings" label={t('halaqat.student.settings')} palette={p} onPress={() => router.push({ pathname: '/halaqat/student-form', params: { halaqa: halaqa.id, student: student.id } })} />} />
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[page.content, { paddingTop: 4, gap: 26 }]}>
      <Under palette={p}>{formatList([halaqa.name, t(`halaqat.directions.${student.direction}`), ...(student.leftOn ? [t('halaqat.detail.leftOn', { date: weekdayDateLabel(student.leftOn) })] : [])])}</Under>
      {error ? <Alert variant="destructive" palette={p} action={<Button variant="outline" size="sm" palette={p} icon="restore" onPress={retry}>{t('common.retry')}</Button>}>{error}</Alert>
        : !index || !shape ? <ActivityIndicator color={p.mutedForeground} style={{ marginVertical: 24 }} /> : <>
        <LawhBoard index={index} shape={shape} lines={[
          { title: t('halaqat.lawh.new'), portion: assigned.new, emptyText: t('halaqat.student.noNew'), onChange: () => setChoosing('new') },
          { title: t('halaqat.lawh.revision'), portion: assigned.revision, emptyText: t('halaqat.student.noRevision'), onChange: () => setChoosing('revision'), onClear: () => reassign('revision', undefined) },
        ]} />
        <StudentRecord halaqa={halaqa} student={student} index={index} shape={shape} editable />
      </>}
    </ScrollView>
    {choosing && index && shape && <PortionSheet index={index} shape={shape} value={assigned[choosing]} fallbackSurah={student.direction === 'forward' ? 1 : 114} title={t(choosing === 'new' ? 'halaqat.lawh.new' : 'halaqat.lawh.revision')}
      subtitle={t('halaqat.student.changeCurrent')} onClose={() => setChoosing(null)} onSave={(portion) => { reassign(choosing, portion); setChoosing(null); }} />}
  </SafeAreaView>;
}

/** The way to the participant's monthly report. */
function ReportLine({ halaqa, student }: { halaqa: string; student: string }) {
  const { palette: p } = useReadingPreferences();
  return <Line last leading={<View style={{ width: 34, alignItems: 'center' }}><ReaderIcon name="report" color={p.ornament} size={26} /></View>} title={t('halaqat.report.open')} detail={t('halaqat.report.openDetail')} role="link" palette={p}
    onPress={() => router.push({ pathname: '/halaqat/report', params: { halaqa, student } })} />;
}

/** How many of the last sessions the attendance shows. */
const LATEST = 12;

/**
 * A participant's record: how much they have memorized (and what share of the Quran), their
 * attendance as stones, the last sessions from the oldest, their monthly report, and every
 * recitation with its grade and marks (`editable`: each day opens to change it, while its session is
 * open).
 */
export function StudentRecord({ halaqa, student, index, shape, editable = false, self = false }: {
  halaqa: Halaqa; student: Student; index: PlanIndex; shape: QuranShape; editable?: boolean;
  /** Read by the participant themselves (on their own phone): «محفوظك», «سجلّ تسميعك». */
  self?: boolean;
}) {
  const { palette: p } = useReadingPreferences();
  const { today } = usePlans();
  const narrow = useWindowDimensions().width < 350;
  const history = historyOf(halaqa, student.id);
  const attendance = attendanceOf(halaqa, student.id);
  // The phone's owner counts what their own record holds too.
  const linked = useLinkedStudent(student, halaqa.riwayah, index, shape);
  const memorized = spanCount(memorizedBy(shape, halaqa, linked));
  const share = formatNumber(Math.round((memorized / totalAyahs(shape)) * 1000) / 10);
  const latest = history.slice(0, narrow ? 10 : LATEST).reverse(), shown = history.slice(0, 60);
  return <>
    <Section title={self ? t('halaqat.sharing.myProgress') : t('halaqat.student.progress')} palette={p}>
      <View accessible accessibilityLabel={self ? t('halaqat.sharing.myMemorized', { count: memorized }) : t('halaqat.student.memorized', { count: memorized })} style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <NativeText style={{ color: p.ornament, fontSize: 52, lineHeight: 52, fontFamily: 'MarkaziSemiBold' }}>{formatNumber(memorized)}</NativeText>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text numberOfLines={1} style={{ color: p.foreground, fontSize: 17, lineHeight: 27, fontFamily: 'ReaderNaskhBold' }}>{t('halaqat.student.ayahsMemorized', { count: memorized })}</Text>
            <Text numberOfLines={1} style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 21 }}>{t('halaqat.student.share', { percent: share })}</Text>
          </View>
        </View>
        <Cord value={memorized / totalAyahs(shape)} palette={p} />
        {self && <Text style={{ color: p.mutedForeground, fontSize: 13.5, lineHeight: 21 }}>{t('halaqat.sharing.takenIn')}</Text>}
      </View>
      <View style={{ gap: 12, marginTop: 14 }}>
        <Text style={{ color: p.foreground, fontSize: 17, lineHeight: 27, fontFamily: 'ReaderNaskhBold' }}>{t('halaqat.student.attendance', { count: history.length })}</Text>
        {latest.length > 1 && <View aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ flexDirection: 'row', gap: 6 }}>{latest.map(({ session, entry }) => <AttendanceGem key={session.id} attendance={entry.attendance} size={20} />)}</View>}
        <View style={{ flexDirection: 'row' }}>{ATTENDANCE.map((a) => <View key={a} accessible accessibilityLabel={formatList([t(`halaqat.attendance.${a}`), formatNumber(attendance[a])])} style={{ flex: 1, alignItems: 'center', opacity: attendance[a] ? 1 : 0.5 }}>
          <NativeText style={{ color: p.foreground, fontSize: 30, lineHeight: 32, fontFamily: 'MarkaziSemiBold' }}>{formatNumber(attendance[a])}</NativeText>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><AttendanceGem attendance={a} size={14} /><Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 21 }}>{t(`halaqat.attendance.${a}`)}</Text></View>
        </View>)}</View>
      </View>
    </Section>
    <View style={{ borderTopWidth: 1, borderBottomWidth: 1, borderColor: sheetLine(p) }}><ReportLine halaqa={halaqa.id} student={student.id} /></View>
    <Section title={self ? t('halaqat.sharing.myHistory') : t('halaqat.student.history')} palette={p}>
      {!history.length ? <Text style={{ color: p.mutedForeground, fontSize: 14 }}>{self ? t('halaqat.sharing.myNoHistory') : t('halaqat.student.noHistory')}</Text>
        : <View>{shown.map(({ session, entry }, i) => {
          const edit = () => router.push({ pathname: '/halaqat/recite', params: { halaqa: halaqa.id, date: session.date, student: student.id, session: session.id } });
          return <View key={session.id} style={[s.day, { borderColor: sheetLine(p), borderBottomWidth: i === shown.length - 1 ? 0 : 1 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 34 }}>
              <AttendanceGem attendance={entry.attendance} size={17} />
              <Text style={{ flex: 1, minWidth: 0, color: p.foreground, fontSize: 18, lineHeight: 29, fontFamily: 'ReaderNaskhBold' }}>{weekdayDateLabel(session.date)}</Text>
              {editable && !sessionClosed(session.date, today) ? <WordButton label={formatList([t('halaqat.student.editEntry'), weekdayDateLabel(session.date)])} onPress={edit} palette={p}>{t('halaqat.session.edit')}</WordButton>
                : <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 21 }}>{t(`halaqat.attendance.${entry.attendance}`)}</Text>}
            </View>
            {entry.recitations.map((r) => {
              const mistakes = markCount(r.marks, 'mistake'), hesitations = markCount(r.marks, 'hesitation');
              return <View key={r.kind} style={s.recitation}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={{ color: p.foreground, fontSize: 16, lineHeight: 25 }}><Text style={{ color: p.ornament, fontWeight: '700' }}>{t(`halaqat.kinds.${r.kind}`)}</Text>{'  '}{portionLabel(index, shape, r.portion)}</Text>
                  {(mistakes > 0 || hesitations > 0) && <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 21 }}>
                    {formatList([...(mistakes ? [t('halaqat.marks.mistakeCount', { count: mistakes })] : []), ...(hesitations ? [t('halaqat.marks.hesitationCount', { count: hesitations })] : [])])}
                  </Text>}
                </View>
                <GradeMark grade={r.grade} palette={p} />
              </View>;
            })}
            {!!entry.note && <Text style={{ paddingStart: 25, color: p.mutedForeground, fontSize: 14, lineHeight: 22 }}>{entry.note}</Text>}
          </View>;
        })}</View>}
    </Section>
  </>;
}

const s = StyleSheet.create({
  day: { gap: 6, paddingVertical: 12 },
  recitation: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingStart: 25 },
});
