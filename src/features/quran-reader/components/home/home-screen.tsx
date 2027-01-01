import { StreakLink } from '@/features/activity/streak-link';
import { UpdateCard } from '@/features/updates/update-card';
import { BackupCard } from '@/features/backup/backup-row';
import { FastingToday } from '@/features/fasting/fasting-rows';
import { RamadanCard } from '@/features/ramadan/ramadan-card';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { router, useLocalSearchParams } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { Embedded } from '@/components/embedded';
import { SwipePages, useSwipeTabs } from '@/components/swipe-tabs';
import { artColors, type Motif } from '@/components/craft/art';
import { Beads } from '@/components/craft/marks';
import { page } from '@/components/craft/page';
import { useGroundPalette } from '@/components/gilding/context';
import { readerLayout, readerShape } from '../../design';
import type { ReaderPalette } from '../../theme';
import { useReadingPreferences } from '../../state/reading-preferences-provider';
import { IconButton, ReaderIcon, type ReaderIconName } from '../ui/reader-chrome';
import { CourseToday } from '@/features/tajweed/course-today';
import { usePlans } from '@/features/plans/provider';
import { usePlanIndex } from '@/features/plans/use-plan-index';
import { useMistakes } from '@/features/plans/use-mistakes';
import { ayahRangeLabel, nextPortion, rangeLabel, type PlanIndex } from '@/features/plans/engine';
import { goalShare, goalsOverview } from '@/features/plans/overview';
import { opensOn, windowLabel } from '@/features/plans/reading-window';
import { isMemorizationPlan, isRecurringPlan, isRevisionPlan, isSequentialPlan, type ReadingPlan } from '@/features/plans/types';
import { shortDate } from '@/features/plans/presentation';
import { PlansScreen } from '@/features/plans/plans-screen';
import { AdhkarScreen, adhkarNow, collectionMotifs } from '@/features/adhkar/adhkar-screen';
import { collectionIcons, collections, type CollectionId } from '@/features/adhkar/content';
import { collectionProgress } from '@/features/adhkar/progress';
import { useAdhkar } from '@/features/adhkar/provider';
import { PlaceLink, PrayersScreen } from '@/features/prayers/prayers-screen';
import { LocationSheet } from '@/features/prayers/prayer-sheets';
import { hijriDayLabel } from '@/features/prayers/labels';
import { usePrayers, useNow } from '@/features/prayers/provider';
import { prayerWindow } from '@/features/prayers/times';
import { PracticeScreen } from '@/features/practice/practice-screen';
import { HalaqatScreen } from '@/features/halaqat/halaqat-screen';
import { useHalaqat, useMembership } from '@/features/halaqat/provider';
import { absent, activeStudents, entryOf, heard, nextMeeting, sessionOn, type Halaqa } from '@/features/halaqat/model';
import { useAccount } from '@/features/account/provider';
import { useActivity } from '@/features/activity/provider';
import { formatList, t } from '@/i18n';
import { ContinueCard } from './continue-card';
import { useCoverPlace } from './use-cover-place';
import { GildedHead, GildedNav, TodayRow } from './gilded-home';

/** The home screen's sections, each a whole page; a new major feature is one more tab. */
const TABS = ['today', 'prayers', 'goals', 'adhkar', 'practice', 'halaqat'] as const;
type Tab = typeof TABS[number];

/**
 * The app's front door, opened from the reader's menu button (going back returns to the reader;
 * the top bar holds the settings).
 * Tabs keep it tidy as the app grows: «اليوم» gathers what matters now (the mushaf where it was left,
 * what is due today), and each other tab is a whole section, shown in place. A swipe moves between tabs
 * like the mushaf's pages: the next tab lies to the left, as in the tab bar.
 */
