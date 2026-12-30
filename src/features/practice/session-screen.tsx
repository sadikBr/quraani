import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, ActivityIndicator, Animated, Platform, Pressable, ScrollView, StyleSheet, Text as NativeText, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useKeepAwakeWhileShown } from '@/hooks/use-keep-awake-while-shown';
import { GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import { ArabicText as Text } from '@/components/arabic-text';
import { Section, SheetTitle } from '@/components/craft/page';
import { OnSurface } from '@/components/craft/surface';
import { ClaspButton, LeafPanel, LeatherHead, LeatherTool, OnLeather } from '@/components/gilding/boards';
import { groundPalette } from '@/components/gilding/context';
import { PageStatusBar } from '@/components/gilding/page-status-bar';
import { LeatherFoot } from '@/components/gilding/sheet';
import { createPager, useRecentre } from '@/components/pager';
import { Alert, Button } from '@/components/ui';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { mixColor, readerLayout, readerShape, withAlpha } from '@/features/quran-reader/design';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-chrome';
import { gild } from '@/features/quran-reader/gilding';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { useQuranFont } from '@/features/quran-reader/hooks/use-quran-font';
import { RIWAYAT, type Riwayah } from '@/features/quran-reader/riwayat';
import type { PlanIndex } from '@/features/plans/engine';
import { dismissError, playFrom, stop, useRecitation } from '@/features/recitation/player';
import { ReciterChip, ReciterPicker, useReciterChoice } from '@/features/recitation/reciter-choice';
import { resolveReciter } from '@/features/recitation/reciter-source';
import { formatList, formatNumber, t } from '@/i18n';
import type { AyahReference, Quran } from '@/lib/quranpedia/types';
import { calligraphyStyle, readerTextLineHeight, surahNameGlyph } from '@/features/quran-reader/utils/reader-typography';
import { answersRight, examScore, recites, GRADES, reshuffled, tally, wordCount, type Grade, type PracticePlace, type Reach } from './engine';
import { usePracticeContent } from './content';
import { AnswerLabel, BoardClasp, GradeCounts, GradeStone, PlaceLine, PlaceName, ScoreBoard } from './pieces';
import { endingText } from './similar';
import { PlaceText, type PlaceFont } from './place-text';
import { placeWords } from './place-view';
import { usePractice, type PracticeSession } from './provider';

/** One place per page: the cue, revealed word by word or all at once, then graded. A summary closes the session. */
export function PracticeSessionScreen() {
  useKeepAwakeWhileShown('practice');
  const { session } = usePractice();
  if (!session) return <NoSession />;
  return <Session key={session.id} session={session} />;
}

/** Opened without a session (the app was restarted, or a link): back to choosing one. */
function NoSession() {
  const { palette: p } = useReadingPreferences();
  useEffect(() => { router.replace('/practice'); }, []);
  return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }} />;
}

/**
 * What to recite at a place, from the place itself: a short ayah may be shown whole, and a place
 * extends past the chosen reach when too few words would be left.
 */
function taskLabel(index: PlanIndex, place: PracticePlace, reach: Reach, helper = false) {
  if (place.kind === 'surah') return t('practice.session.surahQuestion');
  if (place.kind === 'similar') return t('practice.session.similarQuestion');
  // Listening to someone else: the task itself, not an order to the reciter.
  const k = helper ? 'practice.helper' : 'practice.session';
  if (place.kind === 'previous') {
    const from = place.from!;
    const pageStart = reach === 'page' && (from === 0 || index.ayahs[from - 1].pageNumber !== index.ayahs[from].pageNumber);
    return pageStart ? t(`${k}.beforePage`) : t(`${k}.before`, { count: place.ayah - from });
  }
  const whole = place.shown >= wordCount(index, place.ayah);
  const following = place.end - place.ayah - 1;
  const pageEnd = reach === 'page' && index.ayahs[place.end]?.pageNumber !== index.ayahs[place.end - 1].pageNumber;
  if (whole) return pageEnd ? t(`${k}.afterPage`) : t(`${k}.after`, { count: following });
  return pageEnd ? t(`${k}.completePage`) : following ? t(`${k}.completeMore`, { count: following }) : t(`${k}.completeAyah`);
}

/** A grade's name: what the reciter did («أتقنت»), or, listening to someone else, what it was («إتقان»). */
export const gradeName = (grade: Grade, helper = false) => helper ? t(`practice.helper.grades.${grade}`) : t(`practice.session.grades.${grade}`);

