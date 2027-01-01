import { useEffect, useSyncExternalStore } from 'react';
import { contentStorage } from '@/features/quran-reader/storage/content-storage';
import { BRIGHTEST, BRIGHTNESS_KEY, decodeLevel, encodeLevel } from './level';

/** Undefined until what was kept is read. */
let level: number | undefined;
const listeners = new Set<() => void>();
const publish = (next: number) => { level = next; listeners.forEach((listener) => listener()); };
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };

/** Where the app's brightness is on the rail now. */
export const brightnessNow = () => level ?? BRIGHTEST;
export const useBrightness = () => useSyncExternalStore(subscribe, brightnessNow, brightnessNow);

let saving: ReturnType<typeof setTimeout> | undefined;
/** Puts the app at a place on the rail; kept on this phone only. */
export function setBrightness(next: number) {
  publish(next);
  clearTimeout(saving);
  saving = setTimeout(() => void contentStorage.setItem(BRIGHTNESS_KEY, encodeLevel(next)).catch(() => {}), 400);
}

const known = () => level !== undefined, unknown = () => false;
/** Reads the brightness the app was left at, and says once it is known: the app is not shown before, or it would open bright in the dark. */
export function useBrightnessReady() {
  useEffect(() => {
    if (known()) return;
    const start = (raw: string | null) => { if (!known()) publish(decodeLevel(raw)); };
    void contentStorage.getItem(BRIGHTNESS_KEY).then(start, () => start(null));
  }, []);
  return useSyncExternalStore(subscribe, known, unknown);
}
