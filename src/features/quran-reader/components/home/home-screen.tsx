import { StreakCard, StreakStars } from '@/features/activity/streak-card';
import { UpdateCard } from '@/features/updates/update-card';
import { RamadanCard } from '@/features/ramadan/ramadan-card';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { router, useLocalSearchParams } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { Embedded } from '@/components/embedded';
import { HorizontalControl, SwipePages, useSwipeTabs } from '@/components/swipe-tabs';
import { ArchTile, artColors, Emblem, type EmblemName, type Motif } from '@/components/craft/art';
import { goalEmblems } from '@/features/plans/goal-card';
import { gild } from '../../gilding';
import { Beads, BrushStroke } from '@/components/craft/marks';
import { page, Section } from '@/components/craft/page';
import { readerLayout, readerShape } from '../../design';
import { useReadingPreferences } from '../../state/reading-preferences-provider';
import { useQuranFont } from '../../hooks/use-quran-font';
import { calligraphyStyle, surahNameGlyph } from '../../utils/reader-typography';
import { RIWAYAT } from '../../riwayat';
import { IconButton, ReaderIcon, type ReaderIconName } from '../ui/reader-chrome';
import { QuranniLogo } from '../ui/quranni-logo';
import { usePlans } from '@/features/plans/provider';
import { usePlanIndex } from '@/features/plans/use-plan-index';
import { useMistakes } from '@/features/plans/use-mistakes';
import { ayahRangeLabel, nextPortion, rangeLabel, type PlanIndex } from '@/features/plans/engine';
import { goalShare, goalsOverview } from '@/features/plans/overview';
import { windowLabel } from '@/features/plans/recurring';
import { isMemorizationPlan, isRecurringPlan, isRevisionPlan, isSequentialPlan, type ReadingPlan } from '@/features/plans/types';
import { shortDate, weekdayDateLabel } from '@/features/plans/presentation';
import { PlansScreen } from '@/features/plans/plans-screen';
import { AdhkarScreen, adhkarNow, collectionMotifs } from '@/features/adhkar/adhkar-screen';
import { collectionIcons, collections, type CollectionId } from '@/features/adhkar/content';
import { collectionProgress } from '@/features/adhkar/progress';
import { useAdhkar } from '@/features/adhkar/provider';
import { PrayersScreen } from '@/features/prayers/prayers-screen';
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
import { GildedHead, GildedNav, TodayPanel, TodayRow } from './gilded-home';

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
  const { palette: p, preferences: { riwayah } } = useReadingPreferences();
  const { plans, today } = usePlans();
  const { state: { halaqat } } = useHalaqat(), { signedIn, membership } = useMembership();
  const narrow = useWindowDimensions().width < 385;
  // The tab a link asks for («الأهداف» from the widget), today otherwise.
  const asked = useLocalSearchParams<{ tab?: string }>().tab;
  const { tab, open, pages } = useSwipeTabs(TABS, TABS.find((id) => id === asked) ?? 'today');
  const { streak } = useActivity();
  // Scrolled, the cover goes under the head it hangs from, which casts its shadow on it.
  const [scrolled, setScrolled] = useState(false);
  const sections = <SwipePages pages={pages} render={(id) => id === 'today' ? <TodayTab onTab={open} onScrolled={setScrolled} /> : <Embedded>
    {id === 'prayers' ? <PrayersScreen /> : id === 'goals' ? <PlansScreen /> : id === 'adhkar' ? <AdhkarScreen /> : id === 'halaqat' ? <HalaqatScreen /> : <PracticeScreen />}
  </Embedded>} />;
  const actions = <>
    {/* Without goals, the page itself offers the first. */}
    {tab === 'goals' && plans.some((plan) => plan.status !== 'archived') && <NewButton label={t('plans.list.createLabel')} text={t('goals.newGoal')} onPress={() => router.push('/plans/new')} />}
    {tab === 'halaqat' && p.gilding && signedIn && (halaqat.length > 0 || membership.joined.length > 0) && <NewButton label={t('halaqat.list.createLabel')} text={t('halaqat.list.create')} onPress={() => router.push('/halaqat/new')} />}
    <AccountButton />
    <IconButton name="settings" label={t('common.settings')} palette={p} onPress={() => router.push('/settings')} />
  </>;
  if (p.gilding) return <GestureHandlerRootView style={{ flex: 1 }}><SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: p.background }}>
    <GildedHead title={tab === 'today' ? weekdayDateLabel(today) : t(`home.tabs.${tab}`)} detail={tab === 'today' ? streak.current > 1 ? t('activity.run', { count: streak.current }) : t('common.riwayahOf', { riwayah: RIWAYAT[riwayah].label }) : undefined}
      over={tab === 'today' && scrolled} actions={actions} palette={p} />
    {sections}
    <GildedNav tabs={TABS} tab={tab} onOpen={open} palette={p} />
  </SafeAreaView></GestureHandlerRootView>;
  // The pager's gesture needs a gesture root; the app's stack screens have none of their own.
  return <GestureHandlerRootView style={{ flex: 1 }}><SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <View style={s.header}>
      <QuranniLogo color={p.ornament} size={36} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text accessibilityRole="header" style={{ color: p.foreground, fontSize: 24, lineHeight: 38, fontFamily: 'ReaderNaskhBold' }}>{t('common.appName')}</Text>
        <Text numberOfLines={1} style={{ color: p.mutedForeground, fontSize: 13 }}>{shortDate(today)} · {t('common.riwayahOf', { riwayah: RIWAYAT[riwayah].label })}</Text>
      </View>
      {actions}
    </View>
    <View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="tablist" contentContainerStyle={s.tabs}>
        {TABS.map((id) => {
          const active = id === tab;
          return <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected: active }} aria-selected={active} onPress={() => open(id)}
            style={({ pressed }) => [s.tab, { opacity: pressed && !active ? 0.6 : 1 }]}>
            <Text style={{ color: active ? p.foreground : p.mutedForeground, fontSize: narrow ? 15.5 : 17, lineHeight: 30, fontFamily: active ? 'ReaderNaskhBold' : 'ReaderNaskhSemibold' }}>{t(`home.tabs.${id}`)}</Text>
            <BrushStroke on={active} width={44} color={p.ornament} />
          </Pressable>;
        })}
      </ScrollView>
    </View>
    {sections}
  </SafeAreaView></GestureHandlerRootView>;
}

