import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { HorizontalControl } from '@/components/swipe-tabs';
import { page, PageBar, PageTitle, Section } from '@/components/craft/page';
import { Rule } from '@/components/craft/marks';
import { Alert, Button, Chip, Empty } from '@/components/ui';
import type { PlanIndex } from '@/features/plans/engine';
import { QuranniLogo } from '@/features/quran-reader/components/ui/quranni-logo';
import { readerShape, withAlpha } from '@/features/quran-reader/design';
import { prepareAyahCard, type PreparedAyahCard } from '@/features/quran-reader/services/ayah-card-export';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { readerThemes } from '@/features/quran-reader/theme';
import { formatDate, formatNumber, t } from '@/i18n';
import { rtlInput } from '@/lib/ui-text-alignment';
import { GRADES, type Halaqa, type QuranShape, type Student } from './model';
import { useHalaqa, useMembership } from './provider';
import { monthReport, reportMonths, type MonthReport } from './report';
import { GradeMark, gradeTone, portionLabel, useHalaqaIndex, useLinkedStudent } from './shared';

const monthName = (month: string) => formatDate(`${month}-15`, { month: 'long', year: 'numeric' });
const MAX_WORD = 160;
/** Portions named on the image; the rest are counted. */
const MAX_PORTIONS = 5;

/** A participant's month as one image for their parents: seen as it will be sent, with the supervisor's word if they add one. */
export function ReportScreen() {
  const params = useLocalSearchParams<{ halaqa: string; student: string }>();
  const { palette: p } = useReadingPreferences();
  const { halaqa: supervised, ready } = useHalaqa(params.halaqa);
  const { membership } = useMembership();
  // A participant can send their own.
  const joined = membership.joined.find((j) => j.halaqa.id === params.halaqa && j.student === params.student);
  const halaqa = supervised ?? joined?.halaqa;
  const student = halaqa?.students.find((x) => x.id === params.student);
  const { index, shape, error, retry } = useHalaqaIndex(halaqa?.riwayah ?? 'warsh');
  return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar title={t('halaqat.report.title')} back={{ label: t('common.back'), onPress: () => router.canGoBack() ? router.back() : router.replace('/halaqat') }} palette={p} />
    {error ? <View style={page.content}><Alert variant="destructive" palette={p} action={<Button variant="outline" size="sm" palette={p} icon="restore" onPress={retry}>{t('common.retry')}</Button>}>{error}</Alert></View>
      : halaqa && student && index && shape ? <Report halaqa={halaqa} student={student} index={index} shape={shape} />
      : ready && (!halaqa || !student) ? <View style={page.content}><Empty icon="users" palette={p} title={t('halaqat.notFound')} description={t('halaqat.notFoundDetail')} /></View>
      : <ActivityIndicator color={p.mutedForeground} style={{ marginTop: 40 }} />}
  </SafeAreaView>;
}

