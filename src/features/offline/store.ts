import { useSyncExternalStore } from 'react';
import { contentStorage } from '@/features/quran-reader/storage/content-storage';
import { decodeCatalog, LIST_URL, MUSHAFS, urlOf, type OfflineItem } from './catalog';
import { begun, forgetPart, installItem, lookAt, OfflineError, removeItem, type OfflineProblem } from './installer';
import { offlineSupported, savedItems, type Saved } from './library';

/** An item on its way: waiting its turn, coming (or being prepared), or cut short. */
export interface Job { item: OfflineItem; state: 'waiting' | 'downloading' | 'preparing' | 'paused'; /** 0 to 1. */ share: number; problem: OfflineProblem | null }
export interface OfflineState {
  saved: ReadonlyMap<string, Saved>;
  jobs: readonly Job[];
  /** Everything offered: the mushafs, and the source's list once it was read. */
  items: readonly OfflineItem[];
  list: 'loading' | 'failed' | 'ready';
  /** Mushafs the source has made again since they were downloaded. */
  renewed: ReadonlySet<string>;
}

const JOBS_KEY = 'offline:jobs:v1', LIST_KEY = 'offline:list:v1';
const LIST_MS = 24 * 3600_000;
/** The source makes its files again every few weeks; what is on the phone is offered anew once it is old enough to matter. */
const RENEW_MS = 30 * 24 * 3600_000;

const initial: OfflineState = { saved: new Map(), jobs: [], items: MUSHAFS, list: 'loading', renewed: new Set() };
let state = initial, started = false;
const listeners = new Set<() => void>();
function set(change: Partial<OfflineState>) { state = { ...state, ...change }; listeners.forEach((listener) => listener()); }
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
const now = () => { start(); return state; };
export function useOffline(): OfflineState { return useSyncExternalStore(subscribe, now, () => initial); }

const keepJobs = () => void contentStorage.setItem(JOBS_KEY, JSON.stringify(state.jobs.map(({ item }) => item))).catch(() => {});
const change = (id: string, next: Partial<Job>) => set({ jobs: state.jobs.map((job) => job.item.id === id ? { ...job, ...next } : job) });

/** Reads what is on the phone, and what was left unfinished, the first time any of it is looked at. */
function start() {
  if (started || !offlineSupported) return;
  started = true;
  state = { ...state, saved: savedItems() };
  void contentStorage.getItem(JOBS_KEY).then((raw) => {
    const left = JSON.parse(raw ?? '[]') as OfflineItem[];
    if (!Array.isArray(left)) return;
    const known = new Set(state.jobs.map((job) => job.item.id));
    set({ jobs: [...state.jobs, ...left.filter((item) => typeof item?.id === 'string' && !known.has(item.id)).map((item): Job => ({ item, state: 'paused', share: begun(item), problem: null }))] });
  }).catch(() => {});
}

let running: { id: string; controller: AbortController } | null = null;
async function run() {
  if (running) return;
  const job = state.jobs.find((entry) => entry.state === 'waiting');
  if (!job) return;
  const { item } = job, controller = new AbortController(), mine = { id: item.id, controller };
  running = mine;
  change(item.id, { state: 'downloading', problem: null });
  let shown = -1;
  try {
    await installItem(item, (share, preparing) => {
      // The screen follows whole hundredths, not every packet.
      const step = Math.floor(share * 100) + (preparing ? 1000 : 0);
      if (step === shown || controller.signal.aborted) return;
      shown = step;
      change(item.id, { state: preparing ? 'preparing' : 'downloading', share });
    }, controller.signal);
    const renewed = new Set(state.renewed); renewed.delete(item.id);
    set({ saved: savedItems(), renewed, jobs: state.jobs.filter((entry) => entry.item.id !== item.id) });
  } catch (error) {
    if (!controller.signal.aborted) change(item.id, { state: 'paused', share: begun(item), problem: error instanceof OfflineError ? error.issue : 'storage' });
  } finally {
    if (running === mine) running = null;
    keepJobs();
    // Without a connection the rest would fail too: it waits to be started again.
    if (state.jobs.find((entry) => entry.item.id === item.id)?.problem) set({ jobs: state.jobs.map((entry) => entry.state === 'waiting' ? { ...entry, state: 'paused' } : entry) });
    void run();
  }
}