export function HomeScreen() {
  const { palette: p } = useReadingPreferences();
  const { plans, today } = usePlans();
  // The tab a link asks for («الأهداف» from the widget), today otherwise.
  const asked = useLocalSearchParams<{ tab?: string }>().tab;
  const { tab, open, pages } = useSwipeTabs(TABS, TABS.find((id) => id === asked) ?? 'today');
  const { streak } = useActivity();
  const { state: prayers } = usePrayers();
  const [placing, setPlacing] = useState(false);
  // Scrolled, what hangs from the head goes under it, and the head casts its shadow on it.
  const [scrolled, setScrolled] = useState<Partial<Record<Tab, boolean>>>({});
  const onScrolled = (id: Tab) => (now: boolean) => setScrolled((was) => !!was[id] === now ? was : { ...was, [id]: now });
  const sections = <SwipePages pages={pages} render={(id) => id === 'today' ? <TodayTab onTab={open} onScrolled={onScrolled('today')} /> : <Embedded>
    {id === 'prayers' ? <PrayersScreen onScrolled={onScrolled('prayers')} /> : id === 'goals' ? <PlansScreen onScrolled={onScrolled('goals')} /> : id === 'adhkar' ? <AdhkarScreen onScrolled={onScrolled('adhkar')} /> : id === 'halaqat' ? <HalaqatScreen /> : <PracticeScreen />}
  </Embedded>} />;
  const hasGoals = plans.some((plan) => plan.status !== 'archived');
  const actions = <>
    {/* Without goals, the page itself offers the first. */}
    
    <AccountButton />
    <IconButton name="settings" label={t('common.settings')} palette={p} onPress={() => router.push('/settings')} />
  </>;
  return <GestureHandlerRootView style={{ flex: 1 }}><SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: p.background }}>
    <GildedHead title={tab === 'today' ? hijriDayLabel(today, prayers.hijriOffset) : t(`home.tabs.${tab}`)} under={tab === 'today' ? <StreakLink streak={streak} size={15} palette={p} /> : tab === 'prayers' && prayers.location ? <PlaceLink location={prayers.location} onPress={() => setPlacing(true)} palette={p} /> : tab === 'goals' && hasGoals ? <NewGoalLink palette={p} /> : undefined}
      over={!!scrolled[tab]} actions={actions} palette={p} />
    {sections}
    <GildedNav tabs={TABS} tab={tab} onOpen={open} palette={p} />
    {placing && <LocationSheet onClose={() => setPlacing(false)} />}
  </SafeAreaView></GestureHandlerRootView>;
}

const newGoal = () => router.push('/plans/new');
/** Under the title of the goals' tab, in gold: the way to a new one. */
function NewGoalLink({ palette }: { palette: ReaderPalette }) {
  const p = useGroundPalette(palette);
  return <Pressable accessibilityRole="button" accessibilityLabel={t('plans.list.createLabel')} onPress={newGoal} hitSlop={{ top: 8, bottom: 14, left: 24, right: 12 }}
    style={({ pressed }) => [s.newGoal, { opacity: pressed ? 0.6 : 1 }]}>
    <ReaderIcon name="plus" color={p.ornament} size={17} />
    <Text numberOfLines={1} style={{ color: p.ornament, fontSize: 15, lineHeight: 21 }}>{t('goals.newGoal')}</Text>
  </Pressable>;
}

/** The account, with a gold dot when something there waits for the user (a choice between copies). */
function AccountButton() {
  const { palette: p } = useReadingPreferences();
  const { sync } = useAccount();
  const waiting = sync.conflicts.length > 0;
  return <View>
    <IconButton name="user" label={waiting ? t('account.needsYou') : t('account.open')} palette={p} onPress={() => router.push('/account')} />
    {waiting && <View pointerEvents="none" style={[s.dot, { backgroundColor: p.ornament, borderColor: p.background }]} />}
  </View>;
}

/**
 * What matters now: the mushaf at one's place in the khatma or the daily wird, with today's part of
 * it, then what else is due today as arched tiles to swipe.
 * The prayer times have their own tab; the reader's tools (index, bookmarks, search) its own toolbar.
 */
function TodayTab({ onTab, onScrolled }: { onTab: (tab: Tab) => void; onScrolled: (scrolled: boolean) => void }) {
  const cover = useCoverPlace();
  // The cover hangs from the head of the page, the width of the screen.
  return <ScrollView showsVerticalScrollIndicator={false} scrollEventThrottle={16} onScroll={(event) => onScrolled(event.nativeEvent.contentOffset.y > 3)}>
    <ContinueCard cover={cover} />
    <View style={[page.content, { paddingTop: 14, gap: 26 }]}>
      <UpdateCard />
      <BackupCard />
      <NowTiles covered={cover.goal?.plan.id} onTab={onTab} />
      <RamadanCard />
    </View>
  </ScrollView>;
}

