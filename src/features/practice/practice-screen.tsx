import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { Emblem } from '@/components/craft/art';
import { PageBar, Section } from '@/components/craft/page';
import { Setting } from '@/components/craft/surface';
import { useEmbedded } from '@/components/embedded';
import { LeatherBand } from '@/components/gilding/boards';
import { Channel, GoldBar } from '@/components/gilding/metal';
import { Seal } from '@/components/gilding/pieces';
import { RoundFace, roundColors } from '@/components/gilding/round';
import { sheetLine } from '@/components/gilding/sheet';
import { HorizontalControl } from '@/components/swipe-tabs';
import { Alert, Button, Tabs } from '@/components/ui';
import type { PlanIndex } from '@/features/plans/engine';
import { memoryFor, spanCount } from '@/features/plans/memorization';
import { shortDate } from '@/features/plans/presentation';
import { usePlans } from '@/features/plans/provider';
import type { AyahSpan } from '@/features/plans/types';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-chrome';
import { readerLayout } from '@/features/quran-reader/design';
import { gild, type Material } from '@/features/quran-reader/gilding';
import { useQuranFont } from '@/features/quran-reader/hooks/use-quran-font';
import type { Riwayah } from '@/features/quran-reader/riwayat';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { t } from '@/i18n';
import { scopeLabel, usePracticeContent } from './content';
import { ayahOf, chooseExam, choosePlaces, CUE_MODES, EXAM_COUNTS, EXAM_KINDS, examScore, PLACE_COUNTS, placesAt, REACHES, recites, surahQuestionFits, type CueMode, type PracticeOptions } from './engine';
import { GildedPreset } from './gilded-preset';
import { PickEditor } from './pick-editor';
import { CueLeaf, PlaceLine } from './pieces';
import { presetsFor, type Preset } from './presets';
import { MAX_PICKS, placesToReview, placeWeight, type ExamResult, type PracticePick, type PracticeSettings } from './progress';
import { usePractice, useRiwayahPractice } from './provider';
import { RiwayahChoice, usePracticeRiwayah } from './riwayah';
import { useOpenInMushaf } from './session-screen';
import { Memorized, Ways } from './ways';

/** Places to review taken into one session. */
const REVIEW_LIMIT = 20;
/** Where a start was asked from, so a message about it shows there. */
type From = 'presets' | 'picks' | 'review';

/**
 * Choosing a tasmee'. On the leather at the top, how it goes: a tasmee' (the kind of question, how
 * far to recite, how many places) or «اختبار الحفظ» (how many questions). Below, what to recite,
 * each started with a tap: portions offered ready («مقترح لك»), the selections one has saved
 * («مختاراتك»), and the places that need review.
 */
export const QuestionsScreen = () => <Practice questions />;
/** «التسميع»: the ways to work on what is memorized, how it stands, and the places that need review. */
export const PracticeScreen = () => <Practice questions={false} />;

