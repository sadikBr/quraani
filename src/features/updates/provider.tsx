import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type PropsWithChildren } from 'react';
import { AppState } from 'react-native';
import { contentStorage } from '@/features/quran-reader/storage/content-storage';
import changelog from '@/i18n/locales/ar/changelog';
import { appVersion } from '@/features/crash/device';
import { download, downloaded, install, installedBuild, UpdateError, updatesSupported } from './installer';
import { changesBetween, decodeManifest, MANIFEST_URL, type UpdateManifest, type VersionChanges } from './manifest';

const KEY = 'updates:v1';
/** How long an answer is good for, before asking again on its own. */
const FRESH_MS = 6 * 3600_000;
interface Saved { version: 1; checkedAt?: number; manifest?: UpdateManifest; /** The version whose changes were last shown. */ seen?: string }

export type UpdateStage = 'idle' | 'downloading' | 'ready';
interface UpdatesContext {
  supported: boolean;
  /** The version running (the changelog's, where the phone doesn't say). */
  version: string;
  /** A newer version than the one running, if one is known. */
  update: UpdateManifest | null;
  /** What it changes, from the version running. */
  changes: VersionChanges[];
  stage: UpdateStage;
  /** Downloaded so far, 0 to 1. */
  progress: number;
  checking: boolean;
  checkedAt?: number;
  problem: 'check' | UpdateError['issue'] | null;
  check: () => Promise<void>;
  download: () => Promise<void>;
  cancel: () => void;
  install: () => Promise<void>;
  /** The changes to show once after an update. */
  news: VersionChanges[];
  dismissNews: () => void;
}
const Context = createContext<UpdatesContext | null>(null);

function decodeSaved(raw: string | null): Saved {
  try {
    const saved = JSON.parse(raw ?? 'null') as Saved | null;
    if (saved?.version === 1) return { version: 1, ...(Number.isFinite(saved.checkedAt) ? { checkedAt: saved.checkedAt } : {}),
      ...(typeof saved.seen === 'string' ? { seen: saved.seen } : {}), manifest: decodeManifest(saved.manifest) ?? undefined };
  } catch { /* As if nothing was saved. */ }
  return { version: 1 };
}

/**
 * The app's own updates: asks for the latest version when it opens or comes back (at most every
 * few hours), downloads it when the user says so, and hands it to Android to install. After an
 * update, what changed shows once (`fresh`: a first installation has no news).
 */
export function UpdatesProvider({ fresh, children }: PropsWithChildren<{ fresh: boolean | undefined }>) {
  const version = appVersion() || changelog[0].version;
  const [saved, setSaved] = useState<Saved | null>(null);
  const [stage, setStage] = useState<UpdateStage>('idle');
  const [progress, setProgress] = useState(0);
  const [checking, setChecking] = useState(false);
  const [problem, setProblem] = useState<UpdatesContext['problem']>(null);
  const job = useRef<AbortController | null>(null);
  const latest = useRef<Saved | null>(null);
  const keep = useCallback((change: Partial<Saved>) => {
    const next: Saved = { ...(latest.current ?? { version: 1 }), ...change };
    latest.current = next;
    setSaved(next);
    void contentStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
  }, []);
  useEffect(() => {
    let active = true;
    void contentStorage.getItem(KEY).catch(() => null).then((raw) => {
      if (!active) return;
      const value = decodeSaved(raw);
      latest.current = value;
      setSaved(value);
      if (downloaded(value.manifest ?? null)) setStage('ready');
    });
    return () => { active = false; };
  }, []);

  const check = useCallback(async () => {
    if (!updatesSupported) return;
    setChecking(true); setProblem(null);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20_000);
    try {
      const response = await fetch(MANIFEST_URL, { signal: controller.signal, headers: { Accept: 'application/json', 'Cache-Control': 'no-cache' } });
      // No version published yet: nothing to update to.
      if (response.status === 404) { keep({ checkedAt: Date.now() }); return; }
      const manifest = response.ok ? decodeManifest(await response.json()) : null;
      if (!manifest) throw new Error('No manifest');
      const changed = manifest.build !== latest.current?.manifest?.build;
      keep({ checkedAt: Date.now(), manifest });
      if (changed && !job.current) setStage(downloaded(manifest) ? 'ready' : 'idle');
    } catch {
      setProblem('check');
    } finally {
      clearTimeout(timer);
      setChecking(false);
    }
  }, [keep]);

  // On its own when the app opens or comes back; a failure then says nothing.
  const loaded = saved !== null;
  useEffect(() => {
    if (!loaded || !updatesSupported) return;
    const look = () => {
      const at = latest.current?.checkedAt;
      if (at === undefined || Date.now() - at > FRESH_MS || at > Date.now()) void check().then(() => setProblem((p) => p === 'check' ? null : p));
    };
    look();
    const listener = AppState.addEventListener('change', (state) => { if (state === 'active') look(); });
    return () => listener.remove();
  }, [loaded, check]);

  // The first run of all has seen everything there is.
  const seen = saved?.seen;
  useEffect(() => { if (loaded && fresh && seen === undefined) keep({ seen: version }); }, [loaded, fresh, seen, keep, version]);

  const manifest = saved?.manifest;
  const update = manifest && updatesSupported && manifest.build > installedBuild() ? manifest : null;
  const start = useCallback(async () => {
    const target = latest.current?.manifest;
    if (!target || job.current) return;
    const controller = new AbortController();
    job.current = controller;
    setProblem(null); setProgress(0); setStage('downloading');
    // Whole percents: the bar doesn't redraw at every packet.
    let shown = 0;
    try {
      await download(target, (share) => { const next = Math.floor(share * 100) / 100; if (next !== shown) { shown = next; setProgress(next); } }, controller.signal);
      setStage('ready');
    } catch (error) {
      setStage('idle');
      if (!controller.signal.aborted) setProblem(error instanceof UpdateError ? error.issue : 'network');
    } finally {
      job.current = null;
    }
  }, []);
  const cancel = useCallback(() => job.current?.abort(), []);
  const run = useCallback(async () => {
    const target = latest.current?.manifest;
    if (!target) return;
    setProblem(null);
    // The phone may have cleared the file meanwhile.
    if (!downloaded(target)) { setStage('idle'); setProblem('damaged'); return; }
    try { await install(target); } catch { setProblem('install'); }
  }, []);
  const dismissNews = useCallback(() => keep({ seen: version }), [keep, version]);

  const value = useMemo<UpdatesContext>(() => ({
    supported: updatesSupported, version, update, stage, progress, checking, checkedAt: saved?.checkedAt, problem, check, download: start, cancel, install: run, dismissNews,
    changes: update ? changesBetween(update.changes, version, update.version) : [],
    // Someone who had the app before versions were noted came from the first one.
    news: loaded && fresh === false ? changesBetween(changelog, seen ?? '1.0.0', version) : [],
  }), [version, update, stage, progress, checking, saved?.checkedAt, problem, check, start, cancel, run, dismissNews, loaded, fresh, seen]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useUpdates() {
  const value = useContext(Context);
  if (!value) throw new Error('UpdatesProvider is missing');
  return value;
}