/** The place's reference: «سورة البقرة · الآية ٢٥٥». */
export const placeLabel = (index: PlanIndex, ayah: number) => t('practice.review.place', { surah: index.surahNames[index.ayahs[ayah].surahNumber], ayah: index.ayahs[ayah].ayahNumber });
/** Opens a place in the mushaf, in the riwayah it was practised in (the same numbers point elsewhere in another). */
export function useOpenInMushaf(riwayah: Riwayah) {
  const { update } = useReadingPreferences();
  return (index: PlanIndex, ayah: number) => {
    update({ riwayah });
    router.push({ pathname: '/', params: { surah: String(index.ayahs[ayah].surahNumber), ayah: String(index.ayahs[ayah].ayahNumber) } });
  };
}

function Session({ session }: { session: PracticeSession }) {
  const { index: loaded } = usePracticeContent(session.riwayah);
  // The edition changed since the places were chosen: they no longer point where they did.
  if (loaded && loaded.ayahs.length !== session.total) return <NoSession />;
  return <SessionPages session={session} />;
}

function SessionPages({ session }: { session: PracticeSession }) {
  const { palette: p, preferences, dark } = useReadingPreferences();
  const { grade, answer, begin, finishExam } = usePractice();
  const { index, quran, error, retry } = usePracticeContent(session.riwayah);
  // The session's riwayah, drawn as the reader draws it: in the letters, size and spacing chosen
  // for reading, and in the tajweed colours when they are shown.
  const { fontFamily, fontMushafId, display, loaded: fontsLoaded } = useQuranFont(session.riwayah);
  const { fontSize, spacious } = preferences;
  const font = useMemo<PlaceFont>(() => ({ fontFamily, fontMushafId, display, fontSize, lineHeight: readerTextLineHeight(fontSize, spacious) }),
    [fontFamily, fontMushafId, display, fontSize, spacious]);
  const tajweed = preferences.tajweed ? { quran, dark } : undefined;
  const { places, grades, answers, exam, helper } = session;
  const last = places.length;
  const [position, setPosition] = useState(0);
  const [revealed, setRevealed] = useState<number[]>(() => places.map(() => 0));
  const [hinted, setHinted] = useState<boolean[]>(() => places.map(() => false));
  const [helped, setHelped] = useState<boolean[]>(() => places.map(() => false));
  // The stretch this session asked the player for; the player is shared with the reader.
  const { reciter } = useReciterChoice(quran, session.riwayah);
  const [changingReciter, setChangingReciter] = useState(false);
  const [listening, setListening] = useState<{ position: number; to: Pick<AyahReference, 'surahNumber' | 'ayahNumber'> } | null>(null);
  const recitation = useRecitation();
  const [translation] = useState(() => new Animated.Value(0));
  const [pager] = useState(() => createPager(translation));
  const [width, setWidth] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);
  const advance = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  Object.assign(pager.state, { index: position, last, width: width || 360, reduceMotion, onChange: setPosition });
  const words = useMemo(() => index ? places.map((place) => placeWords(index, place)) : [], [index, places]);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => subscription.remove();
  }, []);
  // The incoming page is centred before it paints, and its buttons answer at once.
  useRecentre(translation, position);
  // A pending move after grading belongs to the place it was given on.
  useEffect(() => () => { clearTimeout(advance.current); }, [position]);
  // Listening belongs to one place: moving on, or leaving the session, stops it.
  // Ours while the player still recites that stretch: a recitation started in the reader meanwhile is left alone.
  const owns = !!listening && !!quran && recitation.status !== 'idle' && recitation.mushafId === quran.id
    && recitation.end?.surahNumber === listening.to.surahNumber && recitation.end.ayahNumber === listening.to.ayahNumber;
  const owned = useRef(false);
  useEffect(() => { owned.current = owns; });
  useEffect(() => { if (owns && listening!.position !== position) stop(); }, [owns, listening, position]);
  useEffect(() => () => { if (owned.current) stop(); }, []);

  const place = places[position];
  const total = words[position]?.total ?? 0;
  // Listening to someone else, the whole place is shown at once, to follow the recitation.
  const seen = (i: number) => places[i]?.kind === 'similar' ? answers[i] === null ? 0 : words[i]?.total ?? 0 : helper ? words[i]?.total ?? 0 : revealed[i] ?? 0;
  const shown = seen(position);
  const update = <T,>(list: T[], value: T) => list.map((x, i) => i === position ? value : x);
  const reveal = (unit: 'word' | 'ayah' | 'all') => {
    if (!place || !words[position]) return;
    let next = total;
    if (unit === 'word') next = shown + 1;
    else if (unit === 'ayah') {
      let n = 0;
      for (const a of words[position].ayahs) { n += a.words.length - a.cue; if (n > shown) { next = n; break; } }
    }
    setRevealed(update(revealed, Math.min(total, next)));
    if (unit !== 'all') setHelped(update(helped, true));
  };
  // Where to go once a question is answered: the next; in an exam, the next one still unanswered
  // (after or before it), and the result once none is left.
  const following = () => {
    if (!exam) return position + 1;
    const open = (i: number) => i !== position && grades[i] === null;
    for (let i = position + 1; i < last; i++) if (open(i)) return i;
    for (let i = 0; i < position; i++) if (open(i)) return i;
    return last;
  };
  const choose = (value: Grade) => {
    const first = grades[position] === null;
    if (exam && session.recorded) return;
    grade(position, value);
    clearTimeout(advance.current);
    if (first) { const next = following(); advance.current = setTimeout(() => pager.go(next), 450); }
  };
  // A surah question: the choice is shown right or wrong a moment before moving on.
  const pick = (chosen: number) => {
    if (answers[position] !== null) return;
    answer(position, chosen);
    clearTimeout(advance.current);
    // A similar ayah mistaken for another: where the other is stays to be read.
    if (place?.kind === 'similar' && !answersRight(place, chosen)) return;
    const next = following();
    advance.current = setTimeout(() => pager.go(next), 1400);
  };
  const listen = () => {
    if (!index || !quran || !place) return;
    if (owns && listening!.position === position && recitation.status !== 'paused') { stop(); setListening(null); return; }
    // What was recited: the rest of the cue's ayah and on; in «ما قبلها», up to and through the cue; the ayah asked about.
    const [from, to] = place.kind === 'previous' ? [place.from!, place.ayah] : !recites(place.kind) ? [place.ayah, place.ayah]
      : [place.shown >= words[position].ayahs[0].words.length ? place.ayah + 1 : place.ayah, place.end - 1];
    setListening({ position, to: index.ayahs[to] });
    void playFrom({ quran, reciter: () => resolveReciter(quran.riwayah.id, preferences.reciters[session.riwayah]), from: index.ayahs[from], to: index.ayahs[to], repeat: 1 });
  };
  // An exam's result is saved once every question is answered, wherever that happens.
  const finished = grades.every((g) => g !== null);
  useEffect(() => { if (exam && finished && !session.recorded) finishExam(); }, [exam, finished, session.recorded, finishExam]);
  const close = () => router.canGoBack() ? router.back() : router.replace('/practice');
  const pages = [position - 1, position, position + 1].filter((i) => i >= 0 && i <= last);
  const title = exam ? t('practice.exam.title') : t('practice.title'), riwayah = t('practice.riwayah', { riwayah: RIWAYAT[session.riwayah].label });
  return <GestureHandlerRootView style={{ flex: 1 }}><SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <PageStatusBar />
    <OnLeather><View style={s.header}>
      <LeatherHead palette={p} />
      <SheetTitle title={title} subtitle={helper ? formatList([riwayah, t('practice.helper.badge')]) : riwayah} palette={groundPalette(p, 'leather')} onClose={close} closeLabel={exam ? t('practice.exam.close') : t('practice.session.close')} />
      <Studs grades={grades} current={position} palette={p} onSelect={setPosition} />
    </View></OnLeather>
    {error && <View style={s.notice}><Alert variant="destructive" palette={p} action={<Button variant="outline" size="sm" palette={p} icon="restore" onPress={retry}>{t('common.retry')}</Button>}>{error}</Alert></View>}
    {!!listening && recitation.error && <View style={s.notice}><Alert variant="destructive" palette={p} action={<Button variant="outline" size="sm" palette={p} onPress={dismissError}>{t('common.close')}</Button>}>{recitation.error}</Alert></View>}
    {!index ? <View style={s.loading}>{!error && <ActivityIndicator color={p.mutedForeground} />}</View> : <GestureDetector gesture={pager.pan}>
      <View style={s.pager} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {pages.map((page) => {
          const offset = page - position;
          return <Animated.View key={page} pointerEvents={offset ? 'none' : 'auto'} accessibilityElementsHidden={!!offset} importantForAccessibility={offset ? 'no-hide-descendants' : 'auto'}
            {...(Platform.OS === 'web' && offset ? { 'aria-hidden': true, inert: true } : {})}
            style={[StyleSheet.absoluteFill, { transform: [{ translateX: Animated.add(translation, -offset * (width || 360)) }] }]}>
            {page < last
              ? <PlacePage index={index} place={places[page]} position={page} total={last} revealed={seen(page)} complete={seen(page) >= (words[page]?.total ?? 0)} helped={helped[page]}
                hinted={hinted[page]} grade={grades[page]} answered={answers[page] !== null} exam={exam} helper={helper} reach={exam ? 'ayah' : session.options.reach} riwayah={session.riwayah} font={font} tajweed={tajweed} palette={p}
                playing={owns && listening!.position === page && recitation.status !== 'paused'} canListen={!!quran}
                onHint={() => setHinted(hinted.map((x, i) => i === page ? true : x))} onListen={listen}
                reciter={reciter?.name} onReciter={() => setChangingReciter(true)}
                onPrevious={page > 0 ? () => pager.go(page - 1) : undefined} onNext={() => pager.go(page + 1)} />
              : exam ? <ExamSummary key={String(position === last)} index={index} session={session} palette={p} onPrevious={() => pager.go(last - 1)}
                onUnanswered={() => pager.go(grades.findIndex((g) => g === null))}
                onRetry={(again) => begin(session.riwayah, { ...session.options, reach: 'ayah' }, reshuffled(again), session.total, { counted: false, helper })} onClose={close} />
                : <Summary index={index} session={session} palette={p} onPrevious={() => pager.go(last - 1)}
                  onRetry={(again) => begin(session.riwayah, session.options, reshuffled(again), session.total, { counted: false, helper })} onClose={close} />}
          </Animated.View>;
        })}
      </View>
    </GestureDetector>}
    {index && place ? place.kind === 'similar'
      ? <EndingChoices index={index} place={place} chosen={answers[position]} font={font} helper={helper} palette={p} onChoose={pick} />
      : place.kind === 'surah'
      ? <SurahChoices index={index} place={place} chosen={answers[position]} calligraphy={fontsLoaded} helper={helper} palette={p} onChoose={pick} />
      : <Controls revealed={shown} total={total} grade={grades[position]} helped={helped[position]} exam={exam} helper={helper} locked={exam && session.recorded} palette={p} onReveal={reveal} onGrade={choose} position={position} />
      : !index && <View style={s.controlsSpacer} />}
    {changingReciter && quran && <ReciterPicker quran={quran} riwayah={session.riwayah} palette={p} onClose={() => setChangingReciter(false)} />}
  </SafeAreaView></GestureHandlerRootView>;
}