function Practice({ questions }: { questions: boolean }) {
  const params = useLocalSearchParams<{ riwayah?: string; scope?: string }>();
  const { palette: p } = useReadingPreferences();
  const embedded = useEmbedded();
  // Opened from a goal's page, the questions are of that goal's riwayah.
  const { riwayah, choose } = usePracticeRiwayah(params.riwayah);
  const { state, ready, error: storageError, setSettings, savePick, deletePick, begin } = usePractice();
  const record = useRiwayahPractice(riwayah);
  const { memorization, plans, today } = usePlans();
  const { index, error, retry } = usePracticeContent(riwayah);
  const { loaded: fontsLoaded } = useQuranFont(riwayah);
  const settings = state.settings;
  // A goal's «سمّع محفوظك» opens on one's own memorized portions, recited (not the exam).
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current || !ready || !questions) return;
    opened.current = true;
    if (params.scope === 'memorized' && (settings.helper || settings.exam)) setSettings({ ...settings, helper: false, exam: false });
  }, [ready, questions, params.scope, settings, setSettings]);
  const [editing, setEditing] = useState<PracticePick | 'new' | null>(null);
  const [preparing, setPreparing] = useState<string | null>(null);
  const [message, setMessage] = useState<{ from: From; text: string } | null>(null);
  let memorized: AyahSpan[] = [];
  if (index) { try { memorized = memoryFor(memorization, riwayah, index); } catch { memorized = []; } }
  // Listening to someone else: one's own record (memorized portions, places missed) says nothing of them.
  const helper = questions && settings.helper;
  const picks = index && record.total === index.ayahs.length ? record.picks : [];
  const review = helper ? [] : placesToReview(record);
  const presets = index && questions ? presetsFor({ index, memorized, plans, riwayah, review: review.length, helper, today }) : [];
  const options: PracticeOptions = { cue: settings.cue, reach: settings.reach, count: settings.count };
  const change = (value: Partial<PracticeSettings>) => { setMessage(null); setSettings({ ...settings, ...value }); };

  // One's own record favours what one missed; it says nothing of someone else.
  const weight = (i: PlanIndex) => helper ? () => 1 : (ayah: number) => placeWeight(record.places[`${i.ayahs[ayah].surahNumber}:${i.ayahs[ayah].ayahNumber}`], record.sessions);
  const run = (id: string, from: From, pick: (index: PlanIndex) => ReturnType<typeof choosePlaces>, exam: boolean) => {
    if (!index || preparing) return;
    setMessage(null);
    setPreparing(id);
    // Let the card show it is preparing: a large portion takes a moment to search for repeated openings.
    setTimeout(() => {
      const places = pick(index);
      setPreparing(null);
      if (!places.length) { setMessage({ from, text: t('practice.noPlaces') }); return; }
      begin(riwayah, exam ? { ...options, reach: 'ayah', count: places.length } : options, places, index.ayahs.length, { exam, helper });
      router.push('/practice/session');
    }, 30);
  };
  const start = (id: string, from: From, ranges: AyahSpan[]) => {
    if (!index) return;
    // The surah question needs a few surahs to choose among.
    if (!settings.exam && settings.cue === 'surah' && !surahQuestionFits(index, ranges)) { setMessage({ from, text: t('practice.cue.surahScopeStart') }); return; }
    run(id, from, (i) => settings.exam ? chooseExam(i, ranges, settings.examCount, weight(i)) : choosePlaces(i, ranges, options, weight(i)), settings.exam);
  };
  // Places to review were missed in recitation: they are recited again, not asked about.
  const startReview = (from: From) => run('review', from, (i) => placesAt(i, review.slice(0, REVIEW_LIMIT).map(({ key }) => ayahOf(i, key)), { ...options, cue: recites(settings.cue) ? settings.cue : 'complete' }), false);
  const notice = (from: From) => message?.from === from ? <Alert variant="destructive" palette={p}>{message.text}</Alert> : null;

  const setting = (first: boolean, children: ReactNode) => <View style={!first && { borderTopWidth: 1, borderColor: sheetLine(p) }}>{children}</View>;
  const riwayahSetting = <RiwayahChoice value={riwayah} palette={p} onChange={(next) => { setMessage(null); setEditing(null); choose(next); }} />;
  const Frame = embedded ? View : SafeAreaView;
  return <Frame style={{ flex: 1, backgroundColor: p.background }}>
    {!embedded && <PageBar title={questions ? t('practice.questionsTitle') : t('practice.title')} back={questions ? { label: t('common.back'), onPress: () => router.canGoBack() ? router.back() : router.replace('/practice') }
      : { label: t('common.backToReading'), text: t('common.mushaf'), onPress: () => router.dismissTo('/') }} flush palette={p} />}
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
      {questions ? <SessionBoard settings={settings} helper={helper} exams={helper ? [] : record.exams} palette={p} onChange={change} />
        : <Memorized riwayah={riwayah} review={review.length} busy={!!preparing} palette={p} onReview={() => startReview('review')} />}
      <View style={s.content}>
        {storageError && <Alert variant="destructive" palette={p}>{t('practice.storageError')}</Alert>}
        {error && <Alert variant="destructive" palette={p} action={<Button variant="outline" size="sm" palette={p} icon="restore" onPress={retry}>{t('common.retry')}</Button>}>{error}</Alert>}
        {!questions && <Section title={t('practice.ways.title')} palette={p}><Ways palette={p} /></Section>}
        {!index ? !error && <ActivityIndicator color={p.mutedForeground} style={{ marginVertical: 24 }} /> : questions ? <>
          <Section title={t('practice.presets.title')} palette={p}>
            {notice('presets')}
            <Presets presets={presets} index={index} review={review.length} exam={settings.exam} helper={helper} calligraphy={fontsLoaded}
              preparing={preparing} palette={p} onStart={(preset) => preset.kind === 'review' ? startReview('presets') : start(preset.id, 'presets', preset.ranges)} />
          </Section>
          <Section title={t('practice.picks.title')} palette={p}>
            {notice('picks')}
            <View>
              {picks.map((pick) => <PickRow key={pick.id} pick={pick} index={index} exam={settings.exam} helper={helper} preparing={preparing === pick.id} disabled={!!preparing}
                palette={p} onStart={() => start(pick.id, 'picks', pick.ranges)} onEdit={() => setEditing(pick)} />)}
              <NewPick full={picks.length >= MAX_PICKS} detail={picks.length >= MAX_PICKS ? t('practice.picks.full') : picks.length ? undefined : t('practice.picks.firstDetail')} palette={p} onPress={() => setEditing('new')} />
            </View>
          </Section>
        </> : (!!review.length || message?.from === 'review') && <Section title={t('practice.review.title')} palette={p}>
          {notice('review')}
          <ReviewList index={index} riwayah={riwayah} review={review} palette={p} />
        </Section>}
        <View>
          {questions && setting(true, <Setting title={t('practice.helper.title')} detail={helper ? t('practice.helper.otherDetail') : undefined} palette={p}>
            <Tabs role="radio" palette={p} label={t('practice.helper.title')} value={helper ? 'other' : 'self'} onChange={(value) => change({ helper: value === 'other' })}
              options={[{ value: 'self', label: t('practice.helper.self') }, { value: 'other', label: t('practice.helper.other') }] as const} />
          </Setting>)}
          {setting(!questions, riwayahSetting)}
        </View>
      </View>
    </ScrollView>
    {editing && index && <PickEditor index={index} pick={editing === 'new' ? null : editing} memorized={memorized} helper={helper} used={picks.map((x) => x.emblem)} palette={p}
      onClose={() => setEditing(null)}
      onSave={(pick) => { savePick(riwayah, pick, index.ayahs.length); setEditing(null); }}
      onDelete={(id) => { deletePick(riwayah, id); setEditing(null); }} />}
  </Frame>;
}