/** On the goals' tab and the halaqat's, the way to a new one: said in words where the head has the room. */
function NewButton({ label, text, onPress }: { label: string; text: string; onPress: () => void }) {
  const { palette: p } = useReadingPreferences();
  const { width } = useWindowDimensions();
  if (!p.gilding || width < 350) return <IconButton name="plus" label={label} palette={p} onPress={onPress} />;
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={4} style={({ pressed }) => [s.newGoal, { opacity: pressed ? 0.6 : 1 }]}>
    <ReaderIcon name="plus" color={p.ornament} size={20} />
    <Text numberOfLines={1} style={{ color: p.ornament, fontSize: 16, lineHeight: 24, fontWeight: '600' }}>{text}</Text>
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
  const { palette: p } = useReadingPreferences();
  const cover = useCoverPlace();
  // The cover hangs from the head of the page, the width of the screen.
  if (p.gilding) return <ScrollView showsVerticalScrollIndicator={false} scrollEventThrottle={16} onScroll={(event) => onScrolled(event.nativeEvent.contentOffset.y > 3)}>
    <ContinueCard cover={cover} />
    <View style={[page.content, { paddingTop: 14, paddingBottom: 18, gap: 18 }]}><UpdateCard /><RamadanCard /></View>
    <NowTiles covered={cover.goal?.plan.id} onTab={onTab} />
    <View style={{ height: 28 }} />
  </ScrollView>;
  return <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[page.content, { paddingTop: 18 }]}>
    <UpdateCard />
    <ContinueCard cover={cover} />
    <Section title={t('home.now.title')} palette={p}>
      <NowTiles covered={cover.goal?.plan.id} onTab={onTab} />
    </Section>
    <RamadanCard />
    <StreakCard />
  </ScrollView>;
}