/**
 * The places as studs along the leather, on one thread: each set with the stone of its grade once
 * given, the current one ringed in gold; tapping one opens it.
 */
function Studs({ grades, current, palette: p, onSelect }: { grades: (Grade | null)[]; current: number; palette: ReaderPalette; onSelect: (index: number) => void }) {
  const { foil, leather } = gild(p), many = grades.length > 12, size = many ? 12 : 16;
  return <View style={s.studs} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" {...(Platform.OS === 'web' ? { 'aria-hidden': true } : {})}>
    <View style={[s.thread, { backgroundColor: withAlpha(foil, 0.45) }]} />
    {grades.map((g, i) => <Pressable key={i} onPress={() => onSelect(i)} hitSlop={{ top: 10, bottom: 10 }} style={s.stud}>
      <View style={[s.ring, i === current && { backgroundColor: leather.base, borderColor: foil }, { width: size + 8, height: size + 8 }]}>
        {g ? <GradeStone grade={g} size={size}><View /></GradeStone> : <View style={{ width: size - 3, height: size - 3, borderRadius: size, backgroundColor: i === current ? foil : mixColor(leather.base, leather.dark, 0.35), borderWidth: 1.2, borderColor: foil }} />}
      </View>
    </Pressable>)}
  </View>;
}

