import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore, type PropsWithChildren } from 'react';
import { registerDocument } from '@/features/account/registry';
import { storeDocument } from '@/features/account/sources';
import { createPersistedStore } from '@/features/quran-reader/state/persisted-store';
import { contentStorage } from '@/features/quran-reader/storage/content-storage';
import type { BookId } from './books';
import { applyMutun, decodeMutun, defaultMutunState, mergeMutun, MUTUN_KEY, type MutunChange, type MutunState } from './progress';

interface MutunContext {
  state: MutunState; ready: boolean;
  /** The book is open at a unit. */
  open: (book: BookId, unit: number) => void;
  mark: (book: BookId, units: readonly number[], known: boolean) => void;
}
const Context = createContext<MutunContext | null>(null);

/** Where one is in «المتون», kept on the phone and synced with the account. */
export function MutunProvider({ children }: PropsWithChildren) {
  const [store] = useState(() => createPersistedStore<MutunState, MutunChange>({ storage: contentStorage, key: MUTUN_KEY, fallback: defaultMutunState, decode: decodeMutun, apply: applyMutun }));
  useEffect(() => store.start(), [store]);
  useEffect(() => registerDocument(storeDocument(store, MUTUN_KEY, { decode: decodeMutun, fallback: defaultMutunState, merge: mergeMutun })), [store]);
  const { value: state, ready } = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  const open = useCallback((book: BookId, unit: number) => store.update({ type: 'open', book, unit, at: Date.now() }), [store]);
  const mark = useCallback((book: BookId, units: readonly number[], known: boolean) => store.update({ type: 'mark', book, units, known, at: Date.now() }), [store]);
  const value = useMemo(() => ({ state, ready, open, mark }), [state, ready, open, mark]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useMutun() {
  const value = useContext(Context);
  if (!value) throw new Error('MutunProvider is missing');
  return value;
}
