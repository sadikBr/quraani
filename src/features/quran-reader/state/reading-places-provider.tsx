import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type PropsWithChildren } from 'react';
import { AppState } from 'react-native';
import { registerDocument } from '@/features/account/registry';
import { storeDocument } from '@/features/account/sources';
import type { Riwayah } from '../riwayat';
import { contentStorage } from '../storage/content-storage';
import { createPersistedStore } from './persisted-store';
import { applyPlaces, decodePlaces, defaultPlacesState, mergePlaces, placeElsewhere, PLACES_KEY, type Place, type PlacesChange, type PlacesState } from './reading-places';

/** This phone's name among the user's, made once and never synced itself. */
const DEVICE_KEY = 'reader:place-device:v1';
/** A place is noted once the reader stays on it this long (or leaves the app). */
const SETTLE_MS = 4000;

interface PlacesContext {
  state: PlacesState; device: string | null;
  /** Each riwayah's own record when the app opened. */
  opened: Partial<Record<Riwayah, number>>;
  update: (change: PlacesChange) => void;
}
const Context = createContext<PlacesContext | null>(null);

export function ReadingPlacesProvider({ children }: PropsWithChildren) {
  const [store] = useState(() => createPersistedStore<PlacesState, PlacesChange>({ storage: contentStorage, key: PLACES_KEY, fallback: defaultPlacesState, decode: decodePlaces, apply: applyPlaces }));
  const [start, setStart] = useState<{ device: string; opened: Partial<Record<Riwayah, number>> } | null>(null);
  useEffect(() => store.start(), [store]);
  useEffect(() => registerDocument(storeDocument(store, PLACES_KEY, { decode: decodePlaces, fallback: defaultPlacesState, merge: mergePlaces })), [store]);
  useEffect(() => {
    let active = true;
    void (async () => {
      let device = await contentStorage.getItem(DEVICE_KEY).catch(() => null);
      if (!device || !/^[a-z0-9]{6,40}$/.test(device)) {
        device = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
        await contentStorage.setItem(DEVICE_KEY, device).catch(() => {});
      }
      const saved = decodePlaces(await contentStorage.getItem(PLACES_KEY).catch(() => null));
      if (!active) return;
      setStart({ device, opened: Object.fromEntries(Object.entries(saved.riwayat).map(([riwayah, devices]) => [riwayah, devices?.[device]?.at ?? 0])) });
    })();
    return () => { active = false; };
  }, []);
  const { value: state } = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  const value = useMemo(() => ({ state, device: start?.device ?? null, opened: start?.opened ?? {}, update: store.update }), [state, start, store]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

/**
 * Notes where the reader is (`here`: its ayah, or the first of its page) in the riwayah read, once
 * it has moved there and stayed; and gives the later place of another phone, if there is one to
 * offer, with the way to be done with it (taken up or put aside).
 */
export function useReadingPlaces(riwayah: Riwayah, here: { surahNumber: number; ayahNumber: number } | undefined): { elsewhere: Place | null; settle: () => void } {
  const context = useContext(Context);
  if (!context) throw new Error('ReadingPlacesProvider is missing');
  const { state, device, opened, update } = context;
  const [settled, setSettled] = useState(0);
  const surah = here?.surahNumber, ayah = here?.ayahNumber;
  // Where the reader opened is not a place reached now: it keeps the time it was.
  const first = useRef<string | null>(null);
  const waiting = useRef<(() => void) | null>(null);
  useEffect(() => {
    if (!device || surah === undefined || ayah === undefined) return;
    const key = `${riwayah}:${surah}:${ayah}`;
    first.current ??= key;
    if (first.current === key) return;
    first.current = '';
    const note = () => { waiting.current = null; update({ riwayah, device, surah, ayah, at: Date.now() }); };
    waiting.current = note;
    const timer = setTimeout(note, SETTLE_MS);
    return () => clearTimeout(timer);
  }, [device, riwayah, surah, ayah, update]);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => { if (next !== 'active') waiting.current?.(); });
    return () => { subscription.remove(); waiting.current?.(); };
  }, []);
  const found = device ? placeElsewhere(state, riwayah, device, opened[riwayah] ?? 0) : null;
  const elsewhere = found && found.at > settled ? found : null;
  const at = elsewhere?.at;
  const settle = useCallback(() => {
    if (!device || at === undefined) return;
    setSettled(at);
    update({ riwayah, device, seen: at });
  }, [device, riwayah, at, update]);
  return { elsewhere, settle };
}