/**
 * A swipeable row of arched tiles: the adhkar for now, and each goal due today (or an
 * invitation). The misbaha is in the adhkar tab.
 * A swipe that starts on the row scrolls the row, not the tabs.
 */
function NowTiles({ covered, onTab }: { /** The goal the cover above already tells of. */ covered?: string; onTab: (tab: Tab) => void }) {
  const { width } = useWindowDimensions();
  const { plans, ready, today, minute } = usePlans();
  const { state: prayers } = usePrayers();
  const now = useNow(60_000);
  const overview = goalsOverview(plans.filter((plan) => plan.id !== covered), today, minute);
  // The halaqat that meet today, or whose session has begun (signed out, the halaqat wait).
  const { signedIn } = useMembership();
  const halaqat = useHalaqat().state.halaqat.filter((h) => signedIn && activeStudents(h).length && (sessionOn(h, today) || nextMeeting(h, today) === today));
  // Those whose part of today is done keep their place, checked.
  const finished = overview.all.filter((plan) => !overview.due.includes(plan) && goalsOverview([plan], today, minute).completedToday > 0);
  const noGoal = ready && !covered && !overview.due.length && !finished.length;
  const tile = Math.round(Math.min(188, Math.min(width, readerLayout.maxWidth) * 0.47));
  const current = prayers.location ? prayerWindow(prayers.location, now, prayers).current?.prayer : undefined;
  // With nothing due today, the goal that comes next.
  const upcoming = overview.all.map((plan) => ({ plan, next: nextPortion(plan, today, minute) })).filter((x) => x.next && !x.next.due)
    .sort((a, b) => a.next!.date.localeCompare(b.next!.date))[0];
  const window = upcoming && isRecurringPlan(upcoming.plan) && opensOn(upcoming.plan.window, upcoming.next!.date) === today ? upcoming.plan.window : undefined;
  const later = upcoming ? t('home.today.upcoming', { name: upcoming.plan.name, date: window ? windowLabel(window) : shortDate(upcoming.next!.date) }) : t('home.now.goalsLater');
  const tiles = [
    <AdhkarTile key="adhkar" id={adhkarNow(current, now.getHours())} width={tile} />,
    ...halaqat.map((halaqa) => <HalaqaTile key={halaqa.id} halaqa={halaqa} today={today} width={tile} />),
    <CourseToday key="tajweed" />,
    <FastingToday key="fasting" />,
    ...(ready ? [...overview.due, ...finished].map((plan) => <GoalTile key={plan.id} plan={plan} today={today} width={tile} />) : []),
    ...(noGoal ? [<NoGoalTile key="none" width={tile} hasGoals={!!overview.all.length} later={later} onTab={onTab} />] : []),
  ];
  return <View>{tiles}</View>;
}

/** What an arched tile holds in its arch: an icon on a medallion, or a surah's name in calligraphy in its frame. */
type Figure = { icon: ReaderIconName } | { surah: number };

/**
 * An arched tile, as the suggestions of the tasmee': a pattern for its kind, a figure in the
 * arch, then its title, a line or two, and at its foot what to do (or how far along it is).
 */
function NowTile({ title, detail, label, share = 0, done = false, action, onPress }: {
  width: number; motif: Motif; figure: Figure; title: string; detail: string; footer: ReactNode; label: string; onPress: () => void;
  /** Where it is a row and not a tile: how far along it is, whether today's part is done, and what a tap does (nothing, for something only told). */
  share?: number; done?: boolean; action?: string;
}) {
  const { palette: p } = useReadingPreferences();
  return <TodayRow title={title} detail={detail.split('\n').at(-1)!} share={share} done={done} action={action} label={label} onPress={onPress} palette={p} />;
}