/**
 * How the session goes, on the leather that heads the page: a tasmee' or the exam; under them, the
 * tasmee's kind of question (each a leaf showing what is read and what is recited), how far to
 * recite and how many places; or the exam's latest results and its questions.
 */
function SessionBoard({ settings, helper, exams, palette: p, onChange }: {
  settings: PracticeSettings; helper: boolean; exams: ExamResult[]; palette: ReaderPalette; onChange: (value: Partial<PracticeSettings>) => void;
}) {
  return <LeatherBand palette={p} style={{ gap: 18, paddingTop: 16, paddingBottom: 22 }}>
    <Tabs role="radio" palette={p} label={t('practice.board.typeLabel')} value={settings.exam ? 'exam' : 'tasmee'} onChange={(value) => onChange({ exam: value === 'exam' })}
      options={[{ value: 'tasmee', label: t('practice.board.tasmee') }, { value: 'exam', label: t('practice.exam.title') }] as const} />
    {settings.exam ? <ExamPart exams={exams} helper={helper} count={settings.examCount} palette={p} onCount={(examCount) => onChange({ examCount })} />
      : <TasmeePart settings={settings} helper={helper} palette={p} onChange={onChange} />}
  </LeatherBand>;
}

/** A choice on the board: its name over it. */
function BoardChoice({ title, palette: p, children }: { title: string; palette: ReaderPalette; children: ReactNode }) {
  return <View style={{ gap: 7 }}><Text style={{ color: gild(p).hide, fontSize: 15.5, lineHeight: 23, fontWeight: '600' }}>{title}</Text>{children}</View>;
}