/**
 * A swipeable row of arched tiles: the adhkar for now, and each goal due today (or an
 * invitation). The misbaha is in the adhkar tab.
 * A swipe that starts on the row scrolls the row, not the tabs.
 */
function NowTiles({ covered, onTab }: { /** The goal the cover above already tells of. */ covered?: string; onTab: (tab: Tab) => void }) {
  const { palette: p } = useReadingPreferences();
  const { width } = useWindowDimensions();
  const { plans, ready, today, minute } = usePlans();
  const { state: prayers } = usePrayers();
  const now = useNow(60_000);
  const overview = goalsOverview(plans.filter((plan) => plan.id !== covered), today, minute);
  // The halaqat that meet today, or whose session has begun (signed out, the halaqat wait).
  const { signedIn } = useMembership();
  const halaqat = useHalaqat().state.halaqat.filter((h) => signedIn && activeStudents(h).length && (sessionOn(h, today) || nextMeeting(h, today) === today));
  const noGoal = ready && !covered && !overview.due.length;
  const tile = Math.round(Math.min(188, Math.min(width, readerLayout.maxWidth) * 0.47));
  const current = prayers.location ? prayerWindow(prayers.location, now, prayers).current?.prayer : undefined;
  // With nothing due today, the goal that comes next.
  const upcoming = overview.all.map((plan) => ({ plan, next: nextPortion(plan, today, minute) })).filter((x) => x.next && !x.next.due)
    .sort((a, b) => a.next!.date.localeCompare(b.next!.date))[0];
  const window = upcoming && isRecurringPlan(upcoming.plan) && upcoming.next!.date === today ? upcoming.plan.window : undefined;
  const later = upcoming ? t('home.today.upcoming', { name: upcoming.plan.name, date: window ? windowLabel(window) : shortDate(upcoming.next!.date) }) : t('home.now.goalsLater');
  const tiles = <>
    <AdhkarTile id={adhkarNow(current, now.getHours())} width={tile} />
    {halaqat.map((halaqa) => <HalaqaTile key={halaqa.id} halaqa={halaqa} today={today} width={tile} />)}
    {ready && overview.due.map((plan) => <GoalTile key={plan.id} plan={plan} today={today} width={tile} />)}
    {noGoal && <NoGoalTile width={tile} hasGoals={!!overview.all.length} completed={overview.completedToday > 0} later={later} onTab={onTab} />}
  </>;
  if (p.gilding) return <TodayPanel title={t('home.now.title')} foot={<StreakStars />} palette={p}>{tiles}</TodayPanel>;
  return <HorizontalControl><ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={tile + 12} decelerationRate="fast"
    style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}>{tiles}</ScrollView></HorizontalControl>;
}

/** What an arched tile holds in its arch: an icon on a medallion, or a surah's name in calligraphy in its frame. */
type Figure = { icon: ReaderIconName } | { surah: number };

/**
 * An arched tile, as the suggestions of the tasmee': a pattern for its kind, a figure in the
 * arch, then its title, a line or two, and at its foot what to do (or how far along it is).
 */
