import { RIWAYAT, type Riwayah } from '../riwayat';

/**
 * Where the user reads, on each of their phones: the last ayah reached in each riwayah, and when.
 * Each phone writes its own record only, so nothing is lost when two are used; another phone's later
 * place is offered in the reader («تابع من حيث وصلت»), never jumped to. Synced with the account; the
 * exact position (scroll, page) stays in the phone's own storage. Tested in `tests/reading-places.test.js`.
 */
export interface Place {
  surah: number; ayah: number;
  /** When it was reached (ms). */
  at: number;
  /** The latest place of another phone already taken up or put aside here. */
  seen?: number;
}
export interface PlacesState { version: 1; riwayat: Partial<Record<Riwayah, Record<string, Place>>> }
export const PLACES_KEY = 'reader:places:v1';
export const defaultPlacesState: PlacesState = { version: 1, riwayat: {} };
/** Phones remembered per riwayah, the latest used. */
const MAX_DEVICES = 6;

const natural = (value: unknown, max: number): value is number => Number.isSafeInteger(value) && (value as number) >= 0 && (value as number) <= max;
export function decodePlaces(raw: string | null): PlacesState {
  if (raw === null) return defaultPlacesState;
  let saved: Partial<PlacesState> | null;
  try { saved = JSON.parse(raw); } catch { return defaultPlacesState; }
  if (!saved || saved.version !== 1) return defaultPlacesState;
  const riwayat: PlacesState['riwayat'] = {};
  for (const [id, devices] of Object.entries(saved.riwayat ?? {})) {
    if (!Object.prototype.hasOwnProperty.call(RIWAYAT, id) || !devices) continue;
    riwayat[id as Riwayah] = Object.fromEntries(Object.entries(devices).filter(([device, x]) => /^[a-z0-9]{6,40}$/.test(device) && !!x
      && natural(x.surah, 114) && natural(x.ayah, 300) && x.surah > 0 && x.ayah > 0 && natural(x.at, Number.MAX_SAFE_INTEGER))
      .map(([device, x]) => [device, { surah: x.surah, ayah: x.ayah, at: x.at, ...(natural(x.seen, Number.MAX_SAFE_INTEGER) ? { seen: x.seen } : {}) }]));
  }
  return { version: 1, riwayat };
}

export type PlacesChange = { riwayah: Riwayah; device: string } & ({ surah: number; ayah: number; at: number } | { seen: number });
const kept = (devices: Record<string, Place>) => Object.fromEntries(Object.entries(devices).sort(([, a], [, b]) => b.at - a.at).slice(0, MAX_DEVICES));

export function applyPlaces(state: PlacesState, change: PlacesChange): PlacesState {
  const devices = state.riwayat[change.riwayah] ?? {}, mine = devices[change.device];
  let next: Place;
  if ('seen' in change) {
    if (!mine || (mine.seen ?? 0) >= change.seen) return state;
    next = { ...mine, seen: change.seen };
  } else {
    if (mine?.surah === change.surah && mine.ayah === change.ayah) return state;
    next = { surah: change.surah, ayah: change.ayah, at: change.at, ...(mine?.seen !== undefined ? { seen: mine.seen } : {}) };
  }
  return { ...state, riwayat: { ...state.riwayat, [change.riwayah]: kept({ ...devices, [change.device]: next }) } };
}

/** Each phone's latest record. */
export function mergePlaces(phone: PlacesState, account: PlacesState): PlacesState {
  const riwayat: PlacesState['riwayat'] = {};
  for (const id of Object.keys(RIWAYAT) as Riwayah[]) {
    const a = account.riwayat[id], b = phone.riwayat[id];
    if (!a && !b) continue;
    const all: Record<string, Place> = { ...a };
    for (const [device, place] of Object.entries(b ?? {})) {
      const other = all[device];
      if (!other) { all[device] = place; continue; }
      const last = place.at >= other.at ? place : other, seen = Math.max(place.seen ?? 0, other.seen ?? 0);
      all[device] = { ...last, ...(seen ? { seen } : {}) };
    }
    riwayat[id] = kept(all);
  }
  return { version: 1, riwayat };
}

/**
 * The place to offer: the latest reached on another phone, when it is later than where this one
 * had stopped (`opened`: its own record when the reader opened, 0 for a phone that has none), and
 * not taken up or put aside already.
 */
export function placeElsewhere(state: PlacesState, riwayah: Riwayah, device: string, opened: number): Place | null {
  const devices = state.riwayat[riwayah] ?? {}, mine = devices[device];
  const [latest] = Object.entries(devices).filter(([id]) => id !== device).map(([, place]) => place).sort((a, b) => b.at - a.at);
  if (!latest || latest.at <= Math.max(opened, mine?.seen ?? 0)) return null;
  return mine && mine.surah === latest.surah && mine.ayah === latest.ayah ? null : latest;
}
