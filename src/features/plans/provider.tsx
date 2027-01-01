import { createContext, useCallback, useContext, useEffect, useRef, useState, type PropsWithChildren } from 'react';
import { AppState } from 'react-native';
import { router, useRootNavigationState } from 'expo-router';
import { contentStorage } from '../quran-reader/storage/content-storage';
import { loadReaderContent } from '../quran-reader/services/reader-service';
import { createPlansRepository } from './repository';
import { buildPlanIndex, rollCompletedCycle, type PlanIndex } from './engine';
import { localDate, minuteOf } from './dates';
import { windowsKey } from './recurring';
import { followsPrayers } from './reading-window';
import { onDayClock } from '../prayers/day-clock';
import { observePlanNotifications, syncPlanReminders } from './notifications';
import { isRecurringPlan, isSequentialPlan, type AyahSpan, type MemorizationRecord, type ReadingPlan } from './types';
import type { Riwayah } from '../quran-reader/riwayat';
import { reminderFailureMessage } from './reminder-errors';
import { currentGoal } from './goal-limit';
import { maintainArchives } from './archive';
import { t } from '@/i18n';
import { registerDocument } from '@/features/account/registry';
import { plansDocument } from '@/features/account/sources';

interface PlansContextValue {
  plans: ReadingPlan[]; memorization: MemorizationRecord[]; ready: boolean; error: string; reminderError: string; today: string;
  /** The minute of the day, as far as the goals' windows are concerned: it changes when one opens or closes. */
  minute: number;
  commit: (change: (plans: ReadingPlan[]) => ReadingPlan[]) => Promise<void>;
  relink: (index: PlanIndex) => Promise<void>;
  /** Adds passages memorized elsewhere (a halaqa) to the user's memorization record. */
  /** Adds passages memorized in a halaqa to the record (`taken`: the recitations they came from, noted once). */
  remember: (index: PlanIndex, riwayah: Riwayah, spans: AyahSpan[], taken?: string[]) => Promise<void>;
  retry: () => void;
}
const Context = createContext<PlansContextValue | null>(null);
export function PlansProvider({ children }: PropsWithChildren) {
  const [plans, setPlans] = useState<ReadingPlan[]>([]);
  const [memorization, setMemorization] = useState<MemorizationRecord[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [reminderError, setReminderError] = useState('');
  const [archiveError, setArchiveError] = useState('');
  const [rolloverError, setRolloverError] = useState('');
  const rollovers = useRef(new Map<string, number>());
  const [{ today, minute }, setClock] = useState(() => ({ today: localDate(), minute: minuteOf() }));
  const [revision, setRevision] = useState(0);
  const [clockRevision, setClockRevision] = useState(0);
  const clockKey = useRef(`${localDate()}:${new Date().getTimezoneOffset()}`);
  const repository = useRef(createPlansRepository(contentStorage));
  // A copy from the account replaces what is kept: shown as it lands.
  useEffect(() => repository.current.subscribe(() => {
    const value = repository.current.plans();
    if (value) { setPlans(value); setMemorization(repository.current.memorization()); }
  }), []);
  // Goals that follow the prayer times are taken afresh when the place or the calculation changes: what is drawn from them, and their reminders, change with it.
  useEffect(() => onDayClock(() => setPlans((value) => value.some((plan) => isRecurringPlan(plan) && followsPrayers(plan.window)) ? value.map((plan) => isRecurringPlan(plan) && followsPrayers(plan.window) ? { ...plan } : plan) : value)), []);
  useEffect(() => registerDocument(plansDocument(repository.current)), []);
  useEffect(() => {
    let active = true;
    void repository.current.load().then(value => { if (active) { setPlans(value); setMemorization(repository.current.memorization()); setReady(true); setError(''); } })
      .catch(() => { if (active) setError(t('plans.storage.loadFailed')); });
    return () => { active = false; };
  }, [revision]);
  const commit = useCallback(async (change: (plans: ReadingPlan[]) => ReadingPlan[]) => {
    const value = await repository.current.update(change);
    setPlans(value);
    setMemorization(repository.current.memorization());
  }, []);
  const relink = useCallback(async (index: PlanIndex) => {
    const value = await repository.current.relink(index);
    setPlans(value);
    setMemorization(repository.current.memorization());
  }, []);
  const remember = useCallback(async (index: PlanIndex, riwayah: Riwayah, spans: AyahSpan[], taken?: string[]) => {
    const value = await repository.current.remember(index, riwayah, spans, taken);
    setPlans(value);
    setMemorization(repository.current.memorization());
  }, []);
  useEffect(() => {
    if (!ready) return;
    let active = true;
    void commit(items => maintainArchives(items, today))
      .then(() => { if (active) setArchiveError(''); })
      .catch(() => { if (active) setArchiveError(t('plans.storage.archiveCleanupFailed')); });
    return () => { active = false; };
  }, [ready, today, clockRevision, commit]);
  useEffect(() => {
    const refresh = (force = false) => {
      const now = new Date(), date = localDate(now), at = minuteOf(now), key = `${date}:${new Date().getTimezoneOffset()}`;
      // The minute matters only when a goal's time of day opens or closes with it.
      setClock(old => old.today === date && windowsKey(plans, date, old.minute) === windowsKey(plans, date, at) ? old : { today: date, minute: at });
      if (force || key !== clockKey.current) { clockKey.current = key; setClockRevision(x => x + 1); }
    };
    refresh();
    const timer = setInterval(refresh, 30000);
    const listener = AppState.addEventListener('change', state => { if (state === 'active') refresh(true); });
    return () => { clearInterval(timer); listener.remove(); };
  }, [plans]);
  useEffect(() => {
    if (!ready) return;
    let active = true;
    void syncPlanReminders(plans).then(() => { if (active) setReminderError(''); })
      .catch(e => { if (active) setReminderError(reminderFailureMessage(e)); });
    return () => { active = false; };
  }, [plans, ready, clockRevision]);
  useEffect(() => {
    if (!ready) return;
    const due = plans.filter(plan => isSequentialPlan(plan) && plan.status === 'completed' && plan.repeat && !!plan.cycle.completedOn && plan.cycle.completedOn < today);
    if (!due.length) return;
    for (const plan of due) {
      // One attempt per goal at a time, with a back-off after a failure, so a
      // missing mushaf never turns into a download on every state change.
      if ((rollovers.current.get(plan.id) ?? 0) > Date.now()) continue;
      rollovers.current.set(plan.id, Number.MAX_SAFE_INTEGER);
      void loadReaderContent(plan.riwayah).then(content => {
        const index = buildPlanIndex(content.data);
        return commit(items => items.map(p => p.id === plan.id && isSequentialPlan(p) && p.status === 'completed' && p.repeat
          ? currentGoal(items, p.id) ? { ...p, repeat: false } : rollCompletedCycle(p, index, today)
          : p));
      }).then(() => { rollovers.current.delete(plan.id); setRolloverError(''); })
        .catch(() => { rollovers.current.set(plan.id, Date.now() + 5 * 60_000); setRolloverError(t('plans.storage.rolloverFailed')); });
    }
  }, [plans, ready, today, commit, clockRevision]);
  return <Context.Provider value={{ plans, memorization, ready, error: error || archiveError || rolloverError, reminderError, today, minute, commit, relink, remember, retry: () => { rollovers.current.clear(); setRevision(x => x + 1); setClockRevision(x => x + 1); } }}>{children}</Context.Provider>;
}
export function usePlans() {
  const value = useContext(Context);
  if (!value) throw new Error('PlansProvider is missing');
  return value;
}
export function PlanNotificationObserver() {
  const navigation = useRootNavigationState();
  const { ready } = usePlans();
  useEffect(() => {
    if (!ready || !navigation?.key) return;
    return observePlanNotifications(id => router.push({ pathname: '/plans/[id]', params: { id } }));
  }, [ready, navigation?.key]);
  return null;
}
