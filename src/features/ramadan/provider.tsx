import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore, type PropsWithChildren } from 'react';
import { registerDocument } from '@/features/account/registry';
import { storeDocument } from '@/features/account/sources';
import { usePlans } from '@/features/plans/provider';
import { isSequentialPlan } from '@/features/plans/types';
import { createPersistedStore } from '@/features/quran-reader/state/persisted-store';
import { contentStorage } from '@/features/quran-reader/storage/content-storage';
import { applyRamadan, decodeRamadan, defaultRamadanLog, mergeRamadan, RAMADAN_KEY, type RamadanChange, type RamadanDay, type RamadanLog } from './log';

interface RamadanContext {
  log: RamadanLog; ready: boolean; error: boolean;
  /** The days a khatma's or a daily wird's portion was read, from the goals. */
  read: ReadonlySet<string>;
  mark: (date: string, value: Partial<Pick<RamadanDay, 'fast' | 'wird' | 'tarawih'>>) => void;
  setMade: (year: number, count: number) => void;
}
const Context = createContext<RamadanContext | null>(null);

/** The user's own Ramadan log, kept on the phone and synced with the account. */
export function RamadanProvider({ children }: PropsWithChildren) {
  const { plans } = usePlans();
  const [store] = useState(() => createPersistedStore<RamadanLog, RamadanChange>({ storage: contentStorage, key: RAMADAN_KEY, fallback: defaultRamadanLog, decode: decodeRamadan, apply: applyRamadan }));
  useEffect(() => store.start(), [store]);
  useEffect(() => registerDocument(storeDocument(store, RAMADAN_KEY, { decode: decodeRamadan, fallback: defaultRamadanLog, merge: mergeRamadan })), [store]);
  const { value: log, ready, error } = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  const read = useMemo(() => new Set(plans.filter(isSequentialPlan).flatMap((plan) => plan.cycle.progress.map((x) => x.date))), [plans]);
  const mark = useCallback<RamadanContext['mark']>((date, value) => store.update({ type: 'day', date, value, at: Date.now() }), [store]);
  const setMade = useCallback((year: number, count: number) => store.update({ type: 'made', year, count, at: Date.now() }), [store]);
  const value = useMemo(() => ({ log, ready, error, read, mark, setMade }), [log, ready, error, read, mark, setMade]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useRamadan() {
  const value = useContext(Context);
  if (!value) throw new Error('RamadanProvider is missing');
  return value;
}
