import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore, type PropsWithChildren } from 'react';
import { router, useRootNavigationState } from 'expo-router';
import { registerDocument } from '@/features/account/registry';
import { storeDocument } from '@/features/account/sources';
import type { ReminderSetting } from '@/features/adhkar/progress';
import { usePlans } from '@/features/plans/provider';
import { usePrayers } from '@/features/prayers/provider';
import { createPersistedStore } from '@/features/quran-reader/state/persisted-store';
import { contentStorage } from '@/features/quran-reader/storage/content-storage';
import { useRamadan } from '@/features/ramadan/provider';
import type { Fast } from './days';
import { applyFasting, debts, decodeFasting, defaultFastingState, FASTING_KEY, fastingReminderQueue, mergeFasting, type Debt, type FastingChange, type FastingState } from './log';
import { observeFastingNotifications, syncFastingReminders } from './notifications';

interface FastingContext {
  state: FastingState; ready: boolean; error: boolean; today: string;
  /** The user's shift of the Hijri date. */
  offset: number;
  /** What is owed of each Ramadan, and in all. */
  owed: Debt[]; left: number;
  choose: (fast: Fast, on: boolean) => void;
  setReminder: (value: ReminderSetting) => void;
  /** Marks a day as fasted, for its own sake or to make up a day of the oldest Ramadan owed; or takes it back. */
  mark: (date: string, as: 'own' | 'made' | 'none') => void;
  setOwed: (year: number, count: number) => void;
}
const Context = createContext<FastingContext | null>(null);

/** The voluntary fasts and the days of Ramadan to make up, kept on the phone and synced with the account. */
export function FastingProvider({ children }: PropsWithChildren) {
  const { today } = usePlans();
  const { state: { hijriOffset: offset }, ready: prayersReady } = usePrayers();
  const { log: ramadan } = useRamadan();
  const [store] = useState(() => createPersistedStore<FastingState, FastingChange>({ storage: contentStorage, key: FASTING_KEY, fallback: defaultFastingState, decode: decodeFasting, apply: applyFasting }));
  useEffect(() => store.start(), [store]);
  useEffect(() => registerDocument(storeDocument(store, FASTING_KEY, { decode: decodeFasting, fallback: defaultFastingState, merge: mergeFasting })), [store]);
  const { value: state, ready: stored, error } = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  const ready = stored && prayersReady;
  // Scheduled again on every change, and each new day.
  useEffect(() => { if (ready) void syncFastingReminders(fastingReminderQueue(state, offset, today, new Date()), offset).catch(() => {}); }, [ready, state, offset, today]);
  const owed = useMemo(() => debts(state, ramadan, offset), [state, ramadan, offset]);
  const oldest = owed.find((debt) => debt.left > 0)?.year;
  const choose = useCallback((fast: Fast, on: boolean) => store.update({ type: 'choose', fast, on, at: Date.now() }), [store]);
  const setReminder = useCallback((value: ReminderSetting) => store.update({ type: 'reminder', value, at: Date.now() }), [store]);
  const mark = useCallback<FastingContext['mark']>((date, as) => {
    const at = Date.now();
    if (as !== 'made') store.update({ type: 'day', date, as, at });
    else if (oldest !== undefined) store.update({ type: 'day', date, as, year: oldest, at });
  }, [store, oldest]);
  const setOwed = useCallback((year: number, count: number) => store.update({ type: 'owed', year, count, at: Date.now() }), [store]);
  const value = useMemo(() => ({ state, ready, error, today, offset, owed, left: owed.reduce((sum, debt) => sum + debt.left, 0), choose, setReminder, mark, setOwed }),
    [state, ready, error, today, offset, owed, choose, setReminder, mark, setOwed]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useFasting() {
  const value = useContext(Context);
  if (!value) throw new Error('FastingProvider is missing');
  return value;
}

/** Opens the page of fasting when a reminder of it is tapped, once navigation is ready. */
export function FastingNotificationObserver() {
  const navigation = useRootNavigationState();
  useEffect(() => {
    if (!navigation?.key) return;
    return observeFastingNotifications(() => router.push('/fasting'));
  }, [navigation?.key]);
  return null;
}
