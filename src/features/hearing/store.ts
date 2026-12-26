import { useSyncExternalStore } from 'react';
import { contentStorage } from '@/features/quran-reader/storage/content-storage';
import { hearingSupported, releaseModel } from './listener';
import { downloadModel, ModelError, modelFolder, removeModel } from './model';

/**
 * Whether «التسميع بالصوت» is on: the user's own switch (off until they turn it on, which downloads
 * the model), and one for everyone, read from the repository when the feature is opened, to stop it
 * without a new version if it misbehaves.
 */
const KEY = 'hearing:v1';
const SWITCH_URL = 'https://raw.githubusercontent.com/sadikBr/quraani/main/remote/hearing.json';
export interface HearingState {
  loaded: boolean;
  /** Turned on, with its model on the phone. */
  on: boolean;
  /** Stopped for everyone for now. */
  stopped: boolean;
  /** The model's download, 0 to 1. */
  progress: number | null;
  problem: ModelError['issue'] | null;
}
let state: HearingState = { loaded: false, on: false, stopped: false, progress: null, problem: null };
const listeners = new Set<() => void>();
const publish = (change: Partial<HearingState>) => { state = { ...state, ...change }; listeners.forEach((l) => l()); };
const save = () => void contentStorage.setItem(KEY, JSON.stringify({ on: state.on, stopped: state.stopped })).catch(() => {});

let reading = false;
function read() {
  if (reading) return;
  reading = true;
  void contentStorage.getItem(KEY).catch(() => null).then((raw) => {
    let saved: { on?: unknown; stopped?: unknown } = {};
    try { saved = JSON.parse(raw ?? '{}') ?? {}; } catch { /* As if nothing was saved. */ }
    publish({ loaded: true, on: saved.on === true && !!modelFolder(), stopped: saved.stopped === true });
  });
}

/** Asks whether it is stopped for everyone; without an answer, what was last known stays. */
export async function checkSwitch() {
  if (!hearingSupported) return;
  const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(SWITCH_URL, { signal: controller.signal, headers: { 'Cache-Control': 'no-cache' } });
    const answer = response.ok ? await response.json() as { enabled?: unknown } : null;
    if (typeof answer?.enabled === 'boolean' && state.stopped === answer.enabled) { publish({ stopped: !answer.enabled }); save(); }
  } catch { /* Offline: as last known. */ } finally { clearTimeout(timer); }
}

let job: AbortController | null = null;
export async function turnOn() {
  if (job) return;
  const own = job = new AbortController();
  publish({ progress: 0, problem: null });
  let shown = 0;
  try {
    await downloadModel((share) => { const next = Math.floor(share * 100) / 100; if (next !== shown) { shown = next; publish({ progress: next }); } }, own.signal);
    publish({ on: true }); save();
  } catch (error) {
    if (!own.signal.aborted) publish({ problem: error instanceof ModelError ? error.issue : 'network' });
  } finally { job = null; publish({ progress: null }); }
}
export const cancelDownload = () => job?.abort();
/** Off: the model goes too. */
export function turnOff() { releaseModel(); removeModel(); publish({ on: false }); save(); }

export function useHearing() {
  return useSyncExternalStore((l) => { listeners.add(l); read(); return () => { listeners.delete(l); }; }, () => state, () => state);
}
