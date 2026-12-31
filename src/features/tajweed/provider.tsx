import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore, type PropsWithChildren } from 'react';
import { router, useRootNavigationState } from 'expo-router';
import { registerDocument } from '@/features/account/registry';
import { storeDocument } from '@/features/account/sources';
import type { ReminderSetting } from '@/features/adhkar/progress';
import { usePlans } from '@/features/plans/provider';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { createPersistedStore } from '@/features/quran-reader/state/persisted-store';
import { contentStorage } from '@/features/quran-reader/storage/content-storage';
import { lessonsFor, type Lesson, type LessonId, type PartId } from './lessons';
import { observeTajweedNotifications, syncTajweedReminders } from './notifications';
import { applyTajweed, decodeTajweed, defaultTajweedState, mergeTajweed, TAJWEED_KEY, tajweedReminderQueue, type TajweedChange, type TajweedState } from './progress';

interface TajweedContext {
  state: TajweedState; ready: boolean; error: boolean; today: string;
  /** The lessons, in the riwayah read. */
  lessons: readonly Lesson[];
  open: (lesson: LessonId, part: number) => void;
  read: (lesson: LessonId, part: string) => void;
  tested: (answers: { part: PartId; right: boolean }[]) => void;
  setDays: (value: { weekdays?: number[]; reminder?: ReminderSetting }) => void;
}
const Context = createContext<TajweedContext | null>(null);

/** How far one is in «تعلّم التجويد», kept on the phone and synced with the account. */
export function TajweedProvider({ children }: PropsWithChildren) {
  const { today } = usePlans();
  const { preferences: { riwayah } } = useReadingPreferences();
  const [store] = useState(() => createPersistedStore<TajweedState, TajweedChange>({ storage: contentStorage, key: TAJWEED_KEY, fallback: defaultTajweedState, decode: decodeTajweed, apply: applyTajweed }));
  useEffect(() => store.start(), [store]);
  useEffect(() => registerDocument(storeDocument(store, TAJWEED_KEY, { decode: decodeTajweed, fallback: defaultTajweedState, merge: mergeTajweed })), [store]);
  const { value: state, ready, error } = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  const lessons = useMemo(() => lessonsFor(riwayah), [riwayah]);
  // Scheduled again on every change, and each new day.
  useEffect(() => { if (ready) void syncTajweedReminders(tajweedReminderQueue(state, lessons, new Date())).catch(() => {}); }, [ready, state, lessons, today]);
  const open = useCallback((lesson: LessonId, part: number) => store.update({ type: 'open', lesson, part, at: Date.now() }), [store]);
  const read = useCallback((lesson: LessonId, part: string) => store.update({ type: 'read', lesson, part, date: today, at: Date.now() }), [store, today]);
  const tested = useCallback<TajweedContext['tested']>((answers) => store.update({ type: 'tested', answers, date: today, at: Date.now() }), [store, today]);
  const setDays = useCallback<TajweedContext['setDays']>((value) => store.update({ type: 'days', ...value, at: Date.now() }), [store]);
  const value = useMemo(() => ({ state, ready, error, today, lessons, open, read, tested, setDays }), [state, ready, error, today, lessons, open, read, tested, setDays]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useTajweed() {
  const value = useContext(Context);
  if (!value) throw new Error('TajweedProvider is missing');
  return value;
}

/** Opens the course when a reminder of it is tapped, once navigation is ready. */
export function TajweedNotificationObserver() {
  const navigation = useRootNavigationState();
  useEffect(() => {
    if (!navigation?.key) return;
    return observeTajweedNotifications(() => router.push('/tajweed'));
  }, [navigation?.key]);
  return null;
}