function NowTile({ width, motif, figure, title, detail, footer, label, done = false, note = '', line = detail, emblem, onPress }: {
  width: number; motif: Motif; figure: Figure; title: string; detail: string; footer: ReactNode; label: string; onPress: () => void;
  /** Whether it is done, where it is not drawn as a tile. */
  done?: boolean;
  /** There, how far along it is in words, and its line. */
  note?: string; line?: string; emblem?: EmblemName;
}) {
  const { palette: p } = useReadingPreferences();
  const { loaded: calligraphy } = useQuranFont();
  if (p.gilding) return <TodayRow title={title} note={note} detail={line} done={done} label={label} onPress={onPress}
    mark={emblem ? <Emblem name={emblem} size={27} color={gild(p).foil} /> : 'icon' in figure && <ReaderIcon name={figure.icon} color={gild(p).foil} size={24} />} />;
  const height = Math.round(width * 1.46), rise = Math.round(width * 0.5);
  const colors = artColors(p);
  const focus = Math.round(rise * 0.74 + 8), medallion = Math.round(width * 0.19);
  const surah = 'surah' in figure && calligraphy ? figure.surah : null;
  const frame = { width: Math.round(width * 0.8), height: 46 };
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
    style={({ pressed }) => [{ width, height, transform: [{ scale: pressed ? 0.98 : 1 }] }]}>
    <ArchTile w={width} h={height} rise={rise} motif={motif} palette={p} focus={focus} medallion={'icon' in figure ? medallion : undefined} cartouche={surah ? frame : undefined} />
    {'icon' in figure && <View style={[s.figure, { top: focus - medallion, height: medallion * 2 }]}><ReaderIcon name={figure.icon} color={colors.gold} size={Math.round(medallion * 0.95)} /></View>}
    {surah !== null && <View style={[s.figure, { top: focus - frame.height / 2, height: frame.height }]}>
      <Text style={[calligraphyStyle(Math.round(frame.height * 0.78)), { color: colors.gold, textAlign: 'center' }]}>{surahNameGlyph(surah)}</Text>
    </View>}
    <View style={[StyleSheet.absoluteFill, s.tileBody]}>
      <View style={{ flex: 1, justifyContent: 'flex-end', gap: 2 }}>
        <Text numberOfLines={1} style={{ color: colors.ink, fontSize: 19, lineHeight: 32, fontFamily: 'ReaderNaskhBold' }}>{title}</Text>
        <Text numberOfLines={2} style={{ color: colors.soft, fontSize: 12, lineHeight: 18 }}>{detail}</Text>
        <View style={{ marginTop: 10 }}>{footer}</View>
      </View>
    </View>
  </Pressable>;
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
    note={status} line={t(`adhkar.collections.${id}.detail`)} done={progress.complete} footer={footer} label={t('adhkar.openLabel', { title, state: progress.complete ? t('adhkar.completed') : progress.started ? status : t('adhkar.notStarted') })}
    onPress={() => router.push({ pathname: '/adhkar/[id]', params: { id } })} />;
}

const goalMotifs = { memorization: 'lattice', revision: 'arches', recurring: 'ripple', khatma: 'khatam', wird: 'rosette' } as const;

function GoalTile({ plan, today, width }: { plan: ReadingPlan; today: string; width: number }) {
  const { update, palette: p } = useReadingPreferences();
  const { index } = usePlanIndex(plan.riwayah);
  const { minute } = usePlans();
  const next = nextPortion(plan, today, minute);
  const mistakes = useMistakes(isRevisionPlan(plan) ? plan : undefined, index).today.filter((x) => !x.revised).length;
  if (!next) return null;
  const type = isMemorizationPlan(plan) ? 'memorization' : isRevisionPlan(plan) ? 'revision' : isRecurringPlan(plan) ? 'recurring' : plan.goal.type === 'khatma' ? 'khatma' : 'wird';
  const kind = t(`goals.types.${type}`);
  const start = () => {
    if (!index) return;
    const ayah = index.ayahs[next.start];
    update({ riwayah: plan.riwayah });
    router.push({ pathname: '/', params: { surah: String(ayah.surahNumber), ayah: String(ayah.ayahNumber), plan: plan.id, planCycle: String(next.cycle), planSlot: String(next.slot) } });
  };
  const surah = index?.ayahs[next.start]?.surahNumber;
  const portion = index ? describePortion(plan, index, next.start, next.end) : '', share = index ? goalShare(plan, index) : 0;
  return <NowTile width={width} motif={goalMotifs[type]} figure={surah ? { surah } : { icon: 'calendar' }} title={plan.name}
    detail={[next.date < today && !isRecurringPlan(plan) ? `${kind} · ${t('home.today.overdue')}` : mistakes ? t('home.today.mistakes', { count: mistakes }) : kind, portion].filter(Boolean).join('\n')}
    note={share >= 0.01 ? t('plans.percent', { percent: Math.floor(share * 100) }) : ''} line={index ? portionLine(plan.name, index, next.start, next.end) : ''} emblem={goalEmblems[type]} footer={index ? <Pill text={t('home.today.start')} /> : <ActivityIndicator size="small" color={artColors(p).ink} />}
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
    detail={`${t('halaqat.detail.todaySession')} · ${t('halaqat.studentCount', { count: students.length })}`} note={session ? progress : t('halaqat.studentCount', { count: students.length })} line={t('halaqat.detail.todaySession')} done={finished} footer={footer}
    label={t('home.now.halaqaLabel', { name: halaqa.name, state: session ? progress : t('home.now.halaqaNotStarted') })}
    onPress={() => router.push({ pathname: '/halaqat/session', params: { halaqa: halaqa.id, date: today } })} />;
}

