import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useAccount } from '@/features/account/provider';
import { contentStorage } from '@/features/quran-reader/storage/content-storage';
import { createKhatmaStore, type KhatmaState, type KhatmaStore } from './khatma';
import type { AccountApi } from '@/features/account/api';

// One store per user and halaqa, so its card and its page show the same thing.
const stores = new Map<string, { api: AccountApi; store: KhatmaStore }>();
function storeFor(user: string, halaqa: string, api: AccountApi) {
  const key = `${user}|${halaqa}`;
  let entry = stores.get(key);
  if (!entry || entry.api !== api) stores.set(key, entry = { api, store: createKhatmaStore({ user, halaqa, api, storage: contentStorage }) });
  return entry.store;
}
const idle: KhatmaState = { loading: true, busy: false };

/** The khatma of a halaqa, read again each time its screen (or the app) comes back. */
export function useHalaqaKhatma(halaqa: string): KhatmaState & { store: KhatmaStore | undefined } {
  const { user, api } = useAccount();
  const store = user && api ? storeFor(user.id, halaqa, api) : undefined;
  const state = useSyncExternalStore(useCallback((listener: () => void) => store?.subscribe(listener) ?? (() => {}), [store]), () => store?.getState() ?? idle, () => idle);
  useFocusEffect(useCallback(() => { void store?.refresh(); }, [store]));
  useEffect(() => {
    const listener = AppState.addEventListener('change', (next) => { if (next === 'active') void store?.refresh(); });
    return () => listener.remove();
  }, [store]);
  return { ...state, store };
}
