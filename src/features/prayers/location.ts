import { Linking, Platform } from 'react-native';
import { isRunningInExpoGo } from 'expo';
import * as Location from 'expo-location';
import { placed, type Seen } from './follow';
import type { PrayerLocation } from './settings';

export class LocateError extends Error {
  constructor(readonly issue: 'denied' | 'failed') { super(issue); }
}

const MINUTE = 60_000;
const timeout = <T,>(promise: Promise<T>, ms: number) => Promise.race([
  promise,
  new Promise<never>((_, reject) => setTimeout(() => reject(new LocateError('failed')), ms)),
]);
/** A position known for less than `age`, or else a new one, to within a town. */
async function position(age: number): Promise<Seen> {
  const { coords: { latitude, longitude }, timestamp } = await Location.getLastKnownPositionAsync({ maxAge: age, requiredAccuracy: 5000 })
    ?? await timeout(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }), 20_000);
  return { latitude, longitude, at: timestamp };
}

/**
 * The phone's position, asked for once. A recent known position is enough (prayer times change by
 * a minute every 25 km or so). Named after the town or commune it is in, or the nearest one; the
 * position is not sent anywhere to be named.
 */
export async function locate(): Promise<PrayerLocation> {
  const permission = await Location.requestForegroundPermissionsAsync().catch(() => null);
  if (permission?.status !== 'granted') throw new LocateError('denied');
  try {
    return placed(await position(30 * MINUTE));
  } catch {
    throw new LocateError('failed');
  }
}

/** Where the phone is now, without asking for anything: nothing where it is not allowed or cannot be found. */
export async function lookAround(): Promise<Seen | undefined> {
  try {
    if (!(await Location.getForegroundPermissionsAsync()).granted) return undefined;
    return await position(5 * MINUTE);
  } catch {
    return undefined;
  }
}

/** The task the phone runs, with the app closed, when it has moved (`follow-task.ts`). */
export const FOLLOW_TASK = 'quraani-follow';
/** Following with the app closed: the Android app alone. */
const closedSupported = Platform.OS === 'android' && !isRunningInExpoGo();

/** When the place can follow the phone: never (not allowed), while the app is `open`, or `always`. */
export type FollowAccess = 'none' | 'open' | 'always';
export async function followAccess(): Promise<FollowAccess> {
  try {
    if (!(await Location.getForegroundPermissionsAsync()).granted) return 'none';
    // Nothing more to ask for elsewhere.
    if (!closedSupported) return 'always';
    return (await Location.getBackgroundPermissionsAsync()).granted ? 'always' : 'open';
  } catch {
    return 'none';
  }
}
/** Asks for the location with the app closed too: Android opens its own page for it; once it no longer asks, the app's settings. */
export async function askAlways() {
  try {
    if ((await Location.getBackgroundPermissionsAsync()).canAskAgain) await Location.requestBackgroundPermissionsAsync();
    else await Linking.openSettings();
  } catch { /* Following goes on while the app is open. */ }
}

/**
 * Has the phone wake the app when it has gone a few kilometres, or no longer. It looks no more than
 * every quarter of an hour, by the network rather than GPS, and keeps to it after a restart.
 */
export async function followClosed(on: boolean) {
  if (!closedSupported) return;
  try {
    if (on && (await Location.getBackgroundPermissionsAsync()).granted) {
      await Location.startLocationUpdatesAsync(FOLLOW_TASK, { accuracy: Location.Accuracy.Low, timeInterval: 15 * MINUTE, distanceInterval: 3000 });
    } else if (await Location.hasStartedLocationUpdatesAsync(FOLLOW_TASK)) await Location.stopLocationUpdatesAsync(FOLLOW_TASK);
  } catch { /* Tried again on the next return to the app. */ }
}
