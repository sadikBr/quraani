import { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore, type PropsWithChildren } from 'react';
import { registerDocument } from '@/features/account/registry';
import { storeDocument } from '@/features/account/sources';
import { createPersistedStore } from '@/features/quran-reader/state/persisted-store';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { contentStorage } from '@/features/quran-reader/storage/content-storage';
import { applyNotes, decodeNotes, defaultNotesState, mergeNotes, NOTES_KEY, notesOf, type NotesChange, type NotesState, type RiwayahNotes } from './model';

interface NotesContext {
  /** Those of the riwayah read. */
  notes: RiwayahNotes; ready: boolean; error: boolean;
  write: (key: string, text: string) => void;
  saveGroup: (id: string, name: string) => void;
  deleteGroup: (id: string) => void;
  setMember: (key: string, group: string, on: boolean) => void;
}
const Context = createContext<NotesContext | null>(null);

/** An ayah as notes keep it, within its riwayah. */
export const noteKey = (ayah: { surahNumber: number; ayahNumber: number }) => `${ayah.surahNumber}:${ayah.ayahNumber}`;
export const newGroupId = () => `group-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/** The user's notes on ayahs and groups of marks, kept on the phone and synced with the account. */
export function NotesProvider({ children }: PropsWithChildren) {
  const { preferences: { riwayah } } = useReadingPreferences();
  const [store] = useState(() => createPersistedStore<NotesState, NotesChange>({ storage: contentStorage, key: NOTES_KEY, fallback: defaultNotesState, decode: decodeNotes, apply: applyNotes }));
  useEffect(() => store.start(), [store]);
  useEffect(() => registerDocument(storeDocument(store, NOTES_KEY, { decode: decodeNotes, fallback: defaultNotesState, merge: mergeNotes })), [store]);
  const { value: state, ready, error } = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  const value = useMemo<NotesContext>(() => {
    const base = () => ({ riwayah, at: Date.now() });
    return {
      notes: notesOf(state, riwayah), ready, error,
      write: (key, text) => store.update({ ...base(), type: 'note', key, text }),
      saveGroup: (id, name) => store.update({ ...base(), type: 'group', id, name }),
      deleteGroup: (id) => store.update({ ...base(), type: 'ungroup', id }),
      setMember: (key, group, on) => store.update({ ...base(), type: 'member', key, group, on }),
    };
  }, [store, state, ready, error, riwayah]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useNotes() {
  const value = useContext(Context);
  if (!value) throw new Error('NotesProvider is missing');
  return value;
}