function TasmeePart({ settings, helper, palette: p, onChange }: { settings: PracticeSettings; helper: boolean; palette: ReaderPalette; onChange: (value: Partial<PracticeSettings>) => void }) {
  const cue = settings.cue, { foil, hide, hideMuted } = gild(p), gap = 7;
  const leaf = Math.min(78, Math.floor((Math.min(useWindowDimensions().width, readerLayout.maxWidth) - 32 - gap * (CUE_MODES.length - 1)) / CUE_MODES.length));
  const detail = (mode: CueMode) => helper ? t(`practice.helper.cue.${mode}Detail`) : t(`practice.cue.${mode}Detail`);
  return <>
    <View style={{ gap: 8 }}>
      <View accessibilityRole="radiogroup" accessibilityLabel={t('practice.cue.title')} style={{ flexDirection: 'row', justifyContent: 'center', gap }}>
        {CUE_MODES.map((mode) => {
          const on = mode === cue;
          return <Pressable key={mode} accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on} accessibilityLabel={t(`practice.cue.${mode}`)}
            accessibilityHint={mode === 'surah' ? `${detail(mode)}. ${t('practice.cue.surahScope')}` : detail(mode)} onPress={() => onChange({ cue: mode })}
            style={({ pressed }) => ({ width: leaf, alignItems: 'center', gap: 6, opacity: pressed ? 0.7 : 1 })}>
            <CueLeaf mode={mode} on={on} width={leaf} palette={p} />
            <Text numberOfLines={1} style={{ color: on ? foil : hide, marginHorizontal: leaf < 56 ? -9 : -4, fontSize: leaf < 62 ? 10.5 : 12.5, lineHeight: 19, fontWeight: on ? '700' : '500', textAlign: 'center' }}>{t(`practice.cue.${mode}`)}</Text>
          </Pressable>;
        })}
      </View>
      <Text accessibilityLiveRegion="polite" style={{ color: hideMuted, fontSize: 14, lineHeight: 22, textAlign: 'center' }}>
        {detail(cue)}{cue === 'surah' ? ` (${t('practice.cue.surahScope')})` : ''}
      </Text>
    </View>
    {recites(cue) && <BoardChoice title={helper ? t('practice.helper.reach') : t('practice.reach.title')} palette={p}>
      <Tabs role="radio" palette={p} label={t('practice.reach.title')} value={settings.reach} onChange={(reach) => onChange({ reach })}
        options={REACHES.map((value) => ({ value, label: t(`practice.reach.${value}`) }))} />
    </BoardChoice>}
    <BoardChoice title={t('practice.count.title')} palette={p}>
      <Tabs role="radio" palette={p} label={t('practice.count.title')} value={String(settings.count)} onChange={(count) => onChange({ count: Number(count) })}
        options={PLACE_COUNTS.map((value) => ({ value: String(value), label: t('practice.count.label', { count: value }) }))} />
    </BoardChoice>
  </>;
}

/** Results kept on the board: the latest, the last one with its score. */
const HISTORY = 8;
const COLUMN = { width: 15, height: 78 } as const;

function ExamPart({ exams, helper, count, palette: p, onCount }: { exams: ExamResult[]; helper: boolean; count: number; palette: ReaderPalette; onCount: (count: number) => void }) {
  const { hide, hideMuted, foil, leather } = gild(p);
  const latest = exams.slice(-HISTORY);
  const last = latest[latest.length - 1];
  const score = last && examScore(last, last.total);
  return <>
    {last && score ? <View style={{ alignItems: 'center', gap: 10 }}>
      <View accessible accessibilityLabel={t('practice.exam.historyLabel', { count: latest.length })} style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 14 }}>
        {latest.map((exam, i) => <Column key={i} share={examScore(exam, exam.total).share} faded={i < latest.length - 1} ground={leather} />)}
      </View>
      <View style={{ alignItems: 'center' }}>
        <Text style={{ color: foil, fontSize: 21, lineHeight: 34, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{t('practice.exam.last', { points: score.points, total: last.total, grade: t(`practice.exam.grades.${score.grade}`) })}</Text>
      </View>
    </View> : <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 12 }}>{EXAM_KINDS.map((kind) => <CueLeaf key={kind} mode={kind} on={false} width={66} palette={p} />)}</View>}
    <Text style={{ color: last ? hideMuted : hide, fontSize: 14.5, lineHeight: 23, textAlign: 'center', alignSelf: 'center', maxWidth: 300 }}>{helper ? t('practice.helper.examDescription') : t('practice.exam.description')}</Text>
    <BoardChoice title={t('practice.exam.countLabel')} palette={p}>
      <Tabs role="radio" palette={p} label={t('practice.exam.countLabel')} value={String(count)} onChange={(value) => onCount(Number(value))}
        options={EXAM_COUNTS.map((value) => ({ value: String(value), label: t('practice.exam.questions', { count: value }) }))} />
    </BoardChoice>
  </>;
}
/** A result as a channel standing in the leather, filled with gold as far as its score. */
function Column({ share, faded, ground }: { share: number; faded: boolean; ground: Material }) {
  const { width: w, height: h } = COLUMN, rim = 1.4, filled = Math.max(w - rim * 2, share * (h - rim * 2));
  // Laid flat and turned to stand: its right end is its foot.
  return <View aria-hidden style={{ width: w, height: h, alignItems: 'center', justifyContent: 'center', direction: 'ltr' }}>
    <View style={{ width: h, height: w, transform: [{ rotate: '90deg' }] }}>
      <View style={{ position: 'absolute', left: 0, top: 0 }}><Channel width={h} height={w} rim={rim} ground={ground} /></View>
      <View style={{ position: 'absolute', right: rim, top: rim, opacity: faded ? 0.62 : 1 }}><GoldBar width={filled} height={w - rim * 2} /></View>
    </View>
  </View>;
}

