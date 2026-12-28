import { useSyncExternalStore } from 'react';
import { onSyncedChange, syncedDocuments, syncedHalaqat } from '@/features/account/registry';
import { appVersion } from '@/features/crash/device';
import { contentStorage } from '@/features/quran-reader/storage/content-storage';
import { backupSupported, chooseFolder, fileToSend, forgetBefore, keepBefore, lastName, listCopies, readBefore, writeCopy } from './folder';
import { BackupError, copyName, decodeBackup, encodeBackup, readable, restoredHalaqat, snapshot, type BackupProblem, type Copy } from './format';

const KEY = 'backup:v1';
interface Settings {
  version: 1;
  /** The chosen folder: automatic copies are on. */
  folder?: string;
  /** The last copy made, and the mark of what it holds. */
  savedAt?: number; mark?: string;
  /** Since when copies fail, and why. */
  failing?: { since: number; issue: BackupProblem };
  /** The home screen's offer was turned down. */
  declined?: true;
}
export interface BackupState extends Omit<Settings, 'version' | 'mark'> {
  ready: boolean; saving: boolean;
  /** A restored copy can still be undone. */
  undo: boolean;
}

let settings: Settings = { version: 1 };
let state: BackupState = { ready: false, saving: false, undo: false };
const listeners = new Set<() => void>();
const publish = (change: Partial<BackupState> = {}) => {
  const { folder, savedAt, failing, declined } = settings;
  state = { ...state, folder, savedAt, failing, declined, ...change };
  listeners.forEach((listener) => listener());
};
function keep(change: Partial<Settings>) {
  settings = { ...settings, ...change };
  publish();
  void contentStorage.setItem(KEY, JSON.stringify(settings)).catch(() => {});
}

let loading: Promise<void> | undefined;
export function loadBackup() {
  if (!backupSupported) return Promise.resolve();
  return loading ??= contentStorage.getItem(KEY).then((raw) => {
    const saved = JSON.parse(raw ?? 'null') as Settings | null;
    if (saved?.version === 1) settings = { ...saved, ...settings };
  }).catch(() => {}).then(() => publish({ ready: true, undo: readBefore() !== null }));
}
const subscribe = (listener: () => void) => { void loadBackup(); listeners.add(listener); return () => { listeners.delete(listener); }; };
export const useBackup = () => useSyncExternalStore(subscribe, () => state, () => state);
export const folderName = (uri: string) => lastName(uri);

const now = () => snapshot(syncedDocuments(), syncedHalaqat()?.read());

/**
 * Makes a copy when something changed since the last one. Done in one go, so that it is whole even
 * when Android stops the app right after. A phone with nothing of the user's yet makes none: the
 * copies already in the folder are then worth more than it.
 */
export function saveCopy(force = false): boolean {
  const { folder } = settings;
  if (!folder || state.saving) return false;
  const data = now();
  if (!data || data.empty || (!force && !settings.failing && data.mark === settings.mark)) return false;
  publish({ saving: true });
  try {
    // Always later than the last, by its name too: that is how the latest is known.
    const at = new Date(Math.max(Date.now(), (settings.savedAt ?? 0) + 1000));
    writeCopy(folder, copyName(at), encodeBackup(data, at.getTime(), appVersion()));
    keep({ savedAt: at.getTime(), mark: data.mark, failing: undefined });
    return true;
  } catch (error) {
    keep({ failing: { since: settings.failing?.since ?? Date.now(), issue: error instanceof BackupError ? error.issue : 'folder' } });
    return false;
  } finally { publish({ saving: false }); }
}

/** Asks for the folder, once, and makes the first copy. False when the user turned back. */
export async function turnOn(): Promise<boolean> {
  const folder = await chooseFolder();
  if (!folder) return false;
  keep({ folder, failing: undefined, mark: undefined, savedAt: undefined });
  saveCopy(true);
  return true;
}
/** No more copies; those made stay in the folder. */
export const turnOff = () => keep({ folder: undefined, failing: undefined, mark: undefined });
export const decline = () => keep({ declined: true });

/** The copies in the folder, the latest first (`_savedAt`: read anew after each). */
export const copies = (folder: string, _savedAt?: number): Copy[] => listCopies(folder);

/** Puts a copy back in place of the phone's data, after reading all of it and keeping what the phone had. */
export async function restore(text: string, signedIn: boolean, undoing = false): Promise<void> {
  const sources = syncedDocuments(), halaqat = syncedHalaqat(), current = now();
  if (!current || !halaqat) throw new BackupError('busy');
  const copy = readable(decodeBackup(text), sources, undoing);
  if (!undoing && !current.empty) keepBefore(encodeBackup(current, Date.now(), appVersion()));
  for (const { source, raw } of copy.documents) {
    // Changed as it is put back (a dhikr counted): once more on what it is now.
    for (let attempt = 0; ; attempt++) {
      const phone = source.read();
      if (phone === raw) break;
      if (phone !== undefined && await source.replace(raw, phone)) break;
      if (attempt === 2) throw new BackupError('busy');
    }
  }
  if (copy.halaqat && !halaqat.transform((state) => undoing ? { ...state, halaqat: copy.halaqat!.halaqat } : restoredHalaqat(state, copy.halaqat!, signedIn))) throw new BackupError('busy');
  if (undoing) forgetBefore();
  publish({ undo: readBefore() !== null });
}
export async function undoRestore(signedIn: boolean) { const text = readBefore(); if (text) await restore(text, signedIn, true); }

/** A copy made now, for the user to send where they like. */
export function copyToSend(): string {
  const data = now();
  if (!data) throw new BackupError('busy');
  const at = new Date();
  return fileToSend(copyName(at), encodeBackup(data, at.getTime(), appVersion()));
}

export const onDataChange = onSyncedChange;