function PlacePage({ index, place, position, total, revealed, complete, helped, hinted, grade, answered, exam, helper, reach, riwayah, font, tajweed, palette: p, playing, canListen, reciter, onHint, onListen, onReciter, onPrevious, onNext }: {
  index: PlanIndex; place: PracticePlace; position: number; total: number; revealed: number; complete: boolean; helped: boolean; hinted: boolean; grade: Grade | null;
  answered: boolean; exam: boolean; helper: boolean; reach: Reach; riwayah: Riwayah; font: PlaceFont; tajweed?: { quran: Quran | undefined; dark: boolean }; palette: ReaderPalette;
  playing: boolean; canListen: boolean; reciter?: string; onHint: () => void; onListen: () => void; onReciter: () => void; onPrevious?: () => void; onNext: () => void;
}) {
  const scroll = useRef<ScrollView>(null);
  const viewHeight = useRef(0);
  // On a very short screen the ayah comes first.
  const roomy = useWindowDimensions().height > 640;
  const asked = !recites(place.kind);
  const previous = place.kind === 'previous';
  // The answer is checked: everything revealed, or the surah chosen.
  const checked = asked ? answered : complete;
  // The reference gives the surah away, and an exam gives no hints: it shows once checked (or when the cue needs it).
  const showHint = checked || place.kind === 'similar' || (!asked && (place.surah || (!exam && hinted)));
  const label = placeLabel(index, place.ayah);
  const open = useOpenInMushaf(riwayah);
  const head = <View style={s.cardHead}>
    <PageArrow label={t('practice.session.previous')} reversed onPress={onPrevious} palette={p} />
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 21 }}>{exam ? t('practice.exam.position', { position: position + 1, total }) : t('practice.session.position', { position: position + 1, total })}</Text>
      <Text accessibilityRole="header" style={{ color: p.foreground, fontSize: 19, lineHeight: 32, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{taskLabel(index, place, reach, helper)}</Text>
    </View>
    <PageArrow label={t('practice.session.next')} onPress={onNext} palette={p} />
  </View>;
  const body = <>
    {/* Not scrolled to the text when a tap gives its web view (tajweed) focus, on Android. */}
    <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={s.textArea} showsVerticalScrollIndicator={false} scrollsChildToFocus={false}
      onLayout={(e) => { viewHeight.current = e.nativeEvent.layout.height; }}
      onContentSizeChange={() => {
        // Word by word, follow the reading; everything at once, go back to its start to check it.
        // In «ما قبلها» the reading grows above the cue: it is followed as it is laid out.
        if (!revealed) return;
        if (complete && !helped) scroll.current?.scrollTo({ y: 0, animated: true }); else if (!previous) scroll.current?.scrollToEnd({ animated: true });
      }}>
      <PlaceText source={index} place={place} revealed={revealed} markers={showHint || revealed > 0} font={font} tajweed={tajweed} palette={p} background={p.background} ghost={exam} marked={helper}
        onRecited={previous ? (bottom) => {
          if (revealed && !(complete && !helped)) scroll.current?.scrollTo({ y: Math.max(0, bottom - viewHeight.current + 24), animated: true });
        } : undefined} />
    </ScrollView>
    <View style={s.cardFoot}>
      {showHint ? <View accessible accessibilityLabel={label} style={{ alignItems: 'center' }}>
        <PlaceName index={index} ayah={place.ayah} size={27} palette={p} />
        {place.surah && !checked && !asked && <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 20, textAlign: 'center' }}>{t('practice.session.named')}</Text>}
      </View> : !exam && !asked ? <Button variant="ghost" size="sm" palette={p} icon="hint" label={t('practice.session.hintLabel')} onPress={onHint}>{t('practice.session.hint')}</Button> : null}
      {checked && <View style={s.footActions}>
        <Button variant="ghost" size="sm" palette={p} icon={playing ? 'pause' : 'headphones'} disabled={!canListen} label={playing ? t('practice.session.stopListening') : t('practice.session.listenLabel')} onPress={onListen}>{t('practice.session.listen')}</Button>
        <Button variant="ghost" size="sm" palette={p} icon="book" label={t('practice.session.openLabel', { place: label })} onPress={() => open(index, place.ayah)}>{t('practice.session.open')}</Button>
      </View>}
      {checked && canListen && !!reciter && roomy && <ReciterChip name={reciter} palette={p} onPress={onReciter} />}
    </View>
  </>;
  return <View style={s.page}><LeafPanel palette={p} bare style={{ flex: 1 }} contentStyle={{ flex: 1, gap: 4 }}><OnSurface>{head}{body}</OnSurface></LeafPanel></View>;
}

