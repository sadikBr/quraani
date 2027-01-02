import { readingPalette, darkHead } from '../../gilding';
import { loadTajweedFont } from '../../services/tajweed-service';
import { TajweedQuranPage } from './tajweed-quran-page';
import { ArabicText as Text } from '@/components/arabic-text';
import { Niche } from '@/components/craft/art';
import { recentre } from '@/components/pager';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, ActivityIndicator, Animated, Easing, PanResponder, Platform, ScrollView, StatusBar as NativeStatusBar, StyleSheet, View } from 'react-native';
import { SafeAreaView, initialWindowMetrics, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useReaderContent } from '../../hooks/use-reader-content';
import { useQuranFont } from '../../hooks/use-quran-font';
import { useReadingPosition } from '../../hooks/use-reading-position';
import { deferPrintedPagePreparation, getCachedPrintedPage, preloadPrintedPages, setPrintedPageInteraction, waitForPagePreparation } from '../../services/printed-page-service';
import { preloadPrintedImage } from '../../services/printed-page-render';
import { ayahDestination, preloadPageNumbers, swipePageDelta } from '../../utils/navigation';
import { paginateByThumun, readerPaging, thumunName } from '../../utils/thumun-pages';
import { RIWAYAT } from '../../riwayat';
import type { ReaderPaging } from '../../types/reader';
import type { ReaderPalette } from '../../theme';
import { ReaderIcon, type ReaderIconName } from '../ui/reader-chrome';
import { AyahActionSheet } from './ayah-action-sheet';
import { TajweedRuleDialog } from './tajweed-rule-dialog';
import type { TajweedRun } from '../../utils/tajweed';
import { ayahKey } from '../../utils/references';
import type { Ayah, AyahReference } from '@/lib/quranpedia/types';
import { QuranPage } from './quran-page';
import { PrintedQuranPage } from './printed-quran-page';
import { PageAsText } from './page-as-text';
import { useOffline } from '@/features/offline/store';
import { ReaderButton } from './reader-button';
import { ReaderDrawer } from './reader-drawer';
import { HoldTextPreferences, useReadingPreferences } from '../../state/reading-preferences-provider';
import { Stack, router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { useKeepAwakeWhileShown } from '@/hooks/use-keep-awake-while-shown';
import { indexRouteDestination } from '../../utils/reader-index';
import { ReaderControls } from './reader-controls';
import { createPagePractice, practiceVisibility, revealNext } from '../../utils/page-practice';
import { reserveReadingInsets } from '../../utils/reading-insets';
import { PlanReadingControls, PlanReadingEnd, PlanReadingFinish, PlanReadingOpening, usePlanReadingActions } from '@/features/plans/plan-reading-controls';
import { usePlans } from '@/features/plans/provider';
import { createReadingSession } from '@/features/plans/reading-session';
import { RecitationBar } from '@/features/recitation/recitation-bar';
import { stop as stopRecitation, useRecitation, type RecitationKind } from '@/features/recitation/player';
import { ReciterPicker } from '@/features/recitation/reciter-choice';
import { useListen, useWholeSurahs } from '@/features/recitation/use-listen';
import { useReadingPlaces } from '../../state/reading-places-provider';
import { ElsewhereOffer } from './elsewhere-offer';
import { useCountsAsReading } from '@/features/activity/provider';
import { t } from '@/i18n';

const NONE: ReadonlySet<number> = new Set();

export function ReaderScreen() {
  useKeepAwakeWhileShown('reader');
  // Under the settings, the pages are not laid out again at every step of a size or letter change.
  const focused = useIsFocused();
  // A few minutes in the mushaf make the day one of the user's days («مواظبتك»).
  useCountsAsReading(focused);
  return <HoldTextPreferences held={!focused}><PagedReaderScreen /></HoldTextPreferences>;
}

/** A reader per riwayah, goal reading and paging (taken with the text choices it is shown in). */
function PagedReaderScreen() {
  const { preferences } = useReadingPreferences();
  const { plan, planCycle, planSlot } = useLocalSearchParams<{ plan?: string; planCycle?: string; planSlot?: string }>();
  const paging = readerPaging(preferences, !!plan);
  return <RiwayahReaderScreen key={`${preferences.riwayah}:${paging}:${plan ?? ''}:${planCycle ?? ''}:${planSlot ?? ''}`} paging={paging} />;
}

function RiwayahReaderScreen({ paging }: { paging: ReaderPaging }) {
  const focused = useIsFocused();
  const insets = useSafeAreaInsets();
  // Initial metrics can precede Android's camera-cutout measurement. Accept later
  // increases, but never shrink the reserved area when system bars disappear.
  const [readingInsets, setReadingInsets] = useState(() => ({
    top: Math.max(insets.top, initialWindowMetrics?.insets.top ?? 0, Platform.OS === 'android' ? NativeStatusBar.currentHeight ?? 0 : 0),
    bottom: Math.max(insets.bottom, initialWindowMetrics?.insets.bottom ?? 0),
  }));
  const reservedInsets = reserveReadingInsets(readingInsets, insets);
  if (Platform.OS !== 'web' && reservedInsets !== readingInsets) setReadingInsets(reservedInsets);
  const topInset = Platform.OS === 'web' ? insets.top : reservedInsets.top;
  const bottomInset = Platform.OS === 'web' ? insets.bottom : reservedInsets.bottom;
  const { surah: targetSurah, ayah: targetAyah, plan: planId, planCycle, planSlot } = useLocalSearchParams<{ surah?: string; ayah?: string; plan?: string; planCycle?: string; planSlot?: string }>();
  const { content, error, refresh } = useReaderContent();
  // What the reader pages: the content, or (Warsh) its view a thumun to a page. The rest of the app,
  // goal readings and listening keep the mushaf's pages.
  const data = useMemo(() => content && paging === 'thumun' && content.data.quran.id === RIWAYAT.warsh.mushafId
    ? paginateByThumun(content.data) : content?.data, [content, paging]);
  const thumun = data?.paging === 'thumun';
  const { plans, ready: plansReady, today, minute, error: plansError, retry: retryPlans } = usePlans();
  const plan = plans.find(p => p.id === planId);
  const reading = useMemo(() => {
    if (!planId || !plansReady || !content) return {};
    if (!plan) return { error: t('goals.unavailable') };
    try { return { session: createReadingSession(plan, content.data, planCycle, planSlot, today, minute) }; }
    catch (e) { return { error: e instanceof Error ? e.message : t('reader.screen.sessionError') }; }
  }, [planId, plansReady, content, plan, planCycle, planSlot, today, minute]);
  const session = reading.session;
  const planActions = usePlanReadingActions(session);
  const readerPages = session?.pages ?? data?.pages;
  const firstPage = session?.firstPage ?? 1;
  const lastPageNumber = session?.lastPage ?? data?.pages.at(-1)?.number ?? 604;
  const font = useQuranFont();
  const { preferences: { mode, textLayout, fontSize, spacious, tajweed, tajweedRules, riwayah, repeat }, palette: shown, dark } = useReadingPreferences();
  const palette = readingPalette(shown);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [actionsVisible, setActionsVisible] = useState(false);
  const [controlsProgress] = useState(() => new Animated.Value(0));
  const [actionAyah, setActionAyah] = useState<Ayah | null>(null);
  const [changingReciter, setChangingReciter] = useState<RecitationKind | null>(null);
  // The tajweed rule being explained: a coloured part of the text was tapped.
  const [ruleAt, setRuleAt] = useState<{ ayah: Ayah; rule: string; runs: TajweedRun[]; tapped: number } | null>(null);
  const [practice, setPractice] = useState<{ pageNumber: number; revealed: number } | null>(null);
  const practiceScrollY = useRef(0);
  const readingScrollY = useRef(0);
  const practiceOffsets = useRef(new Map<string, number>());
  const { position, ready: positionReady, carried, move, selectAyah, setScroll, recordScroll } = useReadingPosition(planId ? session?.content : data, content?.data);
  // Callbacks handed to the memoized pages read the latest position here, so a
  // debounced scroll commit does not give them new identities and re-render
  // every mounted page.
  const latestPosition = useRef(position);
  useLayoutEffect(() => { latestPosition.current = position; }, [position]);
  const ready = positionReady && (!planId || !!session);
  const pageNumber = Math.max(firstPage, Math.min(lastPageNumber, position.pageNumber));
  // Printed pages that could not be had (no connection, and not downloaded), shown as text: for the
  // mushaf being read only, until it is downloaded, and tried again once the reader comes back to them.
  const savedMushafs = useOffline().saved;
  const print = useMemo(() => ({ riwayah, tajweed, savedMushafs }), [riwayah, tajweed, savedMushafs]);
  const [notPrinted, setNotPrinted] = useState<{ print: object; pages: ReadonlySet<number> }>({ print, pages: NONE });
  const unprinted = notPrinted.print === print ? notPrinted.pages : NONE;
  const showAsText = useCallback((number: number) => setNotPrinted((current) => ({ print, pages: new Set([...(current.print === print ? current.pages : []), number]
    .filter((other) => Math.abs(other - latestPosition.current.pageNumber) <= 3)) })), [print]);
  const retryPrinted = (number: number) => setNotPrinted((current) => ({ ...current, pages: new Set([...current.pages].filter((other) => other !== number)) }));
  const [jumpRevision, setJumpRevision] = useState(0);
  const jumpPending = useRef(false);
  const [pageTranslation] = useState(() => new Animated.Value(0));
  const [reduceMotion, setReduceMotion] = useState(false);
  const swipeWidth = useRef(390);
  const gestureActive = useRef(false);
  const swipeOrigin = useRef(pageNumber);
  const swipeDestination = useRef<number | null>(null);
  const readingDirection = useRef(1);
  const lastPage = useRef(pageNumber);
  const [pageWidth, setPageWidth] = useState(390);
  const [toolbarHeight, setToolbarHeight] = useState(53);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => subscription.remove();
  }, []);
  useEffect(() => {
    const animation = Animated.timing(controlsProgress, {
      toValue: actionsVisible ? 1 : 0, duration: reduceMotion ? 0 : 320,
      easing: Easing.inOut(Easing.cubic), useNativeDriver: Platform.OS !== 'web',
    });
    animation.start();
    return () => animation.stop();
  }, [actionsVisible, controlsProgress, reduceMotion]);
  // Recenter the already mounted neighboring page before the next frame paints.
  useLayoutEffect(() => {
    // Also brings React Native's record of the pages in line, so the toolbar of a page that was
    // swiped in answers taps at once (it used to need the tools hidden and shown again).
    recentre(pageTranslation);
    swipeOrigin.current = pageNumber;
    swipeDestination.current = null;
    if (!gestureActive.current) setPrintedPageInteraction(false);
    if (pageNumber !== lastPage.current) readingDirection.current = Math.sign(pageNumber - lastPage.current);
    lastPage.current = pageNumber;
  }, [pageNumber, pageTranslation]);
  useEffect(() => () => setPrintedPageInteraction(false), []);
  const suppressClick = useRef(0);
  const scroll = useRef<ScrollView>(null);
  // Content can change height asynchronously (tajweed measurement, printed
  // artwork, error banners). Keep restoring the intended offset only until the
  // reader scrolls this page; null means the saved position (pinned once ready).
  const restore = useRef<{ armed: boolean; y: number | null }>({ armed: true, y: null });
  const restoreY = () => restore.current.y ?? latestPosition.current.scrollY;
  const openingHeight = useRef(0);
  const tapStart = useRef<{ x: number; y: number } | null>(null);
  const page = ready ? (session?.content.pages ?? readerPages)?.find((value) => value.number === pageNumber) : undefined;
  // Where the user is, for their other phones; and a later place reached on one of them.
  const { elsewhere, settle } = useReadingPlaces(riwayah, page ? position.ayah ?? page.ayahs[0] : undefined);
  const elsewhereAyah = elsewhere && data && !session ? ayahDestination(data, elsewhere.surah, elsewhere.ayah) : undefined;
  const practiceActive = practice?.pageNumber === pageNumber;
  const practicePlan = useMemo(() => page ? createPagePractice(page,
    mode === 'page' && practiceActive && !session ? getCachedPrintedPage(page)?.regions : undefined) : null, [page, mode, practiceActive, session]);
  const visibleWords = useMemo(() => practiceActive && practicePlan && practice
    ? practiceVisibility(practicePlan, practice.revealed) : undefined, [practiceActive, practicePlan, practice]);
  const practiceTarget = practiceActive && practice && practice.revealed > 0
    ? practicePlan?.ayahs.find((entry) => entry.end >= practice.revealed)?.ayah : undefined;
  const practiceTargetKey = practiceTarget ? ayahKey(practiceTarget) : null;
  const recordPracticeOffset = useCallback((ayah: Ayah, y: number) => { practiceOffsets.current.set(ayahKey(ayah), y); }, []);
  useEffect(() => {
    const y = practiceTargetKey ? practiceOffsets.current.get(practiceTargetKey) : undefined;
    if (y === undefined) return;
    const contentTop = mode === 'page' ? 64 : 8;
    const openingOffset = session && pageNumber === firstPage ? openingHeight.current : 0;
    practiceScrollY.current = Math.max(0, y + contentTop + openingOffset - toolbarHeight - 12);
    scroll.current?.scrollTo({ y: practiceScrollY.current, animated: !reduceMotion });
  }, [practiceTargetKey, reduceMotion, mode, toolbarHeight, session, pageNumber, firstPage]);
  const totalPages = data?.pages.length ?? 604;
  const overlayOpen = drawerOpen || !!actionAyah;
  const immersive = ready && !actionsVisible && !overlayOpen;
  const recitation = useRecitation();
  const listen = useListen(content?.data.quran);
  const quranId = content?.data.quran.id;
  const listening = recitation.status !== 'idle' && recitation.mushafId === quranId;
  // A recitation of another riwayah (changed in settings while listening) no longer matches the page.
  const otherRecitation = recitation.status !== 'idle' && quranId !== undefined && recitation.mushafId !== null && recitation.mushafId !== quranId;
  useEffect(() => { if (otherRecitation) stopRecitation(); }, [otherRecitation]);
  // A goal's reading stops at the end of its portion.
  const sessionEnd = session ? session.index.ayahs[session.portion.end - 1] : null;
  // Listening onward plays whole surahs when chosen, except over a goal's portion.
  const wholeSurahs = useWholeSurahs(!!sessionEnd);

  const navigate = useCallback((number: number, ayah?: AyahReference) => {
    if (!ready || !readerPages?.some((value) => value.number === number) || (ayah && session && !session.contains(ayah))) return;
    setDrawerOpen(false);
    setActionAyah(null);
    setPractice(null);
    jumpPending.current = !!ayah;
    if (ayah) {
      setJumpRevision((value) => value + 1);
    }
    move({ mushafId: content!.data.quran.id, pageNumber: number, ayah: ayah ? { mushafId: content!.data.quran.id, surahNumber: ayah.surahNumber, ayahNumber: ayah.ayahNumber } : null, scrollY: 0 });
    restore.current = { armed: true, y: 0 };
    // This still targets the outgoing (or same) page, so a later visit starts at
    // the top. The incoming page is reset by the layout effect below.
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [ready, content, readerPages, session, move]);
  // An ayah opened from the ayah sheet (one like it, one of its topic), found in the pages read.
  const openAyah = useCallback((target: AyahReference) => {
    const ayah = data?.quran.surahs.find((surah) => surah.number === target.surahNumber)?.ayahs.find((entry) => entry.ayahNumber === target.ayahNumber);
    if (ayah) navigate(ayah.pageNumber, ayah);
  }, [data, navigate]);
  // Runs after the scroll ref points to the incoming page, whose already mounted
  // ScrollView may keep an offset from an earlier visit.
  useLayoutEffect(() => {
    if (!ready) return;
    // Pin the saved offset now: our own restore scrolls (clamped while content
    // is still short) are recorded and would otherwise replace it.
    restore.current.y ??= latestPosition.current.scrollY;
    scroll.current?.scrollTo({ y: jumpPending.current ? 0 : restore.current.y, animated: false });
  }, [pageNumber, ready]);
  useEffect(() => {
    if (!ready || !content || (!targetSurah && !targetAyah)) return;
    const target = indexRouteDestination(session?.content ?? data!, targetSurah, targetAyah);
    // Apply an external Router command once the saved reader position is ready.
    if (target) {
      const pageStart = data!.pages.find(p => p.number === target.pageNumber)?.ayahs[0];
      const beginsPage = session && pageStart && ayahKey(pageStart) === ayahKey(target);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      navigate(target.pageNumber, beginsPage ? undefined : target);
    }
    // Consume the jump so subsequent reloads restore the latest reading position.
    router.setParams({ surah: undefined, ayah: undefined });
  }, [ready, content, data, session, targetSurah, targetAyah, navigate]);
  // A position carried over from the other paging opens at its selected ayah.
  const carriedTo = useRef(false);
  useEffect(() => {
    if (!ready || !carried || carriedTo.current || !position.ayah) return;
    carriedTo.current = true;
    navigate(position.pageNumber, position.ayah);
  }, [ready, carried, position, navigate]);
  // The page follows the recitation: the ayah being recited is selected, on its own page.
  // An open sheet or index is left alone; the page catches up once it closes.
  const recitedSurah = listening ? recitation.current?.surahNumber : undefined;
  const recitedAyah = listening ? recitation.current?.ayahNumber : undefined;
  // Its page as this reader pages it (the recitation's own pages are the mushaf's).
  const recitedPage = recitedSurah !== undefined && recitedAyah !== undefined && data
    ? ayahDestination(session?.content ?? data, recitedSurah, recitedAyah)?.pageNumber : undefined;
  useEffect(() => {
    if (!ready || overlayOpen || quranId === undefined || recitedSurah === undefined || recitedAyah === undefined || recitedPage === undefined) return;
    const ayah = { mushafId: quranId, surahNumber: recitedSurah, ayahNumber: recitedAyah };
    if (session && !session.contains(ayah)) return;
    const current = latestPosition.current;
    // An ayah that two pages share stays on the one being read.
    const here = (session?.content ?? data)?.pages.find((value) => value.number === current.pageNumber)?.ayahs.some((value) => ayahKey(value) === ayahKey(ayah));
    if (recitedPage !== current.pageNumber && !here) navigate(recitedPage, ayah);
    else if (!current.ayah || ayahKey(current.ayah) !== ayahKey(ayah)) selectAyah(ayah);
  }, [ready, overlayOpen, quranId, recitedSurah, recitedAyah, recitedPage, data, session, navigate, selectAyah]);
  const toggleListening = () => {
    if (listening) { stopRecitation(); return; }
    if (!page?.ayahs.length) return;
    // From the selected ayah when it is on this page, otherwise from the top of the page.
    const selected = position.ayah;
    const from = selected && page.ayahs.find((a) => a.surahNumber === selected.surahNumber && a.ayahNumber === selected.ayahNumber) || page.ayahs[0];
    void listen(from, { to: sessionEnd });
  };
  const listenFrom = (ayah: Ayah, single: boolean) => {
    setActionAyah(null);
    setActionsVisible(true);
    // Repeating one ayah uses the chosen count, or goes on until stopped when no repetition is set.
    void listen(ayah, single ? { to: ayah, repeat: repeat > 1 ? repeat : 0 } : { to: sessionEnd });
  };
  const toggleActions = useCallback(() => {
    if (Date.now() < suppressClick.current) return;
    // A native text press and its enclosing touch-end can describe the same tap.
    suppressClick.current = Date.now() + 100;
    setActionsVisible((visible) => !visible);
  }, []);
  const tapAyah = toggleActions;
  const select = useCallback((ayah: Ayah) => {
    if (session && !session.contains(ayah)) return;
    suppressClick.current = Date.now() + 500;
    setDrawerOpen(false);
    setActionsVisible(false);
    selectAyah({ mushafId: ayah.mushafId, surahNumber: ayah.surahNumber, ayahNumber: ayah.ayahNumber });
    setActionAyah(ayah);
  }, [selectAyah, session]);
  const togglePractice = () => {
    if (!page) return;
    setActionAyah(null);
    setActionsVisible(true);
    if (practiceActive) {
      // Text practice shares the reading surface, so keep the current place.
      if (mode === 'text') {
        readingScrollY.current = practiceScrollY.current;
        setScroll(practiceScrollY.current);
      }
      restore.current = { armed: true, y: mode === 'text' ? practiceScrollY.current : position.scrollY };
      setPractice(null);
      if (mode === 'page') scroll.current?.scrollTo({ y: position.scrollY, animated: false });
    } else {
      practiceScrollY.current = mode === 'text' ? readingScrollY.current : 0;
      if (mode === 'page') practiceOffsets.current.clear();
      setPractice({ pageNumber, revealed: 0 });
      if (mode === 'page') scroll.current?.scrollTo({ y: 0, animated: false });
    }
  };
  const reveal = (unit: 'word' | 'ayah') => {
    if (!practicePlan) return;
    setPractice((current) => current?.pageNumber === pageNumber
      ? { ...current, revealed: revealNext(practicePlan, current.revealed, unit) } : current);
  };
  const targetOffset = useCallback((y: number) => {
    if (!jumpPending.current) return;
    jumpPending.current = false;
    const offset = y + (session && pageNumber === firstPage ? openingHeight.current : 0);
    scroll.current?.scrollTo({ y: Math.max(0, offset - 12), animated: false });
    restore.current = { armed: true, y: Math.max(0, offset - 12) };
    recordScroll(Math.max(0, offset - 12));
  }, [recordScroll, session, pageNumber, firstPage]);
  const settleSwipe = useCallback(() => {
    gestureActive.current = false;
    swipeDestination.current = null;
    Animated.spring(pageTranslation, { toValue: 0, speed: 24, bounciness: 0, useNativeDriver: Platform.OS !== 'web' }).start(() => { setPrintedPageInteraction(false); });
  }, [pageTranslation]);
  const swipeGrant = useCallback(() => {
    tapStart.current = null;
    suppressClick.current = Date.now() + 1000;
    // A second gesture completes the prior committed turn instead of being discarded
    // during its settling animation. The destination is already mounted beside us.
    const destination = swipeDestination.current;
    pageTranslation.stopAnimation();
    if (destination !== null) {
      swipeOrigin.current = destination;
      swipeDestination.current = null;
      pageTranslation.setValue(0);
      navigate(destination);
    }
    gestureActive.current = true;
    setPrintedPageInteraction(true);
  }, [pageTranslation, navigate]);
  const swipeMove = useCallback((_: unknown, gesture: { dx: number }) => {
    if (reduceMotion) return;
    const blocked = gesture.dx > 0 ? swipeOrigin.current >= lastPageNumber : swipeOrigin.current <= firstPage;
    const offset = gesture.dx * (blocked ? 0.18 : 1);
    pageTranslation.setValue(Math.max(-swipeWidth.current, Math.min(swipeWidth.current, offset)));
  }, [firstPage, lastPageNumber, pageTranslation, reduceMotion]);
  const swipeRelease = useCallback((_: unknown, gesture: { dx: number; dy: number; vx: number }) => {
    gestureActive.current = false;
    suppressClick.current = Date.now() + 120;
    const delta = swipePageDelta(gesture.dx, gesture.dy, gesture.vx);
    const destination = swipeOrigin.current + delta;
    if (!delta || destination < firstPage || destination > lastPageNumber) { settleSwipe(); return; }
    if (reduceMotion) { setPrintedPageInteraction(false); navigate(destination); return; }
    swipeDestination.current = destination;
    Animated.timing(pageTranslation, { toValue: delta * swipeWidth.current, duration: 90, useNativeDriver: Platform.OS !== 'web' }).start(({ finished }) => {
      if (finished) navigate(destination);
    });
  }, [navigate, firstPage, lastPageNumber, pageTranslation, reduceMotion, settleSwipe]);
  // PanResponder stores these callbacks; it does not invoke them during render.
  // eslint-disable-next-line react-hooks/refs
  const swipe = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponderCapture: () => ready && !overlayOpen && swipeDestination.current !== null,
    onMoveShouldSetPanResponderCapture: (_, gesture) => ready && !overlayOpen && gesture.numberActiveTouches === 1 &&
      Math.abs(gesture.dx) > 12 && Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.5,
    onPanResponderGrant: swipeGrant,
    onPanResponderMove: swipeMove,
    onPanResponderRelease: swipeRelease,
    onPanResponderTerminate: settleSwipe,
    onPanResponderTerminationRequest: () => true,
  }), [ready, overlayOpen, swipeGrant, swipeMove, swipeRelease, settleSwipe]);
  useEffect(() => {
    if (!ready || !content || mode !== 'page') return;
    if (tajweed && riwayah === 'hafs') {
      // Page neighbors load their own data. Warm only a few small font files;
      // don't also download the unused monochrome SVG runway.
      for (const number of preloadPageNumbers(pageNumber, lastPageNumber, readingDirection.current).filter(n => n >= firstPage).slice(0, 5)) void loadTajweedFont(number).catch(() => {});
      return;
    }
    let active = true;
    const pages = content.data.pages;
    const runway = preloadPageNumbers(pageNumber, lastPageNumber, readingDirection.current).filter(n => n >= firstPage)
      .map((number) => pages[number - 1]).filter((value) => !!value);
    const imageRunway = new Set(runway.slice(0, 5).map((value) => value.number));
    preloadPrintedPages(runway, async (artwork, target) => {
      await waitForPagePreparation();
      if (active && imageRunway.has(target.number)) {
        await preloadPrintedImage(artwork, palette.foreground, palette.ornament);
      }
    });
    return () => { active = false; };
  }, [ready, content, pageNumber, firstPage, lastPageNumber, mode, palette.foreground, palette.ornament, tajweed, riwayah]);

  if (planId && (reading.error || plansError)) return <SafeAreaView style={[styles.root, { backgroundColor: palette.card }]}>
    <ReaderStatus palette={palette} icon="calendar" title={reading.error || plansError || ''} alert>
      {!!plansError && <ReaderButton palette={palette} onPress={retryPlans}>{t('common.retry')}</ReaderButton>}
      <ReaderButton palette={palette} selected onPress={() => router.replace({ pathname: '/plans/[id]', params: { id: planId } })}>{t('goals.backToGoal')}</ReaderButton>
      <ReaderButton palette={palette} onPress={() => router.replace('/')}>{t('reader.screen.openMushaf')}</ReaderButton>
    </ReaderStatus>
  </SafeAreaView>;

  return (
    <SafeAreaView edges={['left', 'right']} style={[styles.root, { backgroundColor: palette.card }]}>
      {/* Let iOS manage transient home-indicator visibility without changing its
          policy (and safe-area layout) every time the reader tools are toggled. */}
      <Stack.Screen options={{ navigationBarHidden: immersive, autoHideHomeIndicator: true }} />
      {focused && <StatusBar style={darkHead(palette, dark) ? 'light' : 'dark'} hidden={immersive} animated={!reduceMotion}
        hideTransitionAnimation={reduceMotion ? 'none' : 'slide'} />}
      <View style={styles.pager} accessibilityElementsHidden={overlayOpen} importantForAccessibility={overlayOpen ? 'no-hide-descendants' : 'auto'} {...(Platform.OS === 'web' ? { 'aria-hidden': overlayOpen } : {})}
        onLayout={(event) => { swipeWidth.current = event.nativeEvent.layout.width; setPageWidth(event.nativeEvent.layout.width); }} {...swipe.panHandlers}>
      {(page && content && font.loaded ? [-1, 0, 1] : [0]).map((offset) => {
        const displayNumber = pageNumber + offset;
        const displayPage = readerPages?.find((value) => value.number === displayNumber);
        const textPage = session?.content.pages.find(p => p.number === displayNumber) ?? displayPage;
        const surahName = content?.data.quran.surahs.find((surah) => surah.number === displayPage?.ayahs[0]?.surahNumber)?.name;
        const isCurrent = offset === 0;
        const practicing = isCurrent && practiceActive;
        // A printed page that cannot be had now is read as text.
        const asText = mode === 'page' && !practicing && unprinted.has(displayNumber);
        if (!isCurrent && !displayPage) return null;
        // The complete page shares one horizontal transform. The top and bottom
        // overlays animate independently without changing the reading viewport.
        return <Animated.View key={displayPage?.number ?? 'loading'} pointerEvents={isCurrent ? 'auto' : 'none'}
          accessibilityElementsHidden={!isCurrent} importantForAccessibility={isCurrent ? 'auto' : 'no-hide-descendants'}
          {...(Platform.OS === 'web' && !isCurrent ? { 'aria-hidden': true, inert: true } : {})}
          style={[StyleSheet.absoluteFill, { backgroundColor: palette.card,
            transform: [{ translateX: Animated.add(pageTranslation, -offset * pageWidth) }] }]}>
      {/* Revealing tools overlays the page without resizing the Quran. */}
      <View style={styles.readingSurface}
        {...(Platform.OS === 'web' ? { onClick: toggleActions } : {})}
        onTouchStart={Platform.OS === 'web' ? undefined : (event) => {
          tapStart.current = { x: event.nativeEvent.pageX, y: event.nativeEvent.pageY };
        }}
        onTouchEnd={Platform.OS === 'web' ? undefined : (event) => {
          const start = tapStart.current;
          tapStart.current = null;
          if (Date.now() >= suppressClick.current && start && Math.hypot(event.nativeEvent.pageX - start.x, event.nativeEvent.pageY - start.y) < 8) {
            toggleActions();
          }
        }}
        onTouchCancel={() => { tapStart.current = null; }}>
      {/* The safe starting space scrolls with the page. Padding the viewport
          itself would create an opaque strip that cuts off text below the camera.
          The page moves only when it is scrolled, by hand or by this screen (to a
          saved place, to an ayah). On Android a tapped tajweed page, a web view,
          takes focus, and a scroll view brings a focused child into view: the text
          jumped to the top of the screen at the first tap on each page. */}
      <ScrollView ref={isCurrent ? scroll : undefined} scrollEnabled={isCurrent} scrollsChildToFocus={false} scrollEventThrottle={100} onScroll={(event) => {
          if (!isCurrent || !ready) return;
          deferPrintedPagePreparation();
          const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
          if (practicing) { practiceScrollY.current = contentOffset.y; return; }
          // Restores land on the target, or on the end of shorter content. Any
          // other offset (wheel, keyboard, scrollbar, assistive scroll) is the reader's.
          if (restore.current.armed && !jumpPending.current &&
            Math.abs(contentOffset.y - Math.min(restoreY(), Math.max(0, contentSize.height - layoutMeasurement.height))) > 2) restore.current.armed = false;
          readingScrollY.current = contentOffset.y; recordScroll(contentOffset.y);
        }}
        automaticallyAdjustContentInsets={false} contentInsetAdjustmentBehavior="never"
        onContentSizeChange={() => {
          if (!isCurrent || !ready || jumpPending.current) return;
          if (practicing) scroll.current?.scrollTo({ y: practiceScrollY.current, animated: false });
          else if (restore.current.armed) scroll.current?.scrollTo({ y: restoreY(), animated: false });
        }}
        onScrollBeginDrag={() => { tapStart.current = null; if (isCurrent && !practicing) restore.current.armed = false; }}
        onMomentumScrollBegin={() => { if (isCurrent && !practicing) restore.current.armed = false; }} showsVerticalScrollIndicator={false} style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, {
          paddingTop: topInset + (practicing && mode === 'page' ? 64 : 8),
          paddingBottom: (practicing ? 124 : 8) + bottomInset,
        }]}>
        <View style={[styles.content, mode === 'page' && !practicing && !asText && styles.centeredContent]}>
          {ready && session && displayNumber === firstPage && <View onLayout={isCurrent ? event => { openingHeight.current = event.nativeEvent.layout.height; } : undefined}><PlanReadingOpening session={session} /></View>}
          {font.error || (error && !content) ? (
            <ReaderStatus palette={palette} icon={font.error ? 'alert' : 'book'} alert
              title={font.error ? t('reader.screen.fontError') : t('reader.screen.quranError')} detail={font.error ? t('reader.screen.fontErrorDetail') : t('reader.screen.quranErrorDetail')}>
              {!font.error && <ReaderButton palette={palette} onPress={refresh}>{t('common.retry')}</ReaderButton>}
            </ReaderStatus>
          ) : !font.loaded || !content || !ready ? (
            <ReaderStatus palette={palette} busy title={t('reader.screen.preparing')} detail={t('reader.screen.preparingDetail')} />
          ) : displayPage ? (
            <>
            {asText && <PageAsText palette={palette} onRetry={() => retryPrinted(displayPage.number)} />}
            {mode === 'page' && !practicing && !asText && tajweed && riwayah === 'hafs' ? <TajweedQuranPage key={`${displayPage.number}:${jumpRevision}`} page={displayPage} quran={content.data.quran} palette={palette} dark={dark} selectedAyah={isCurrent ? position.ayah : null} onTap={toggleActions} onSelect={select} onNavigate={navigate} onTargetOffset={isCurrent ? targetOffset : undefined} onUnavailable={showAsText} /> :
            mode === 'page' && !practicing && !asText ? <PrintedQuranPage key={`${displayPage.number}:${jumpRevision}`} page={displayPage} palette={palette}
              selectedAyah={isCurrent ? position.ayah : null} onTap={tapAyah} onSelect={select} onTargetOffset={isCurrent ? targetOffset : undefined} onUnavailable={showAsText} /> :
              <QuranPage key={`${displayPage.number}:${jumpRevision}:${asText ? 'text' : mode === 'page' ? 'practice' : textLayout}`} page={practicing && practicePlan ? practicePlan.page : textPage!} quran={content.data.quran} layout={mode === 'page' && !asText ? 'ayah' : textLayout} fontFamily={font.fontFamily}
                visibleWords={practicing ? visibleWords : undefined} fontSize={fontSize} spacious={spacious} palette={palette} selectedAyah={isCurrent ? position.ayah : null}
                onTap={tapAyah} onSelect={select} onRule={tajweedRules ? (ayah, rule, runs, tapped) => setRuleAt({ ayah, rule, runs, tapped }) : undefined} onNavigate={navigate} onTargetOffset={isCurrent ? targetOffset : undefined}
                onAyahOffset={isCurrent ? recordPracticeOffset : undefined} quiet={asText} />}
            </>
          ) : <ReaderStatus palette={palette} icon="alert" title={t('reader.screen.pageUnavailable')} alert />}
          {ready && session && displayNumber === lastPageNumber && <PlanReadingEnd session={session} actions={planActions} />}
        </View>
      </ScrollView>
      </View>
      {session && <PlanReadingFinish session={session} actions={planActions} />}
      {ready && displayPage && content && <ReaderControls visible={actionsVisible} progress={controlsProgress}
        page={displayPage} totalPages={totalPages} surahName={surahName ?? t('common.appName')} palette={palette}
        previous={readerPages?.find((value) => value.number === displayNumber - 1)}
        next={readerPages?.find((value) => value.number === displayNumber + 1)}
        pageLabel={session ? t('reader.screen.sessionPage', { index: displayNumber - firstPage + 1, total: session.pages.length, page: displayNumber }) : undefined}
        pageName={thumun ? thumunName(displayNumber) : undefined}
        topInset={topInset} toolbarHeight={toolbarHeight} onToolbarHeight={setToolbarHeight}
        bottomInset={bottomInset} practiceActive={practicing}
        planControls={session ? <PlanReadingControls session={session} pageNumber={displayNumber} actions={planActions} /> : undefined}
        practiceComplete={!!practicePlan && !!practice && practice.revealed >= practicePlan.totalWords}
        onNavigate={navigate} onJump={() => setDrawerOpen(true)} onMenu={() => router.push('/home')} onPractice={togglePractice}
        onRevealWord={() => reveal('word')} onRevealAyah={() => reveal('ayah')}
        onDismiss={() => setActionsVisible(false)}
        listening={listening} onListen={toggleListening}
        recitation={listening || recitation.error ? <RecitationBar palette={palette} quran={content.data.quran} onReciter={() => setChangingReciter(recitation.kind)} /> : undefined} />}
      </Animated.View>;
      })}
      </View>
      {elsewhere && elsewhereAyah && ready && focused && !overlayOpen && !actionsVisible && !practiceActive && !listening && <ElsewhereOffer place={elsewhere} bottom={bottomInset} palette={shown}
        surahName={content?.data.quran.surahs.find((x) => x.number === elsewhere.surah)?.name ?? ''} onGo={() => { settle(); navigate(elsewhereAyah.pageNumber, elsewhereAyah); }} onDismiss={settle} />}
      {changingReciter && content && <ReciterPicker quran={content.data.quran} riwayah={riwayah} listening={changingReciter} palette={shown} onClose={() => setChangingReciter(null)} />}
      {ruleAt && <TajweedRuleDialog ayah={ruleAt.ayah} rule={ruleAt.rule} runs={ruleAt.runs} tapped={ruleAt.tapped} onClose={() => setRuleAt(null)}
        onListen={() => { const { ayah } = ruleAt; setRuleAt(null); setActionsVisible(true); void listen(ayah, { to: ayah, repeat: 1 }); }} />}
      {actionAyah && content && <AyahActionSheet key={ayahKey(actionAyah)} ayah={actionAyah} quran={content.data.quran} palette={shown} onClose={() => setActionAyah(null)} onListen={listenFrom} wholeSurah={wholeSurahs}
        onOpenAyah={session ? undefined : openAyah}
        location={thumun ? t('reader.thumun.ayahLocation', { ayah: actionAyah.ayahNumber, position: thumunName(actionAyah.pageNumber) }) : undefined} />}
      {drawerOpen && <ReaderDrawer content={session?.content ?? data} limited={!!session} currentPage={pageNumber} onJump={navigate} onClose={() => setDrawerOpen(false)} palette={shown} />}
    </SafeAreaView>
  );
}