function Report({ halaqa, student, index, shape }: { halaqa: Halaqa; student: Student; index: PlanIndex; shape: QuranShape }) {
  const { palette: p } = useReadingPreferences();
  const linked = useLinkedStudent(student, halaqa.riwayah, index, shape);
  const months = reportMonths(halaqa, student.id);
  const [chosen, setChosen] = useState<string | null>(null);
  const [draft, setDraft] = useState(''), [word, setWord] = useState('');
  useEffect(() => { const timer = setTimeout(() => setWord(draft.trim()), 500); return () => clearTimeout(timer); }, [draft]);
  const month = chosen ?? months[0];
  const { width: window } = useWindowDimensions();
  const width = Math.min(360, window - 32);
  const card = useRef<View>(null);
  const [height, setHeight] = useState(0);
  const [prepared, setPrepared] = useState<{ key: string; image: PreparedAyahCard } | null>(null);
  const [failed, setFailed] = useState(false), [message, setMessage] = useState(''), [sharing, setSharing] = useState(false);
  const [round, setRound] = useState(0);
  const report = month ? monthReport(shape, halaqa, linked, month) : null;
  const key = `${JSON.stringify(report)}:${word}:${width}:${height}:${round}`;
  useEffect(() => {
    if (!height) return;
    let active = true, image: PreparedAyahCard | undefined;
    const timer = setTimeout(() => {
      if (!card.current) return;
      setFailed(false);
      prepareAyahCard(card.current, width, height, `quraani-report-${key.slice(10, 17)}`).then((result) => {
        if (!active) { result.dispose(); return; }
        image = result; setPrepared({ key, image: result });
      }, () => { if (active) setFailed(true); });
    }, 300);
    return () => { active = false; clearTimeout(timer); image?.dispose(); };
  }, [key, width, height]);
  const image = prepared?.key === key ? prepared.image : null;
  const share = async () => {
    if (!image || sharing) return;
    setSharing(true); setMessage('');
    try { if (await image.share() === 'downloaded') setMessage(t('halaqat.report.downloaded')); } catch { setFailed(true); } finally { setSharing(false); }
  };
  if (!report) return <View style={page.content}><Empty icon="report" palette={p} title={t('halaqat.report.noSessions')} description={t('halaqat.report.noSessionsDetail')} /></View>;
  return <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={page.content}>
      <PageTitle subtitle={t('halaqat.report.subtitle')} palette={p} />
      {months.length > 1 && <Section title={t('halaqat.report.month')} palette={p}>
        <HorizontalControl><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {months.map((x) => <Chip key={x} label={monthName(x)} selected={x === month} onPress={() => setChosen(x)} palette={p} accessibilityRole="radio" />)}
        </ScrollView></HorizontalControl>
      </Section>}
      <View style={{ alignItems: 'center' }}>
        <View ref={card} collapsable={false} onLayout={(e) => setHeight(e.nativeEvent.layout.height)} style={{ width }}>
          <ReportCard report={report} halaqa={halaqa} student={student} index={index} shape={shape} word={word} />
        </View>
      </View>
      <View style={{ gap: 8 }}>
        <Text style={{ color: p.foreground, fontSize: 14, fontWeight: '600' }}>{t('halaqat.report.word')}</Text>
        <TextInput accessibilityLabel={t('halaqat.report.word')} value={draft} onChangeText={setDraft} placeholder={t('halaqat.report.wordPlaceholder')} placeholderTextColor={p.mutedForeground}
          multiline maxLength={MAX_WORD} selectionColor={p.primary} textAlignVertical="top" style={[s.input, { color: p.foreground, backgroundColor: p.background, borderColor: p.input }]} />
      </View>
      {failed && <Alert variant="destructive" palette={p} action={<Button variant="outline" size="sm" palette={p} icon="restore" onPress={() => setRound((n) => n + 1)}>{t('common.retry')}</Button>}>{t('halaqat.report.failed')}</Alert>}
      {!!message && <Text accessibilityLiveRegion="polite" style={{ color: p.foreground, fontSize: 13, textAlign: 'center' }}>{message}</Text>}
      <Button size="lg" icon="share" palette={p} block disabled={!image || sharing} onPress={() => void share()}>
        {!image && !failed ? t('halaqat.report.preparing') : image?.action === 'download' ? t('halaqat.report.download') : t('halaqat.report.share')}
      </Button>
    </ScrollView>
  </KeyboardAvoidingView>;
}

