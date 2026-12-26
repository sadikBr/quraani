import { useSyncExternalStore } from 'react';
import { ADHKAR_KEY } from '@/features/adhkar/progress';
import { SESSION_KEY } from '@/features/account/auth-client';
import { HALAQAT_KEY } from '@/features/halaqat/model';
import { PRACTICE_KEY } from '@/features/practice/progress';
import { PRAYERS_KEY } from '@/features/prayers/settings';
import { readingPositionKey } from '@/features/quran-reader/riwayat';
import { contentStorage } from '@/features/quran-reader/storage/content-storage';

const KEY = 'onboarding:v1';
/** Any of these on the phone: someone has used the app before the welcome was added. */
const USED = ['plans:v1', 'reader:preferences:v1', ADHKAR_KEY, PRACTICE_KEY, PRAYERS_KEY, HALAQAT_KEY, SESSION_KEY, readingPositionKey(4), readingPositionKey(2)];

export interface Onboarding {
  /** The app had never run on this phone (or its welcome was not finished); undefined while it is read. */
  fresh: boolean | undefined;
  /** The welcome is to be shown. */
  needed: boolean;
}
let state: Onboarding = { fresh: undefined, needed: false };
const listeners = new Set<() => void>();
const publish = (next: Onboarding) => { state = next; listeners.forEach((listener) => listener()); };

/**
 * Read as this file loads, before anything the app saves on its own (the reading position, the
 * preferences) could be taken for someone's. A failed read shows no welcome: it can only be missed.
 */
void (async () => {
  try {
    // All asked for at once: the storage answers in order, before what the app writes as it opens
    // (the preferences are written back as soon as they are read).
    const [saved, ...others] = await Promise.all([KEY, ...USED].map((key) => contentStorage.getItem(key)));
    if (saved === null) {
      const used = others.some((value) => value !== null);
      // Noted at once: closed halfway, it is shown again (and what it saved is not taken for use).
      await contentStorage.setItem(KEY, used ? 'done' : 'started').catch(() => {});
      publish({ fresh: !used, needed: !used });
    } else publish({ fresh: saved === 'started', needed: saved === 'started' });
  } catch { publish({ fresh: false, needed: false }); }
})();

/** The welcome was finished or passed over. */
export function finishOnboarding() {
  publish({ ...state, needed: false });
  void contentStorage.setItem(KEY, 'done').catch(() => {});
}
export const useOnboarding = () => useSyncExternalStore((listener) => { listeners.add(listener); return () => { listeners.delete(listener); }; }, () => state, () => state);
