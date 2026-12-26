import Storage from 'expo-sqlite/kv-store';
import { useSyncExternalStore } from 'react';
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from '@/features/account/config';
import { facts } from './device';
import { CRASH_KEY, decodeCrash, describeError, enqueue, expected, scrub, type CrashState } from './report';

/**
 * Catches what the app didn't: an error that closes it, a screen that couldn't be shown, a promise
 * nobody waited for. Each is written on the phone at once (the app may be closing) and sent the
 * next time it opens, or right away when it goes on. Off while developing, and when the user says so.
 */
export const crashReportsSupported = true;

const newInstallId = () => Array.from({ length: 4 }, () => Math.random().toString(36).slice(2, 8).padEnd(6, '0')).join('-');
let state: CrashState | undefined;
const listeners = new Set<() => void>();
function read(): CrashState {
  if (!state) {
    let raw: string | null = null;
    try { raw = Storage.getItemSync(CRASH_KEY); } catch { /* Kept for this run only. */ }
    state = decodeCrash(raw, newInstallId);
  }
  return state;
}
function write(next: CrashState) {
  if (next === state) return;
  state = next;
  try { Storage.setItemSync(CRASH_KEY, JSON.stringify(next)); } catch { /* Nothing more can be done for a report. */ }
  listeners.forEach((listener) => listener());
}

let screen = '';
/** The screen shown, so a report can say where it happened. */
export function noteScreen(path: string) { screen = scrub(path); }

export function reportError(error: unknown, { fatal = false }: { fatal?: boolean } = {}) {
  if (__DEV__) return;
  try {
    const current = read();
    write(enqueue(current, { at: Date.now(), install: current.install, ...facts(), screen, fatal, ...describeError(error) }));
    if (!fatal) void sendReports();
  } catch { /* A report must never be the next crash. */ }
}

let sending: Promise<void> | undefined;
/** Sends the reports waiting, oldest first; one that can't be sent now waits for the next time. */
export function sendReports(): Promise<void> {
  return sending ??= (async () => {
    while (read().enabled && read().queue.length) {
      const report = read().queue[0];
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 20_000);
      try {
        const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/report_crash`, {
          method: 'POST', signal: controller.signal,
          headers: { apikey: SUPABASE_PUBLISHABLE_KEY, 'Content-Type': 'application/json' },
          body: JSON.stringify({ p_report: report }),
        });
        // Refused as unusable: it would be refused again. Anything else (404: the database isn't ready for reports) waits.
        if (!response.ok && response.status !== 400) return;
      } catch { return; } finally { clearTimeout(timer); }
      const current = read();
      write({ ...current, queue: current.queue.filter((r) => r !== report) });
    }
  })().finally(() => { sending = undefined; });
}

let installed = false;
interface Hermes { enablePromiseRejectionTracker?: (options: { allRejections: boolean; onUnhandled: (id: number, error: unknown) => void }) => void }
/** Starts catching. Called once, before anything is shown. */
export function installCrashReporter() {
  if (installed || __DEV__) return;
  installed = true;
  const globals = globalThis as unknown as {
    ErrorUtils?: { getGlobalHandler(): (error: unknown, fatal?: boolean) => void; setGlobalHandler(handler: (error: unknown, fatal?: boolean) => void): void };
    HermesInternal?: Hermes;
  };
  const previous = globals.ErrorUtils?.getGlobalHandler();
  globals.ErrorUtils?.setGlobalHandler((error, fatal) => {
    reportError(error, { fatal: fatal !== false });
    previous?.(error, fatal);
  });
  globals.HermesInternal?.enablePromiseRejectionTracker?.({ allRejections: true, onUnhandled: (_id, error) => { if (!expected(error)) reportError(error); } });
  // What was left from the last time, once the app has started.
  setTimeout(() => { void sendReports(); }, 5000);
}

export function setCrashReports(enabled: boolean) {
  // Turned off, those waiting are dropped too.
  write({ ...read(), enabled, ...(enabled ? {} : { queue: [] }) });
}
export function useCrashReports() {
  return useSyncExternalStore((listener) => { listeners.add(listener); return () => { listeners.delete(listener); }; }, () => read().enabled, () => true);
}