/** What a start says on a card: a tasmee', the exam, or (listening to someone else) just «ابدأ». */
const action = (exam: boolean, helper: boolean) => exam ? t('practice.presets.exam') : helper ? t('practice.presets.begin') : t('practice.presets.recite');

/** The portions offered ready, as small volumes in a row that scrolls across. */
function Presets({ presets, index, review, exam, helper, calligraphy, preparing, palette: p, onStart }: {
  presets: Preset[]; index: PlanIndex; review: number; exam: boolean; helper: boolean; calligraphy: boolean; preparing: string | null; palette: ReaderPalette; onStart: (preset: Preset) => void;
}) {
  const { width } = useWindowDimensions();
  const card = Math.round(Math.min(184, Math.min(width, readerLayout.maxWidth) * 0.46));
  return <HorizontalControl><ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={card + 12} decelerationRate="fast"
    style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}>
    {presets.map((preset) => <PresetCard key={preset.id} preset={preset} index={index} review={review} width={card} exam={exam} helper={helper} calligraphy={calligraphy}
      preparing={preparing === preset.id} disabled={!!preparing} palette={p} onPress={() => onStart(preset)} />)}
  </ScrollView></HorizontalControl>;
}

function presetText(preset: Preset, index: PlanIndex, review: number) {
  const ayahs = t('practice.scope.ayahs', { count: spanCount(preset.ranges) });
  switch (preset.kind) {
    case 'review': return { title: t('practice.presets.review'), detail: t('practice.presets.reviewDetail', { count: review }) };
    case 'memorized': return { title: t('practice.presets.memorized'), detail: ayahs };
    case 'recent': return { title: t('practice.presets.recent'), detail: scopeLabel(index, preset.ranges) };
    case 'old': return { title: t('practice.presets.old'), detail: scopeLabel(index, preset.ranges) };
    case 'juz': {
      const surahs = new Set(index.ayahs.slice(preset.ranges[0].start, preset.ranges[0].end).map((a) => a.surahNumber)).size;
      return { title: preset.number === 30 ? t('practice.presets.juz30') : t('practice.presets.juz29'), detail: `${t('practice.scope.juz', { juz: preset.number! })} · ${t('practice.presets.surahs', { count: surahs })}` };
    }
    default: return { title: index.surahNames[preset.number!] ?? '', detail: ayahs };
  }
}

function PresetCard({ preset, index, review, width, exam, helper, calligraphy, preparing, disabled, palette: p, onPress }: {
  preset: Preset; index: PlanIndex; review: number; width: number; exam: boolean; helper: boolean; calligraphy: boolean; preparing: boolean; disabled: boolean; palette: ReaderPalette; onPress: () => void;
}) {
  const { title, detail } = presetText(preset, index, review);
  // The review recites its own places, whatever the board says.
  const verb = preset.kind === 'review' ? t('practice.presets.reviewStart') : action(exam, helper);
  const number = preset.kind === 'juz' ? preset.number! : preset.kind === 'review' ? review : null;
  const surah = preset.kind === 'surah' && calligraphy;
  return <Pressable accessibilityRole="button" accessibilityLabel={t('practice.presets.label', { action: verb, title, detail })} disabled={disabled} onPress={onPress}
    style={({ pressed }) => ({ opacity: disabled && !preparing ? 0.6 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] })}>
    <GildedPreset width={width} figure={surah ? { surah: preset.number! } : number !== null ? { number } : preset.kind === 'recent' ? 'star' : preset.kind === 'old' ? 'khatam' : 'bloom'} title={surah ? null : title} detail={detail} action={preparing ? t('practice.presets.preparing') : verb} busy={preparing} palette={p} />
  </Pressable>;
}