/**
 * The surah question's choices, below the ayah: each surah's name in the mushaf's calligraphy, in
 * the frame of a surah title. Once one is chosen, the right one is marked, and a wrong choice too.
 */
function SurahChoices({ index, place, chosen, calligraphy, helper, palette: p, onChoose }: {
  index: PlanIndex; place: PracticePlace; chosen: number | null; calligraphy: boolean; helper: boolean; palette: ReaderPalette; onChoose: (surah: number) => void;
}) {
  const own = index.ayahs[place.ayah].surahNumber;
  const choices = place.choices ?? [own];
  const answered = chosen !== null;
  return <LeatherFoot palette={p} style={s.foot}>
    <View style={s.choices} accessibilityRole="radiogroup" accessibilityLabel={t('practice.session.surahQuestion')}>
      {choices.map((surah, i) => {
        const right = answered && surah === own, wrong = answered && surah === chosen && surah !== own, name = index.surahNames[surah];
        return <Pressable key={surah} accessibilityRole="radio" accessibilityState={{ checked: right || wrong, disabled: answered }} aria-checked={right || wrong} disabled={answered} onPress={() => onChoose(surah)}
          accessibilityLabel={t('practice.session.choiceLabel', { surah: name, position: i + 1, total: choices.length })} style={({ pressed }) => ({ width: '48%', opacity: pressed ? 0.75 : 1 })}>
          <AnswerLabel state={right ? 'right' : wrong ? 'wrong' : answered ? 'idle' : 'open'} height={58} palette={p}>{(ink) => calligraphy
            ? <Text style={[calligraphyStyle(30), { color: ink, textAlign: 'center' }]}>{surahNameGlyph(surah)}</Text>
            : <Text style={{ color: ink, fontSize: 17, lineHeight: 28, fontWeight: '600', textAlign: 'center' }}>{name}</Text>}</AnswerLabel>
        </Pressable>;
      })}
    </View>
    <Verdict right={answered && chosen === own} palette={p}>{!answered ? '' : chosen !== own ? t('practice.session.wrongAnswer', { surah: index.surahNames[own] }) : helper ? t('practice.helper.right') : t('practice.session.right')}</Verdict>
  </LeatherFoot>;
}
/** Under the answers, how the one chosen was. */
function Verdict({ right, palette: p, children }: { right: boolean; palette: ReaderPalette; children: string }) {
  const { foil, hide } = gild(p);
  return <Text accessibilityLiveRegion="polite" style={{ color: right ? foil : hide, fontSize: 17, lineHeight: 28, minHeight: 28, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{children}</Text>;
}

/**
 * Similar ayahs: the ways on, each on its own line in the Quran's letters. Once one is chosen the
 * right one is marked, and under a wrong one, the place its words belong to.
 */
function EndingChoices({ index, place, chosen, font, helper, palette: p, onChoose }: {
  index: PlanIndex; place: PracticePlace; chosen: number | null; font: PlaceFont; helper: boolean; palette: ReaderPalette; onChoose: (ayah: number) => void;
}) {
  const endings = place.endings ?? [];
  const answered = chosen !== null, right = chosen === place.ayah;
  return <LeatherFoot palette={p} style={s.foot}>
    <View style={{ gap: 10, alignSelf: 'stretch' }} accessibilityRole="radiogroup" accessibilityLabel={t('practice.session.similarQuestion')}>
      {endings.map((ending, i) => {
        const own = ending.ayah === place.ayah, picked = ending.ayah === chosen, text = endingText(index, ending);
        return <Pressable key={ending.ayah} accessibilityRole="radio" accessibilityState={{ checked: picked, disabled: answered }} aria-checked={picked} disabled={answered}
          accessibilityLabel={t('practice.session.endingLabel', { text, position: i + 1, total: endings.length })} onPress={() => onChoose(ending.ayah)} style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}>
          <AnswerLabel state={answered && own ? 'right' : picked ? 'wrong' : answered ? 'idle' : 'open'} height={56} palette={p}>{(ink) =>
            <NativeText numberOfLines={1} adjustsFontSizeToFit style={{ alignSelf: 'stretch', marginHorizontal: 22, fontFamily: font.fontFamily, fontSize: 22, lineHeight: 42, color: ink, textAlign: 'center', writingDirection: 'rtl' }}>{font.display(text)}</NativeText>}</AnswerLabel>
        </Pressable>;
      })}
    </View>
    <Verdict right={right} palette={p}>{!answered ? '' : right ? helper ? t('practice.helper.right') : t('practice.session.right') : t('practice.session.similarWrong', { place: placeLabel(index, chosen) })}</Verdict>
  </LeatherFoot>;
}

function PageArrow({ label, onPress, reversed = false, palette: p }: { label: string; onPress?: () => void; reversed?: boolean; palette: ReaderPalette }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={!onPress} onPress={onPress} hitSlop={6}
    style={({ pressed }) => [s.arrow, { opacity: onPress ? 1 : 0.25, backgroundColor: pressed ? p.accent : 'transparent' }]}>
    <View style={reversed ? { transform: [{ rotate: '180deg' }] } : undefined}><ReaderIcon name="chevron" color={p.mutedForeground} size={18} /></View>
  </Pressable>;
}

/** Below the card: reveal while reciting, then grade once everything is shown. */
function Controls({ revealed, total, grade, helped, exam, helper, locked, position, palette: p, onReveal, onGrade }: {
  revealed: number; total: number; grade: Grade | null; helped: boolean; exam: boolean; helper: boolean; locked: boolean; position: number; palette: ReaderPalette;
  onReveal: (unit: 'word' | 'ayah' | 'all') => void; onGrade: (grade: Grade) => void;
}) {
  const { hide, hideMuted, foil } = gild(p), narrow = useWindowDimensions().width < 380;
  // An exam gives no word-by-word help: recite, then see the answer whole.
  if (revealed < total) return <LeatherFoot palette={p} style={s.foot}>
    {exam ? <>
      <Text style={{ color: hide, fontSize: 15.5, lineHeight: 24, textAlign: 'center' }}>{t('practice.exam.instruction')}</Text>
      <ClaspButton label={t('practice.exam.show')} icon="eye" onPress={() => onReveal('all')} palette={p} />
    </> : <View style={s.reveal}>
      <LeatherTool icon="word" label={t('practice.session.wordLabel')} onPress={() => onReveal('word')} palette={p}>{t('practice.session.word')}</LeatherTool>
      <ClaspButton label={t('practice.session.all')} compact={narrow} icon="eye" onPress={() => onReveal('all')} palette={p} />
      <LeatherTool icon="lines" label={t('practice.session.ayahLabel')} onPress={() => onReveal('ayah')} palette={p}>{t('practice.session.ayah')}</LeatherTool>
    </View>}
  </LeatherFoot>;
  const question = helper ? t('practice.helper.question') : t('practice.session.question');
  return <LeatherFoot palette={p} style={s.foot}>
    <Text style={{ color: hide, fontSize: 18, lineHeight: 29, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{question}</Text>
    <View style={s.grades} accessibilityRole="radiogroup" accessibilityLabel={question}>
      {GRADES.map((g) => {
        const selected = grade === g;
        return <Pressable key={g} accessibilityRole="radio" accessibilityState={{ checked: selected, disabled: locked }} aria-checked={selected} disabled={locked}
          accessibilityLabel={t('practice.session.gradeLabel', { grade: gradeName(g, helper), position: position + 1 })} onPress={() => onGrade(g)}
          style={({ pressed }) => [s.grade, { opacity: grade && !selected ? 0.5 : pressed ? 0.75 : 1 }]}>
          <View style={[s.gradeRing, { borderColor: selected ? foil : 'transparent' }]}><GradeStone grade={g} size={54} /></View>
          <Text style={{ color: selected ? foil : hide, fontSize: 15, lineHeight: 22, fontWeight: '600' }}>{gradeName(g, helper)}</Text>
        </Pressable>;
      })}
    </View>
    {helped && !grade && <Text style={{ color: hideMuted, fontSize: 13.5, lineHeight: 20, textAlign: 'center' }}>{t('practice.session.usedHints')}</Text>}
  </LeatherFoot>;
}

/** What a session comes to: its board and clasp, how many of each grade, then the places to go back to. */
function Results({ index, session, board, title, detail, note, onRetry, onPrevious, onClose, palette: p }: {
  index: PlanIndex; session: PracticeSession; board: ReactNode; title?: string; detail?: string; /** Under the title of the places missed. */ note?: string; onRetry: (places: PracticePlace[]) => void; onPrevious: () => void; onClose: () => void; palette: ReaderPalette;
}) {
  const { helper, grades, places } = session, open = useOpenInMushaf(session.riwayah);
  const missed = places.flatMap((place, i) => grades[i] === 'wrong' || grades[i] === 'hesitant' ? [{ place, grade: grades[i] }] : []);
  return <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 28 }}>
    {board}
    {missed.length ? <BoardClasp label={helper ? t('practice.helper.retry') : t('practice.summary.retry')} icon="restore" onPress={() => onRetry(missed.map((x) => x.place))} palette={p} />
      : <BoardClasp label={t('practice.summary.finish')} onPress={onClose} palette={p} />}
    <View style={s.results}>
      {(!!title || !!detail) && <View>
        {!!title && <Text style={{ color: p.foreground, fontSize: 24, lineHeight: 40, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{title}</Text>}
        {!!detail && <Text style={{ color: p.mutedForeground, fontSize: 14.5, lineHeight: 23, textAlign: 'center' }}>{detail}</Text>}
      </View>}
      <GradeCounts counts={tally(grades)} name={(g) => gradeName(g, helper)} palette={p} />
      {!!missed.length && <Section title={helper ? t('practice.helper.review') : t('practice.summary.review')} palette={p}>
        {!!note && <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 22, marginTop: -8 }}>{note}</Text>}
        <View style={{ marginTop: -6 }}>{missed.map(({ place, grade }, i) => <PlaceLine key={place.key} index={index} ayah={place.ayah} grade={grade!} last={i === missed.length - 1} hint={t('practice.session.open')} palette={p}
          detail={formatList([gradeName(grade!, helper), t(`practice.cue.${place.kind}`)])} onPress={() => open(index, place.ayah)} />)}</View>
      </Section>}
      <View style={{ gap: 4 }}>
        {!!missed.length && <Button variant="outline" palette={p} block onPress={onClose}>{t('practice.summary.finish')}</Button>}
        <Button variant="ghost" palette={p} block onPress={onPrevious}>{t('practice.session.previous')}</Button>
      </View>
    </View>
  </ScrollView>;
}

function Summary({ index, session, palette: p, onPrevious, onRetry, onClose }: {
  index: PlanIndex; session: PracticeSession; palette: ReaderPalette; onPrevious: () => void; onRetry: (places: PracticePlace[]) => void; onClose: () => void;
}) {
  const { helper } = session, counts = tally(session.grades), total = session.places.length, ungraded = total - counts.graded;
  const answers = session.places.every((place) => !recites(place.kind));
  return <Results index={index} session={session} palette={p} onPrevious={onPrevious} onRetry={onRetry} onClose={onClose} note={helper ? t('practice.helper.notRecorded') : undefined}
    title={counts.good === total ? helper ? t('practice.helper.perfect') : t('practice.summary.perfect') : helper ? t('practice.helper.done') : t('practice.summary.done')}
    detail={ungraded ? t('practice.summary.ungraded', { count: ungraded }) : undefined}
    board={<ScoreBoard value={counts.good / total} figure={formatNumber(counts.good)} below={t('practice.exam.outOf', { total })} palette={p}
      above={answers ? helper ? t('practice.helper.right') : t('practice.session.right') : gradeName('good', helper)}
      label={t(answers ? helper ? 'practice.helper.rightScore' : 'practice.summary.rightScore' : helper ? 'practice.helper.score' : 'practice.summary.score', { good: counts.good, total })} />} />;
}

/**
 * The end of an exam: the score in the middle of the board, with the grade it earns, as a teacher
 * marks a recitation; then the places to revise. Questions left unanswered come first.
 */
function ExamSummary({ index, session, palette: p, onPrevious, onUnanswered, onRetry, onClose }: {
  index: PlanIndex; session: PracticeSession; palette: ReaderPalette; onPrevious: () => void; onUnanswered: () => void; onRetry: (places: PracticePlace[]) => void; onClose: () => void;
}) {
  const counts = tally(session.grades), total = session.places.length, unanswered = total - counts.graded, { helper } = session;
  const { points, grade } = examScore(counts, total), gradeWord = t(`practice.exam.grades.${grade}`);
  if (unanswered) return <View style={{ flex: 1 }}>
    <ScoreBoard value={counts.graded / total} above={t('practice.exam.answered')} figure={formatNumber(counts.graded)} below={t('practice.exam.outOf', { total })} label={t('practice.exam.unanswered', { count: unanswered })} palette={p} />
    <BoardClasp label={t('practice.exam.toUnanswered')} onPress={onUnanswered} palette={p} />
    <View style={s.results}>
      <Text style={{ color: p.foreground, fontSize: 18, lineHeight: 30, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{t('practice.exam.unanswered', { count: unanswered })}</Text>
      <Button variant="ghost" palette={p} block onPress={onClose}>{t('practice.summary.finish')}</Button>
    </View>
  </View>;
  return <Results index={index} session={session} palette={p} onPrevious={onPrevious} onRetry={onRetry} onClose={onClose} note={helper ? t('practice.helper.notRecorded') : undefined}
    board={<ScoreBoard value={points / total} above={gradeWord} figure={formatNumber(points)} below={t('practice.exam.outOf', { total })} label={t('practice.exam.scoreLabel', { points, total, grade: gradeWord })} palette={p} />} />;
}

const s = StyleSheet.create({
  header: { width: '100%', maxWidth: readerLayout.maxWidth, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 6, paddingBottom: 14, gap: 8, zIndex: 1 },
  studs: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 26 },
  stud: { flexShrink: 1, alignItems: 'center', justifyContent: 'center' },
  ring: { alignItems: 'center', justifyContent: 'center', borderRadius: 20, borderWidth: 1.6, borderColor: 'transparent' },
  thread: { position: 'absolute', start: 10, end: 10, height: 1.2, top: 12.4 },
  notice: { width: '100%', maxWidth: readerLayout.maxWidth, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 10 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  pager: { flex: 1, overflow: 'hidden', width: '100%', maxWidth: readerLayout.maxWidth, alignSelf: 'center' },
  page: { flex: 1, paddingHorizontal: 12, paddingTop: 12, paddingBottom: 12 },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 54, marginHorizontal: -8 },
  cardFoot: { alignItems: 'center', gap: 4 },
  footActions: { flexDirection: 'row', gap: 4, justifyContent: 'center' },
  arrow: { width: 40, height: 40, borderRadius: readerShape.pill, alignItems: 'center', justifyContent: 'center' },
  textArea: { flexGrow: 1, justifyContent: 'center', paddingVertical: 12 },
  foot: { width: '100%', maxWidth: readerLayout.maxWidth, alignSelf: 'center', paddingTop: 12, paddingBottom: 14, minHeight: 92, justifyContent: 'center' },
  reveal: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  choices: { alignSelf: 'stretch', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  grades: { flexDirection: 'row', justifyContent: 'center', gap: 22 },
  grade: { alignItems: 'center', gap: 4, minWidth: 78 },
  gradeRing: { padding: 3, borderRadius: 40, borderWidth: 2 },
  results: { paddingHorizontal: 16, paddingTop: 20, gap: 26 },
  controlsSpacer: { height: 100 },
});