/** The foot of a tile: what a tap does, in a pill. */
function Pill({ text, icon = 'play' }: { text: string; icon?: ReaderIconName }) {
  const { palette: p } = useReadingPreferences();
  const colors = artColors(p);
  return <View style={[s.pill, { borderColor: colors.edge }]}>
    <ReaderIcon name={icon} color={colors.ink} size={13} />
    <Text numberOfLines={1} style={{ color: colors.ink, fontSize: 13, fontWeight: '600' }}>{text}</Text>
  </View>;
}

/** The foot of a tile already done: a check, and what was done. */
function Done({ text }: { text: string }) {
  const { palette: p } = useReadingPreferences();
  const colors = artColors(p);
  return <View style={s.done}>
    <ReaderIcon name="done" color={colors.gold} size={16} />
    <Text numberOfLines={1} style={{ flexShrink: 1, color: colors.ink, fontSize: 13, fontWeight: '600' }}>{text}</Text>
  </View>;
}

function AdhkarTile({ id, width }: { id: CollectionId; width: number }) {
  const { palette: p } = useReadingPreferences();
  const { state, today } = useAdhkar();
  const colors = artColors(p);
  const progress = collectionProgress(state, id, today);
  const title = t(`adhkar.collections.${id}.title`);
  const status = progress.complete ? t('adhkar.completed') : progress.started ? t('adhkar.progress', { done: progress.done, total: progress.total }) : t('adhkar.size', { count: collections[id].length });
  const footer = progress.complete ? <Done text={t('adhkar.completed')} />
    : progress.started ? <View style={{ gap: 6 }}>
      <Beads count={progress.total} done={progress.done} palette={p} size={7} tone={colors.gold} />
      <Text style={{ color: colors.soft, fontSize: 12 }}>{status}</Text>
    </View>
    : <Pill text={t('home.now.begin')} />;
  return <NowTile width={width} motif={collectionMotifs[id]} figure={{ icon: collectionIcons[id] }} title={title}
    detail={progress.started || progress.complete ? t(`adhkar.collections.${id}.detail`) : `${t(`adhkar.collections.${id}.detail`)} · ${status}`}
    share={progress.total ? progress.done / progress.total : 0} done={progress.complete} action={t(progress.started ? 'home.now.resume' : 'home.now.begin')} footer={footer} label={t('adhkar.openLabel', { title, state: progress.complete ? t('adhkar.completed') : progress.started ? status : t('adhkar.notStarted') })}
    onPress={() => router.push({ pathname: '/adhkar/[id]', params: { id } })} />;
}

const goalMotifs = { memorization: 'lattice', revision: 'arches', recurring: 'ripple', khatma: 'khatam', wird: 'rosette' } as const;

const typeOf = (plan: ReadingPlan) => isMemorizationPlan(plan) ? 'memorization' : isRevisionPlan(plan) ? 'revision' : isRecurringPlan(plan) ? 'recurring' : plan.goal.type === 'khatma' ? 'khatma' : 'wird';

function GoalTile({ plan, today, width }: { plan: ReadingPlan; today: string; width: number }) {
  const { update, palette: p } = useReadingPreferences();
  const { index } = usePlanIndex(plan.riwayah);
  const { minute } = usePlans();
  const next = nextPortion(plan, today, minute);
  const mistakes = useMistakes(isRevisionPlan(plan) ? plan : undefined, index).today.filter((x) => !x.revised).length;
  const share = index ? goalShare(plan, index) : 0;
  if (!next?.due) return <NowTile width={width} motif={goalMotifs[typeOf(plan)]} figure={{ icon: 'done' }} title={plan.name} detail={t('home.now.goalsDone')} share={share} done footer={<Done text={t('home.now.goalsDone')} />}
    label={formatList([plan.name, t('home.now.goalsDone')])} onPress={() => router.push({ pathname: '/plans/[id]', params: { id: plan.id } })} />;
  const type = typeOf(plan);
  const kind = t(`goals.types.${type}`);
  const start = () => {
    if (!index) return;
    const ayah = index.ayahs[next.start];
    update({ riwayah: plan.riwayah });
    router.push({ pathname: '/', params: { surah: String(ayah.surahNumber), ayah: String(ayah.ayahNumber), plan: plan.id, planCycle: String(next.cycle), planSlot: String(next.slot) } });
  };
  const surah = index?.ayahs[next.start]?.surahNumber;
  const portion = index ? describePortion(plan, index, next.start, next.end) : '';
  return <NowTile width={width} motif={goalMotifs[type]} figure={surah ? { surah } : { icon: 'calendar' }} title={plan.name}
    detail={[next.date < today && !isRecurringPlan(plan) ? `${kind} · ${t('home.today.overdue')}` : mistakes ? t('home.today.mistakes', { count: mistakes }) : kind, portion].filter(Boolean).join('\n')}
    share={share} action={t('home.now.begin')} footer={index ? <Pill text={t('home.today.start')} /> : <ActivityIndicator size="small" color={artColors(p).ink} />}
    label={t('home.today.startGoal', { name: plan.name })} onPress={start} />;
}

