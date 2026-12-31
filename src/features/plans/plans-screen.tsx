import { ScrollView, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { Row } from '@/components/craft/page';
import { GoalBoard } from '@/components/gilding/pieces';
import { gild } from '../quran-reader/gilding';
import { GoalHero } from './gilded-page';
import { Empty } from '@/components/ui';
import { useReadingPreferences } from '../quran-reader/state/reading-preferences-provider';
import { RIWAYAT } from '../quran-reader/riwayat';
import { usePlans } from './provider';
import { rangeLabel, unitAmount } from './engine';
import { shortDate } from './presentation';
import { t } from '@/i18n';
import { goalsOverview } from './overview';
import { MemorizationGoalCard } from './memorization-components';
import { isMemorizationPlan, isRecurringPlan, isRevisionPlan, type ReadingPlan, type SequentialPlan } from './types';
import { RevisionGoalCard } from './revision-components';
import { RecurringGoalCard } from './recurring-components';
import { GoalCardFrame, useGoalStart } from './goal-card';
import { PlanLoading, PlanNotice, PlanScreen } from './components';
import { ArchivedGoals } from './archive-components';
import { CourseCard } from '@/features/tajweed/course-card';

/**
 * The goals: the day seen through an arched window (what waits today, what is done, each portion
 * a bead on a hanging thread), then the goals themselves, today's or all of them, or the archive.
 * The home screen's «الأهداف» tab, whose head has the way to a new goal; the empty list offers it too.
 */
export function PlansScreen({ onScrolled }: { /** On the home screen: whether the first goal has gone under the head. */ onScrolled?: (scrolled: boolean) => void }) {
  const { palette: p } = useReadingPreferences();
  const { plans, ready, today, minute, error, reminderError, retry } = usePlans();
  const overview = goalsOverview(plans, today, minute);
  const create = () => router.push('/plans/new');
  // What waits today first, then what is under way, then what is set aside or finished.
  const rest = overview.all.filter(plan => !overview.due.includes(plan) && !overview.later.includes(plan));
  const goals = [...overview.due, ...overview.later, ...rest.filter(plan => plan.status === 'active'), ...rest.filter(plan => plan.status !== 'active')];
  const archive = overview.archived.length > 0 && <Row icon="archive" title={t('plans.list.tabs.archive')} detail={t('plans.list.archivedCount', { count: overview.archived.length })} role="link" palette={p} onPress={() => router.push('/plans/archive')} />;
  return <ScrollView showsVerticalScrollIndicator={false} scrollEventThrottle={16} onScroll={(event) => onScrolled?.(event.nativeEvent.contentOffset.y > 3)} style={{ flex: 1, backgroundColor: p.background }} contentContainerStyle={{ width: '100%', maxWidth: 560, alignSelf: 'center', paddingBottom: 28 }}>
    {(!!error || !!reminderError) && <View style={{ padding: 16, gap: 12 }}><PlanNotice message={error} retry={retry} /><PlanNotice message={reminderError} /></View>}
    {!ready ? !error && <PlanLoading /> : goals.length ? <View style={{ paddingTop: 4 }}>{goals.map(plan => <GoalCard key={plan.id} plan={plan} today={today} />)}<CourseCard /></View> : <><FirstGoal onCreate={create} /><View style={{ marginTop: 22 }}><CourseCard /></View></>}
    {archive && <View style={{ paddingHorizontal: 16, paddingTop: 22 }}>{archive}</View>}
  </ScrollView>;
}

/** Before the first goal: a khatma's board, bare, and the way to begin. */
function FirstGoal({ onCreate }: { onCreate: () => void }) {
  const { palette: p } = useReadingPreferences();
  const width = Math.min(useWindowDimensions().width, 460);
  return <>
    <GoalHero action={{ title: t('plans.list.empty.createFirst'), onPress: onCreate }} board={<GoalBoard kind="khatma" width={width} value={0} juzs={[]} palette={p}>
      <Text accessibilityRole="header" style={{ maxWidth: 140, color: gild(p).hide, fontSize: 21, lineHeight: 34, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{t('plans.list.empty.startTitle')}</Text>
    </GoalBoard>}>
      <Text style={{ color: p.mutedForeground, fontSize: 15, lineHeight: 24, textAlign: 'center', maxWidth: 330 }}>{t('plans.list.empty.startDetail')}</Text>
    </GoalHero>
  </>;
}

/** The archive, on a page of its own. */
export function ArchiveScreen() {
  const { plans, today, minute } = usePlans();
  const { palette: p } = useReadingPreferences();
  const { archived } = goalsOverview(plans, today, minute);
  return <PlanScreen title={t('plans.list.tabs.archive')} onBack={() => router.canGoBack() ? router.back() : router.replace({ pathname: '/home', params: { tab: 'goals' } })}>
    {archived.length ? <ArchivedGoals plans={archived} onOpen={id => router.push({ pathname: '/plans/[id]', params: { id } })} />
      : <Empty icon="archive" motif="arches" title={t('plans.list.empty.archiveTitle')} description={t('plans.list.empty.archiveDetail')} palette={p} />}
  </PlanScreen>;
}




function GoalCard({ plan, today }: { plan: ReadingPlan; today: string }) {
  if (isMemorizationPlan(plan)) return <MemorizationGoalCard plan={plan} today={today} />;
  if (isRecurringPlan(plan)) return <RecurringGoalCard plan={plan} today={today} />;
  if (isRevisionPlan(plan)) return <RevisionGoalCard plan={plan} today={today} />;
  return <ReadingGoalCard plan={plan} today={today} />;
}

/** A khatma or a daily wird: one bead a portion of the round (shares of it past two dozen). */
function ReadingGoalCard({ plan, today }: { plan: SequentialPlan; today: string }) {
  const { index, next, start } = useGoalStart(plan, today);
  const completed = plan.cycle.sessions.filter(s => s.end <= plan.cycle.cursor).length;
  const progress = Math.max(0, Math.min(1, (plan.cycle.cursor - plan.cycle.start) / Math.max(1, plan.totalAyahs - plan.cycle.start)));
  const percent = progress === 1 ? 100 : Math.floor(progress * 100);
  const status = plan.status === 'paused' ? t('goals.status.paused') : plan.status === 'archived' ? t('goals.status.archived') : plan.status === 'completed' ? plan.repeat ? plan.cycle.completedOn && plan.cycle.completedOn < today ? t('plans.card.status.nextCycleSoon') : t('plans.card.status.nextCycleTomorrow') : t('goals.status.completed') : next && !next.due ? t('plans.card.status.next', { date: shortDate(next.date) }) : next && next.date < today ? t('plans.card.status.overdue') : t('plans.card.status.today');
  const description = plan.goal.type === 'khatma' ? t('plans.summary.khatma', { count: plan.goal.weeks }) : t('plans.summary.wird', { amount: unitAmount(plan.unit, plan.goal.amount) });
  return <GoalCardFrame id={plan.id} name={plan.name} kind={plan.goal.type} summary={`${description} · ${RIWAYAT[plan.riwayah].label}`} status={status} due={!!next?.due}
    done={!next?.due && plan.cycle.progress.some(log => log.date === today)} muted={plan.status !== 'active'} portion={next?.due && index ? rangeLabel(index, next.start, next.end) : undefined} start={start}
    accessibilityDetail={t('plans.card.percentDetail', { percent })}
    progress={{ count: plan.cycle.sessions.length, done: completed, share: progress, label: t('plans.progress.ofTotal', { completed, count: plan.cycle.sessions.length }), value: t('plans.percent', { percent }) }} />;
}