function NoGoalTile({ width, hasGoals, completed, later, onTab }: { width: number; hasGoals: boolean; completed: boolean; later: string; onTab: (tab: Tab) => void }) {
  if (!hasGoals) {
    return <NowTile width={width} motif="rosette" figure={{ icon: 'plus' }} title={t('home.now.noGoals')} detail={t('home.today.emptyTitle')}
      footer={<Pill text={t('home.today.emptyAction')} icon="plus" />} label={t('home.today.createGoal')} onPress={() => router.push('/plans/new')} />;
  }
  return <NowTile width={width} motif="khatam" done={completed} figure={{ icon: completed ? 'done' : 'calendar' }} title={completed ? t('home.now.goalsDone') : t('home.today.nothingDue')}
    detail={completed ? t('home.today.completed') : later} footer={<Pill text={t('home.today.allGoals')} icon="calendar" />}
    label={t('home.today.allGoals')} onPress={() => onTab('goals')} />;
}

/** A portion in a line: from and to, or a surah (unless the goal is named after it) and its ayahs. */
function portionLine(goal: string, index: PlanIndex, start: number, end: number) {
  const a = index.ayahs[start], b = index.ayahs[end - 1], from = index.surahNames[a.surahNumber];
  return a.surahNumber === b.surahNumber ? formatList([...(goal.includes(from) ? [] : [from]), t('home.now.within', { first: a.ayahNumber, last: b.ayahNumber })])
    : t('home.now.across', { from, fromAyah: a.ayahNumber, to: index.surahNames[b.surahNumber], toAyah: b.ayahNumber });
}

/** A portion in words: its pages, hizbs or juz' (a khatma or daily wird), and its ayahs. */
export function describePortion(plan: ReadingPlan, index: PlanIndex, start: number, end: number) {
  if (!isSequentialPlan(plan)) return ayahRangeLabel(index, start, end);
  return `${rangeLabel(index, start, end)} · ${ayahRangeLabel(index, start, end)}`;
}

const s = StyleSheet.create({
  newGoal: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 8 },
  dot: { position: 'absolute', top: 2, end: 2, width: 10, height: 10, borderRadius: 5, borderWidth: 2 },
  header: { width: '100%', maxWidth: readerLayout.maxWidth, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 2 },
  // All six on the screen: spread over it, and closer together on a narrow one.
  tabs: { minWidth: '100%', justifyContent: 'space-between', paddingHorizontal: 14, gap: 10 },
  tab: { paddingTop: 6, alignItems: 'center', minHeight: 44 },
  figure: { position: 'absolute', left: 0, right: 0, alignItems: 'center', justifyContent: 'center' },
  tileBody: { paddingHorizontal: 14, paddingBottom: 14 },
  pill: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, alignSelf: 'flex-start', paddingHorizontal: 12, height: 30, borderRadius: readerShape.pill, borderWidth: 1 },
  done: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 30 },
});