/** A halaqa meeting today: its students as beads, those heard filled, and the way into the session. */
function HalaqaTile({ halaqa, today, width }: { halaqa: Halaqa; today: string; width: number }) {
  const { palette: p } = useReadingPreferences();
  const colors = artColors(p);
  const students = activeStudents(halaqa);
  const session = sessionOn(halaqa, today);
  const done = students.filter((s) => heard(entryOf(session, s.id))).length;
  const finished = !!session && students.every((s) => heard(entryOf(session, s.id)) || absent(entryOf(session, s.id)));
  const progress = t('halaqat.detail.heardOf', { done, total: students.length });
  const footer = finished ? <Done text={progress} />
    : session ? <View style={{ gap: 6 }}>
      <Beads count={students.length} done={done} palette={p} size={7} tone={colors.gold} />
      <Text style={{ color: colors.soft, fontSize: 12 }}>{progress}</Text>
    </View>
    : <Pill text={t('home.now.halaqaStart')} icon="users" />;
  return <NowTile width={width} motif="circle" figure={{ icon: 'users' }} title={halaqa.name}
    detail={`${t('halaqat.detail.todaySession')} · ${t('halaqat.studentCount', { count: students.length })}`} share={done / students.length} done={finished} action={t(session ? 'home.now.resume' : 'home.now.begin')} footer={footer}
    label={t('home.now.halaqaLabel', { name: halaqa.name, state: session ? progress : t('home.now.halaqaNotStarted') })}
    onPress={() => router.push({ pathname: '/halaqat/session', params: { halaqa: halaqa.id, date: today } })} />;
}

function NoGoalTile({ width, hasGoals, later, onTab }: { width: number; hasGoals: boolean; later: string; onTab: (tab: Tab) => void }) {
  if (!hasGoals) {
    return <NowTile width={width} motif="rosette" figure={{ icon: 'plus' }} title={t('home.now.noGoals')} detail={t('home.today.emptyTitle')}
      footer={<Pill text={t('home.today.emptyAction')} icon="plus" />} label={t('home.today.createGoal')} onPress={() => router.push('/plans/new')} />;
  }
  return <NowTile width={width} motif="khatam" figure={{ icon: 'calendar' }} title={t('home.today.nothingDue')}
    detail={later} footer={<Pill text={t('home.today.allGoals')} icon="calendar" />}
    label={t('home.today.allGoals')} onPress={() => onTab('goals')} />;
}

/** A portion in words: its pages, hizbs or juz' (a khatma or daily wird), and its ayahs. */
export function describePortion(plan: ReadingPlan, index: PlanIndex, start: number, end: number) {
  if (!isSequentialPlan(plan)) return ayahRangeLabel(index, start, end);
  return `${rangeLabel(index, start, end)} · ${ayahRangeLabel(index, start, end)}`;
}

const s = StyleSheet.create({
  newGoal: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start' },
  dot: { position: 'absolute', top: 2, end: 2, width: 10, height: 10, borderRadius: 5, borderWidth: 2 },
  // All six on the screen: spread over it, and closer together on a narrow one.
  tabs: { minWidth: '100%', justifyContent: 'space-between', paddingHorizontal: 14, gap: 10 },
  pill: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, alignSelf: 'flex-start', paddingHorizontal: 12, height: 30, borderRadius: readerShape.pill, borderWidth: 1 },
  done: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 30 },
});
