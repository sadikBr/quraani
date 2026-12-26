import { PermissionsAndroid, Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import { claimAudio, releaseAudio } from '@/features/audio/focus';

export type ListeningProblem = 'permission' | 'microphone' | 'left' | 'model';
interface HearingNative {
  addListener(event: 'onHeard', listener: (event: { text: string; final: boolean }) => void): { remove(): void };
  /** The voice's loudness, 0 to 1. */
  addListener(event: 'onLevel', listener: (event: { level: number }) => void): { remove(): void };
  addListener(event: 'onProblem', listener: (event: { problem: 'microphone' | 'left' }) => void): { remove(): void };
  load(folder: string): Promise<void>;
  start(): Promise<void>;
  stop(): Promise<void>;
  cancel(): void;
  unload(): Promise<void>;
}
/** The phone's own listening (modules/hearing): in the Android app, not in Expo Go nor on the web. */
const native = Platform.OS === 'android' ? requireOptionalNativeModule<HearingNative>('Hearing') : null;
export const hearingSupported = !!native;

export interface Listening {
  /** Stops; resolves once the last words have come. */
  stop(): Promise<void>;
  cancel(): void;
}
export class ListeningError extends Error { constructor(readonly problem: ListeningProblem) { super(problem); } }

/** Listens with the model in `folder`, asking for the microphone the first time. */
export async function listen(folder: string, on: { heard: (text: string, final: boolean) => void; level: (level: number) => void; problem: (problem: ListeningProblem) => void }): Promise<Listening> {
  if (!native) throw new ListeningError('model');
  const answer = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
  if (answer !== PermissionsAndroid.RESULTS.GRANTED) throw new ListeningError('permission');
  try { await native.load(folder); } catch { throw new ListeningError('model'); }
  const events = [
    native.addListener('onHeard', ({ text, final }) => on.heard(text, final)),
    native.addListener('onLevel', ({ level }) => on.level(level)),
    native.addListener('onProblem', ({ problem }) => { done(); on.problem(problem); }),
  ];
  const done = () => { events.forEach((event) => event.remove()); releaseAudio('hearing'); };
  const cancel = () => { native.cancel(); done(); };
  // Whatever plays would be heard too: it stops; and what is played next ends the listening.
  claimAudio('hearing', () => { cancel(); on.problem('left'); });
  try { await native.start(); } catch { cancel(); throw new ListeningError('microphone'); }
  return { stop: async () => { try { await native.stop(); } finally { done(); } }, cancel };
}
export const releaseModel = () => { void native?.unload().catch(() => {}); };