/**
 * The reader's own notices (preparing the mushaf, a failure, a goal that cannot open), drawn as the
 * app draws a place waiting to be filled: an empty niche holding a mark (or, while preparing, the
 * wheel that says it is coming), a title in Naskh, a line of what to do, and the ways on.
 */
function ReaderStatus({ palette: p, icon = 'book', title, detail, busy = false, alert = false, children }: {
  palette: ReaderPalette; icon?: ReaderIconName; title: string; detail?: string; busy?: boolean; alert?: boolean; children?: ReactNode;
}) {
  // The niche fades into the page it stands on, which is the reader's card.
  const page = { ...p, background: p.card };
  return <View style={styles.status}>
    <Niche palette={page} w={76} h={94} motif={busy ? 'rosette' : 'khatam'}>
      {busy ? <ActivityIndicator color={p.ornament} /> : <ReaderIcon name={icon} color={p.ornament} size={24} />}
    </Niche>
    <Text accessibilityRole={alert ? 'alert' : undefined} accessibilityLiveRegion={alert || busy ? 'polite' : undefined} style={[styles.statusTitle, { color: p.foreground }]}>{title}</Text>
    {!!detail && <Text style={[styles.statusText, { color: p.mutedForeground }]}>{detail}</Text>}
    {!!children && <View style={styles.statusActions}>{children}</View>}
  </View>;
}

const styles = StyleSheet.create({
  root: { flex: 1, ...Platform.select({ native: { direction: 'rtl' as const } }) },
  pager: { flex: 1, overflow: 'hidden' },
  readingSurface: { flex: 1, overflow: 'hidden' },
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingHorizontal: 6 },
  content: { width: '100%', maxWidth: 700, alignSelf: 'center', flexGrow: 1 },
  centeredContent: { justifyContent: 'center' },
  status: { flexGrow: 1, justifyContent: 'center', paddingVertical: 64, paddingHorizontal: 24, alignItems: 'center', gap: 6 },
  statusTitle: { fontSize: 21, lineHeight: 36, fontFamily: 'ReaderNaskhBold', textAlign: 'center', marginTop: 10 },
  statusText: { fontSize: 14, lineHeight: 22, textAlign: 'center', maxWidth: 320 },
  statusActions: { alignSelf: 'center', width: '100%', maxWidth: 360, marginTop: 18, gap: 10 },
});
