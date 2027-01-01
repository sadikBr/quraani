import { useEffect, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { contentStorage } from '@/features/quran-reader/storage/content-storage';
import { BRIGHTNESS_KEY, decodeLevel, encodeLevel, railOf, screenOf, type Level } from './level';
import { brightnessSupported, lightScreen, phoneBrightness } from './screen';

/** `phone`: where the phone's own brightness is on the rail, shown until the user sets the app's. */
interface State { level: Level; phone: number }
let state: State = { level: null, phone: 0.5 };
const listeners = new Set<() => void>();
const publish = (next: Partial<State>) => { state = { ...state, ...next }; listeners.forEach((listener) => listener()); };

/** What the window was last given. A drag asks faster than the phone answers: only the latest is sent next. */
let lit: Level | undefined, sending = false;
async function light() {
  if (sending) return;
  sending = true;
  while (lit !== state.level) {
    const level = state.level;
    // Without a window (the app is closing) it is given again on the next return.
    try { await lightScreen(level === null ? null : screenOf(level)); } catch { break; }
    lit = level;
  }
  sending = false;
}

let touched = false;
let saving: ReturnType<typeof setTimeout> | undefined;
/** Lights the app at a place on the rail; kept on this phone only, its screen not being another's. */
export function setBrightness(level: number) {
  touched = true;
  publish({ level });
  void light();
  clearTimeout(saving);
  saving = setTimeout(() => void contentStorage.setItem(BRIGHTNESS_KEY, encodeLevel(level)).catch(() => {}), 400);
}

/** Where the app's brightness is on the rail now. */
export const brightnessNow = () => state.level ?? state.phone;
export const useBrightness = () => useSyncExternalStore((listener) => { listeners.add(listener); return () => { listeners.delete(listener); }; }, () => state, () => state);

/** Lights the app as it was left: when it opens, and on each return, which can come with a new window. */
export function BrightnessObserver() {
  useEffect(() => {
    if (!brightnessSupported) return;
    const back = () => {
      void phoneBrightness().then((screen) => publish({ phone: railOf(screen) }), () => {});
      if (state.level === null) return;
      lit = undefined;
      void light();
    };
    void contentStorage.getItem(BRIGHTNESS_KEY).then((raw) => { if (!touched) publish({ level: decodeLevel(raw) }); }, () => {}).then(back);
    const subscription = AppState.addEventListener('change', (now) => { if (now === 'active') back(); });
    return () => subscription.remove();
  }, []);
  return null;
}