/** A saved selection: its mark on a star of leather, its name and what it holds; a tap starts it. */
function PickRow({ pick, index, exam, helper, preparing, disabled, palette: p, onStart, onEdit }: {
  pick: PracticePick; index: PlanIndex; exam: boolean; helper: boolean; preparing: boolean; disabled: boolean; palette: ReaderPalette; onStart: () => void; onEdit: () => void;
}) {
  const label = scopeLabel(index, pick.ranges), ayahs = t('practice.scope.ayahs', { count: spanCount(pick.ranges) });
  const name = pick.name || label;
  return <View style={[s.pick, { borderColor: sheetLine(p) }]}>
    <Pressable accessibilityRole="button" accessibilityLabel={t('practice.picks.startLabel', { action: action(exam, helper), name })} accessibilityHint={pick.name ? label : undefined}
      disabled={disabled} onPress={onStart} onLongPress={onEdit} style={({ pressed }) => [s.pickMain, { opacity: pressed ? 0.7 : disabled && !preparing ? 0.6 : 1 }]}>
      <Seal size={52} on={false} palette={p}><View><Emblem name={pick.emblem} size={22} color={gild(p).foil} /></View></Seal>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={{ color: p.foreground, fontSize: 17.5, lineHeight: 28, fontFamily: 'ReaderNaskhBold' }}>{name}</Text>
        <Text numberOfLines={1} style={{ color: p.mutedForeground, fontSize: 13.5, lineHeight: 20 }}>{pick.name ? label : ayahs}</Text>
      </View>
    </Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel={t('practice.picks.editLabel', { name })} onPress={onEdit} hitSlop={6}
      style={({ pressed }) => [s.edit, { opacity: pressed ? 0.5 : 1 }]}><ReaderIcon name="pencil" color={p.mutedForeground} size={18} /></Pressable>
    <Pressable accessibilityElementsHidden importantForAccessibility="no" disabled={disabled} onPress={onStart} style={({ pressed }) => [s.play, { opacity: pressed ? 0.8 : 1 }]}>
      <RoundFace size={44} palette={p} />
      {preparing ? <ActivityIndicator size="small" color={roundColors().ink} /> : <ReaderIcon name="play" color={roundColors().ink} size={16} />}
    </Pressable>
  </View>;
}
/** A new selection, as another line of the list: an empty star. */
function NewPick({ detail, full, palette: p, onPress }: { detail?: string; full: boolean; palette: ReaderPalette; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={t('practice.picks.new')} accessibilityHint={detail} accessibilityState={{ disabled: full }} disabled={full} onPress={onPress}
    style={({ pressed }) => [s.pickMain, { opacity: full ? 0.55 : pressed ? 0.6 : 1 }]}>
    <Seal size={52} on={false} palette={p}><ReaderIcon name="plus" color={gild(p).foil} size={20} /></Seal>
    <View style={{ flex: 1, minWidth: 0 }}>
      <Text style={{ color: p.foreground, fontSize: 17.5, lineHeight: 28, fontFamily: 'ReaderNaskhBold' }}>{t('practice.picks.new')}</Text>
      {!!detail && <Text style={{ color: p.mutedForeground, fontSize: 13.5, lineHeight: 21 }}>{detail}</Text>}
    </View>
  </Pressable>;
}

/** The places whose last grade was not «أتقنت», each opening the mushaf. */
function ReviewList({ index, riwayah, review, palette: p }: { index: PlanIndex; riwayah: Riwayah; review: ReturnType<typeof placesToReview>; palette: ReaderPalette }) {
  const open = useOpenInMushaf(riwayah);
  const shown = review.slice(0, 5).map((item) => ({ ...item, ayah: ayahOf(index, item.key) })).filter((item) => item.ayah >= 0);
  const more = review.length - shown.length;
  return <View style={{ marginTop: -6 }}>
    {shown.map(({ key, stat, ayah }, i) => <PlaceLine key={key} index={index} ayah={ayah} grade={stat.last} last={i === shown.length - 1 && more <= 0} hint={t('practice.session.open')} palette={p}
      detail={t(stat.last === 'wrong' ? 'practice.review.wrong' : 'practice.review.hesitant', { date: shortDate(stat.date) })} onPress={() => open(index, ayah)} />)}
    {more > 0 && <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 22, paddingTop: 12 }}>{t('practice.review.more', { count: more })}</Text>}
  </View>;
}

const s = StyleSheet.create({
  content: { width: '100%', maxWidth: readerLayout.maxWidth, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 22, gap: 28 },
  pick: { flexDirection: 'row', alignItems: 'center', gap: 4, borderBottomWidth: 1 },
  pickMain: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 74, paddingVertical: 10 },
  play: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  edit: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
});
