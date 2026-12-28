import { useEffect } from 'react';
import { AppState } from 'react-native';
import { backupSupported } from './folder';
import { loadBackup, onDataChange, saveCopy } from './store';

/** Once the app has opened and read its data; then this long after the last change. */
const OPENED_MS = 20_000, QUIET_MS = 60_000;

/**
 * Keeps the automatic copies: when the app opens, a minute after the last change, and when it is
 * left, which is when most of a day's progress has just been made. Each time only if something changed.
 */
export function BackupObserver() {
  useEffect(() => {
    if (!backupSupported) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const later = (ms: number) => { if (timer) clearTimeout(timer); timer = setTimeout(() => { timer = undefined; saveCopy(); }, ms); };
    void loadBackup().then(() => later(OPENED_MS));
    const stop = onDataChange(() => later(QUIET_MS));
    const leaving = AppState.addEventListener('change', (next) => { if (next === 'background') { if (timer) clearTimeout(timer); timer = undefined; saveCopy(); } });
    return () => { if (timer) clearTimeout(timer); stop(); leaving.remove(); };
  }, []);
  return null;
}