/** The image itself: always on light paper, whatever the app's theme, to read well wherever it is opened. */
function ReportCard({ report, halaqa, student, index, shape, word }: { report: MonthReport; halaqa: Halaqa; student: Student; index: PlanIndex; shape: QuranShape; word: string }) {
  const p = readerThemes.light;
  const attended = report.attendance.present + report.attendance.late;
  const figure = (label: string, value: string) => <View key={label} style={[s.figure, { backgroundColor: withAlpha(p.ornament, 0.08) }]}>
    <Text style={{ color: p.foreground, fontSize: 22, lineHeight: 36, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{value}</Text>
    <Text style={{ color: p.mutedForeground, fontSize: 11, lineHeight: 17, textAlign: 'center' }}>{label}</Text>
  </View>;
  const heading = (title: string) => <Text style={{ color: p.ornament, fontSize: 14, lineHeight: 24, fontFamily: 'ReaderNaskhBold' }}>{title}</Text>;
  const more = report.fresh.length - MAX_PORTIONS;
  return <View style={[s.card, { backgroundColor: p.background, borderColor: withAlpha(p.ornament, 0.6) }]}>
    <View style={[s.inner, { borderColor: withAlpha(p.ornament, 0.35) }]}>
      <View style={{ alignItems: 'center' }}>
        <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 21, textAlign: 'center' }}>{halaqa.name}</Text>
        <Text style={{ color: p.foreground, fontSize: 25, lineHeight: 42, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{student.name}</Text>
        <Text style={{ color: p.ornament, fontSize: 14, lineHeight: 22, fontWeight: '600', textAlign: 'center' }}>{t('halaqat.report.heading', { month: monthName(report.month) })}</Text>
      </View>
      <Rule palette={p} />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {figure(t('halaqat.report.attendance'), t('halaqat.report.attended', { attended, total: report.sessions }))}
        {figure(t('halaqat.report.points'), formatNumber(report.points))}
        {figure(t('halaqat.report.memorized'), t('halaqat.ayahCount', { count: report.memorized }))}
      </View>
      <View style={{ gap: 2 }}>
        {heading(t('halaqat.report.fresh'))}
        {report.fresh.length ? <>
          <Text style={{ color: p.foreground, fontSize: 15, lineHeight: 24, fontWeight: '600' }}>{t('halaqat.ayahCount', { count: report.freshAyahs })}</Text>
          {report.fresh.slice(0, MAX_PORTIONS).map((portion, i) => <Text key={i} style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 21 }}>{portionLabel(index, shape, portion)}</Text>)}
          {more > 0 && <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 21 }}>{t('halaqat.report.more', { count: more })}</Text>}
        </> : <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 21 }}>{t('halaqat.report.noFresh')}</Text>}
      </View>
      {report.revisedAyahs > 0 && <View style={{ gap: 2 }}>
        {heading(t('halaqat.report.revision'))}
        <Text style={{ color: p.foreground, fontSize: 15, lineHeight: 24, fontWeight: '600' }}>{t('halaqat.ayahCount', { count: report.revisedAyahs })}</Text>
      </View>}
      {report.recited > 0 && <View style={{ gap: 8 }}>
        {heading(t('halaqat.report.grades'))}
        <View style={[s.bar, { backgroundColor: p.muted }]}>
          {GRADES.map((g) => report.grades[g] > 0 && <View key={g} style={{ flex: report.grades[g], backgroundColor: gradeTone(p, g) }} />)}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {GRADES.map((g) => report.grades[g] > 0 && <GradeMark key={g} grade={g} palette={p} label={`${t(`halaqat.grades.${g}`)} ${formatNumber(report.grades[g])}`} />)}
        </View>
        <Text style={{ color: p.mutedForeground, fontSize: 12, lineHeight: 19 }}>{t('halaqat.report.marks', { mistakes: report.mistakes, hesitations: report.hesitations })}</Text>
      </View>}
      {!!word && <View style={[s.word, { borderColor: withAlpha(p.ornament, 0.6) }]}><Text style={{ color: p.foreground, fontSize: 14, lineHeight: 24 }}>{word}</Text></View>}
      <View style={s.brand}><QuranniLogo color={p.ornament} size={18} /><Text style={{ color: p.mutedForeground, fontSize: 12 }}>{t('common.appName')}</Text></View>
    </View>
  </View>;
}

const s = StyleSheet.create({
  input: { minHeight: 76, borderWidth: 1, borderRadius: readerShape.control, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, fontFamily: 'UiSans', ...rtlInput },
  card: { padding: 8, borderWidth: 1.5 },
  inner: { padding: 16, gap: 14, borderWidth: 1 },
  figure: { flex: 1, minWidth: 0, borderRadius: readerShape.lg, paddingVertical: 8, paddingHorizontal: 4 },
  bar: { flexDirection: 'row', height: 10, borderRadius: 5, overflow: 'hidden', gap: 2 },
  word: { borderStartWidth: 2, paddingStart: 10 },
  brand: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
});