/** Downloads items one after the other; those already coming keep their place. */
export function downloadItems(items: readonly OfflineItem[]) {
  if (!offlineSupported) return;
  start();
  const wanted = new Map(items.map((item) => [item.id, item]));
  const jobs = state.jobs.map((job): Job => job.state === 'paused' && wanted.has(job.item.id) ? { ...job, state: 'waiting', problem: null } : job);
  const known = new Set(jobs.map((job) => job.item.id));
  set({ jobs: [...jobs, ...items.filter((item) => !known.has(item.id)).map((item): Job => ({ item, state: 'waiting', share: 0, problem: null }))] });
  keepJobs();
  void run();
}

/** Stops a download; what came of it is kept, to go on from. */
export function pauseItem(id: string) {
  const job = state.jobs.find((entry) => entry.item.id === id);
  if (!job) return;
  if (running?.id === id) running.controller.abort();
  change(id, { state: 'paused', share: begun(job.item), problem: null });
}

/** Gives a download up, and what came of it. */
export function forgetJob(id: string) {
  pauseItem(id);
  if (!state.saved.has(id) || id !== 'mushaf-tajweed') forgetPart(id);
  set({ jobs: state.jobs.filter((job) => job.item.id !== id) });
  keepJobs();
}

export function deleteItem(id: string) {
  if (running?.id === id) running.controller.abort();
  removeItem(id);
  set({ saved: savedItems(), jobs: state.jobs.filter((job) => job.item.id !== id) });
  keepJobs();
}

/** Reads the source's list of files: the one kept first, then a new one once a day. */
let asking: Promise<void> | null = null;
export function loadList(force = false) {
  if (!offlineSupported) return Promise.resolve();
  return asking ??= (async () => {
    let at = 0;
    try {
      const kept = JSON.parse(await contentStorage.getItem(LIST_KEY) ?? 'null') as { at: number; items: OfflineItem[] } | null;
      if (kept && Array.isArray(kept.items) && kept.items.length) { at = kept.at; set({ items: [...MUSHAFS, ...kept.items], list: 'ready' }); }
    } catch { /* Asked for again. */ }
    if (!force && at && Date.now() - at < LIST_MS && at <= Date.now()) return;
    if (!at) set({ list: 'loading' });
    const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 20_000);
    try {
      const response = await fetch(LIST_URL, { signal: controller.signal, headers: { Accept: 'application/json' } });
      if (!response.ok) throw new Error('No list');
      const items = decodeCatalog(await response.json());
      void contentStorage.setItem(LIST_KEY, JSON.stringify({ at: Date.now(), items })).catch(() => {});
      set({ items: [...MUSHAFS, ...items], list: 'ready' });
      await lookForRenewed();
    } catch { if (!at) set({ list: 'failed' }); } finally { clearTimeout(timer); }
  })().finally(() => { asking = null; });
}

/** The printed mushafs are not in the list: their archives are asked whether they changed. */
async function lookForRenewed() {
  const renewed = new Set<string>();
  for (const value of state.saved.values()) {
    if (value.item.kind !== 'mushaf' || !value.mark || Date.now() - value.savedAt < RENEW_MS) continue;
    try { const { mark } = await lookAt(urlOf(value.item)); if (mark && mark !== value.mark) renewed.add(value.item.id); } catch { /* Asked another day. */ }
  }
  set({ renewed });
}

/** The source has corrected an item since it was downloaded, some time ago. */
export function isRenewed(item: OfflineItem, saved: Saved | undefined, renewed: ReadonlySet<string>, now = Date.now()) {
  if (!saved) return false;
  if (renewed.has(item.id)) return true;
  return now - saved.savedAt > RENEW_MS && !!item.builtAt && !!saved.item.builtAt && item.builtAt > saved.item.builtAt && item.bytes !== saved.item.bytes;
}
