import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text as NativeText, TextInput, View, useWindowDimensions } from 'react-native';
import Svg from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { HorizontalControl } from '@/components/swipe-tabs';
import { page, PageBar, PageTitle, Section } from '@/components/craft/page';
import { MetalContext } from '@/components/gilding/context';
import { Fillet, useSize } from '@/components/gilding/metal';
import { Leather } from '@/components/gilding/pieces';
import { Alert, Button, Chip, Empty } from '@/components/ui';
import type { PlanIndex } from '@/features/plans/engine';
import { QuranniLogo } from '@/features/quran-reader/components/ui/quranni-logo';
import { readerElevation, withAlpha } from '@/features/quran-reader/design';
import { gild, gildedPalette } from '@/features/quran-reader/gilding';
import { prepareAyahCard, type PreparedAyahCard } from '@/features/quran-reader/services/ayah-card-export';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { readerThemes } from '@/features/quran-reader/theme';
import { formatDate, formatNumber, t } from '@/i18n';
import { rtlInput } from '@/lib/ui-text-alignment';
import { GRADES, type Halaqa, type QuranShape, type Student } from './model';
import { useHalaqa, useMembership } from './provider';
import { monthReport, reportMonths, type MonthReport } from './report';
import { GradeGem } from './pieces';
import { portionLabel, useHalaqaIndex, useLinkedStudent } from './shared';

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
      <View style={{ alignItems: 'center' }}><View style={readerElevation(3, p)}>
        <View ref={card} collapsable={false} onLayout={(e) => setHeight(e.nativeEvent.layout.height)} style={{ width }}>
          <ReportCard report={report} halaqa={halaqa} student={student} index={index} shape={shape} word={word} />
        </View></View>
      </View>
      <Section title={t('halaqat.report.word')} palette={p}>
        <TextInput accessibilityLabel={t('halaqat.report.word')} value={draft} onChangeText={setDraft} placeholder={t('halaqat.report.wordPlaceholder')} placeholderTextColor={p.mutedForeground}
          multiline maxLength={MAX_WORD} selectionColor={p.primary} textAlignVertical="top" style={[s.input, { color: p.foreground, borderColor: withAlpha(p.ornament, 0.5) }]} />
      </Section>
      {failed && <Alert variant="destructive" palette={p} action={<Button variant="outline" size="sm" palette={p} icon="restore" onPress={() => setRound((n) => n + 1)}>{t('common.retry')}</Button>}>{t('halaqat.report.failed')}</Alert>}
      {!!message && <Text accessibilityLiveRegion="polite" style={{ color: p.foreground, fontSize: 13, textAlign: 'center' }}>{message}</Text>}
      <Button size="lg" icon="share" palette={p} block disabled={!image || sharing} onPress={() => void share()}>
        {!image && !failed ? t('halaqat.report.preparing') : image?.action === 'download' ? t('halaqat.report.download') : t('halaqat.report.share')}
      </Button>
    </ScrollView>
  </KeyboardAvoidingView>;
}

