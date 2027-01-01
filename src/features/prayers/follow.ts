import { distanceKm, placeAt } from './cities';
import { applyPrayers, type PrayerChange, type PrayerLocation, type PrayerState } from './settings';

/** A position the phone gave, and when (ms). */
export interface Seen { latitude: number; longitude: number; at: number }

/** Another town counts from this far; within the same one, or in the open, the times are worked out again from `FAR_KM` (some 12 seconds of the sun). */
const NEAR_KM = 0.5, FAR_KM = 5;
/** About 100 m: plenty for prayer times, and no more precise than needed. */
const round = (value: number) => Math.round(value * 1000) / 1000;

/** A position as the place of the prayer times, named after the town it is in. */
export function placed({ latitude, longitude, at }: Seen): PrayerLocation {
  const position = { latitude: round(latitude), longitude: round(longitude) };
  return { source: 'gps', ...placeAt(position), ...position, updated: new Date(at).toISOString() };
}

/** What a position changes when the place follows the phone: nothing when it is off, when the position is older than the place's, or while the phone is still about the same place. */
export function followed({ follow, location }: PrayerState, seen: Seen): PrayerChange | undefined {
  if (!follow || location?.source !== 'gps' || seen.at <= Date.parse(location.updated)) return undefined;
  const next = placed(seen), moved = distanceKm(location, next);
  const renamed = next.city !== location.city || next.near !== location.near;
  return moved >= FAR_KM || (renamed && moved >= NEAR_KM) ? { location: next } : undefined;
}

/** The settings as the open app holds them. What the phone finds in the background goes through it, never behind it. */
export interface LivePrayers { state: () => PrayerState; update: (change: PrayerChange) => void }
let live: LivePrayers | null = null;
export const livePrayers = () => live;
export function setLivePrayers(next: LivePrayers) {
  live = next;
  return () => { if (live === next) live = null; };
}
/** Takes a position into the open app's settings; the settings then, if it changed them. */
export function follow(prayers: LivePrayers, seen: Seen): PrayerState | undefined {
  const state = prayers.state(), change = followed(state, seen);
  if (!change) return undefined;
  prayers.update(change);
  return applyPrayers(state, change);
}
