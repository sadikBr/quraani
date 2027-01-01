import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore, type PropsWithChildren } from 'react';
import { AppState } from 'react-native';
import { router, useRootNavigationState } from 'expo-router';
import { usePlans } from '@/features/plans/provider';
import { alarmRinging } from '@/features/prayers/athan-native';
import { dayClock, type DayClock } from '@/features/prayers/day-clock';
import { usePrayers } from '@/features/prayers/provider';
import { createPersistedStore } from '@/features/quran-reader/state/persisted-store';
import { contentStorage } from '@/features/quran-reader/storage/content-storage';
import { ALARMS_KEY, applyAlarms, decodeAlarms, defaultAlarmsState, setNow, type Alarm, type AlarmChange, type AlarmsState } from './alarms';
import { alarmsSupported, syncAlarms } from './phone';

interface AlarmsContext {
  alarms: readonly Alarm[]; ready: boolean;
  /** Saving failed; the alarms still ring, and saving is retried. */
  error: boolean;
  /** The prayers' times in the place chosen. */
  clock: DayClock;
  /** Sets an alarm and turns it on. */
  set: (alarm: Alarm) => void;
  turn: (alarm: Alarm, on: boolean) => void;
  remove: (id: string) => void;
}
const Context = createContext<AlarmsContext | null>(null);

/** The user's alarms, kept on this phone alone (another one would ring too), and given to it again on each change of theirs, of the prayer times, and each day. */
export function AlarmsProvider({ children }: PropsWithChildren) {
  const { today } = usePlans();
  const { state: { location, method, madhab, adjustments, takbir }, ready: prayersReady, revision } = usePrayers();
  const [store] = useState(() => createPersistedStore<AlarmsState, AlarmChange>({ storage: contentStorage, key: ALARMS_KEY, fallback: defaultAlarmsState, decode: decodeAlarms, apply: applyAlarms }));
  useEffect(() => store.start(), [store]);
  const { value: { alarms }, ready: stored, loaded, error } = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  const clock = useMemo(() => dayClock({ location, method, madhab, adjustments }), [location, method, madhab, adjustments]);
  // Only what was read for certain replaces what the phone keeps: a failed read never silences an alarm.
  const ready = stored && loaded && prayersReady;
  useEffect(() => {
    if (!ready || !alarmsSupported) return;
    try { syncAlarms(alarms, new Date(), clock, takbir); } catch { /* What the phone already keeps still rings; the next change, day or return tries again. */ }
  }, [ready, alarms, clock, takbir, today, revision]);
  const set = useCallback((alarm: Alarm) => store.update({ type: 'set', alarm: setNow(alarm, new Date(), clock) }), [store, clock]);
  const turn = useCallback((alarm: Alarm, on: boolean) => store.update({ type: 'set', alarm: on ? setNow(alarm, new Date(), clock) : { ...alarm, on } }), [store, clock]);
  const remove = useCallback((id: string) => store.update({ type: 'remove', id }), [store]);
  const value = useMemo(() => ({ alarms, ready: stored && prayersReady, error, clock, set, turn, remove }), [alarms, stored, prayersReady, error, clock, set, turn, remove]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useAlarms() {
  const value = useContext(Context);
  if (!value) throw new Error('AlarmsProvider is missing');
  return value;
}

/** Opening the app while an alarm rings comes to it: where its screen could not show, this is the way to stop it. */
export function AlarmRingingObserver() {
  const navigation = useRootNavigationState();
  useEffect(() => {
    if (!navigation?.key || !alarmsSupported) return;
    const look = () => { if (alarmRinging()) router.push('/alarms'); };
    look();
    const listener = AppState.addEventListener('change', (state) => { if (state === 'active') look(); });
    return () => listener.remove();
  }, [navigation?.key]);
  return null;
}