/** The image itself, a bound leaf: its head of black leather with their name in gold, whatever the app's theme, to read well wherever it is opened. */
function ReportCard({ report, halaqa, student, index, shape, word }: { report: MonthReport; halaqa: Halaqa; student: Student; index: PlanIndex; shape: QuranShape; word: string }) {
  const p = PAPER, { foil, hide, hideMuted } = gild(p), { size, onLayout } = useSize();
  const attended = report.attendance.present + report.attendance.late;
  const figure = (label: string, value: string, i: number) => <View key={label} style={[s.figure, { borderColor: withAlpha(p.ornament, 0.35), borderStartWidth: i ? 1 : 0 }]}>
    <NativeText style={{ color: p.ornament, fontSize: 34, lineHeight: 38, fontFamily: 'MarkaziSemiBold', textAlign: 'center' }}>{value}</NativeText>
    <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 19, textAlign: 'center' }}>{label}</Text>
  </View>;
  const heading = (title: string, count?: number) => <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
    <Text style={{ flex: 1, color: p.foreground, fontSize: 18, lineHeight: 30, fontFamily: 'ReaderNaskhBold' }}>{title}</Text>
    {count !== undefined && <Text style={{ color: p.ornament, fontSize: 15.5, lineHeight: 25, fontWeight: '700' }}>{t('halaqat.ayahCount', { count })}</Text>}
  </View>;
  const quiet = (text: string, key?: number) => <Text key={key} style={{ color: p.mutedForeground, fontSize: 14.5, lineHeight: 23 }}>{text}</Text>;
  const more = report.fresh.length - MAX_PORTIONS;
  return <MetalContext.Provider value="gold"><View style={{ backgroundColor: p.background }}>
    <View onLayout={onLayout}>
      <Leather palette={p} />
      {size && <Svg aria-hidden width={size.width} height={size.height} style={{ position: 'absolute', left: 0, top: 0 }}><Fillet w={size.width} h={size.height} radius={2} inset={8} color={foil} /></Svg>}
      <View style={{ alignItems: 'center', paddingTop: 24, paddingBottom: 22, paddingHorizontal: 24 }}>
        <Text style={{ color: hideMuted, fontSize: 15, lineHeight: 23, textAlign: 'center' }}>{halaqa.name}</Text>
        <Text style={{ color: foil, fontSize: 30, lineHeight: 50, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{student.name}</Text>
        <Text style={{ color: hide, fontSize: 15.5, lineHeight: 24, textAlign: 'center' }}>{t('halaqat.report.heading', { month: monthName(report.month) })}</Text>
      </View>
    </View>
    <View style={{ height: 1.6, backgroundColor: p.ornament }} />
    <View style={s.body}>
      <View style={{ flexDirection: 'row' }}>
        {figure(t('halaqat.report.attendance'), t('halaqat.report.attended', { attended, total: report.sessions }), 0)}
        {figure(t('halaqat.report.points'), formatNumber(report.points), 1)}
        {figure(t('halaqat.report.memorized'), formatNumber(report.memorized), 2)}
      </View>
      <View>
        {heading(t('halaqat.report.fresh'), report.fresh.length ? report.freshAyahs : undefined)}
        {report.fresh.length ? <>
          {report.fresh.slice(0, MAX_PORTIONS).map((portion, i) => quiet(portionLabel(index, shape, portion), i))}
          {more > 0 && quiet(t('halaqat.report.more', { count: more }))}
        </> : quiet(t('halaqat.report.noFresh'))}
      </View>
      {report.revisedAyahs > 0 && heading(t('halaqat.report.revision'), report.revisedAyahs)}
      {report.recited > 0 && <View style={{ gap: 8 }}>
        {heading(t('halaqat.report.grades'))}
        <View style={{ flexDirection: 'row' }}>{GRADES.map((g) => <View key={g} style={{ flex: 1, alignItems: 'center', gap: 4, opacity: report.grades[g] ? 1 : 0.35 }}>
          <View style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}><View style={StyleSheet.absoluteFill}><GradeGem grade={g} size={40} /></View><NativeText style={{ color: '#FFFFFF', fontSize: 23, lineHeight: 28, fontFamily: 'MarkaziSemiBold' }}>{formatNumber(report.grades[g])}</NativeText></View>
          <Text style={{ color: p.foreground, fontSize: 13.5, lineHeight: 20 }}>{t(`halaqat.grades.${g}`)}</Text>
        </View>)}</View>
        <Text style={{ color: p.mutedForeground, fontSize: 13.5, lineHeight: 21, textAlign: 'center' }}>{t('halaqat.report.marks', { mistakes: report.mistakes, hesitations: report.hesitations })}</Text>
      </View>}
      {!!word && <View style={{ borderTopWidth: 1, borderColor: withAlpha(p.ornament, 0.35), paddingTop: 12 }}><Text style={{ color: p.foreground, fontSize: 17, lineHeight: 29, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{word}</Text></View>}
      <View style={s.brand}><QuranniLogo color={p.ornament} size={18} /><Text style={{ color: p.mutedForeground, fontSize: 13 }}>{t('common.appName')}</Text></View>
    </View>
  </View></MetalContext.Provider>;
}
/** The app's own light colours, in gold. */
const PAPER = gildedPalette(readerThemes.light, 'gold');

const s = StyleSheet.create({
  input: { minHeight: 60, borderBottomWidth: 1.4, paddingHorizontal: 0, paddingVertical: 8, fontSize: 16, lineHeight: 26, fontFamily: 'UiSans', ...rtlInput },
  body: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 16, gap: 18 },
  figure: { flex: 1, minWidth: 0, paddingHorizontal: 4 },
  brand: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
});
