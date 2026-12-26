import { RIWAYAT, type Riwayah } from '@/features/quran-reader/riwayat';

/**
 * What the user writes on ayahs, and the groups their marked ayahs are put in («للحفظ»، «للتدبّر»).
 * Kept per riwayah, as the marks are, by surah and ayah («2:255»). Every record says when it last
 * changed (`at`, ms), and one taken away stays as an empty record: two phones' copies are made into
 * one by keeping the latest of each, and nothing comes back. Pure; tested in `tests/notes.test.js`.
 */

export interface Note { text: string; at: number }
export interface Group { id: string; name: string; at: number; deleted?: true }
/** The groups an ayah is in. */
export interface Membership { groups: string[]; at: number }
export interface RiwayahNotes {
  notes: Record<string, Note>;
  /** In the order they were made. */
  groups: Group[];
  members: Record<string, Membership>;
}
export interface NotesState { version: 1; riwayat: Partial<Record<Riwayah, RiwayahNotes>> }

export const NOTES_KEY = 'ayah-notes:v1';
export const defaultNotesState: NotesState = { version: 1, riwayat: {} };
export const MAX_NOTE = 2000;
export const MAX_GROUP_NAME = 30;
export const MAX_GROUPS = 20;
const empty: RiwayahNotes = { notes: {}, groups: [], members: {} };

const isKey = (key: string) => /^\d{1,3}:\d{1,3}$/.test(key);
const isTime = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0;
const isId = (value: unknown): value is string => typeof value === 'string' && /^[a-z0-9-]{1,40}$/.test(value);

function decodeRiwayah(value: unknown): RiwayahNotes {
  const r = (value ?? {}) as Partial<RiwayahNotes>;
  const notes: RiwayahNotes['notes'] = {}, members: RiwayahNotes['members'] = {};
  for (const [key, n] of Object.entries(r.notes ?? {})) if (isKey(key) && n && typeof n.text === 'string' && isTime(n.at)) notes[key] = { text: n.text.slice(0, MAX_NOTE), at: n.at };
  const seen = new Set<string>();
  const groups = (Array.isArray(r.groups) ? r.groups : []).filter((g): g is Group => !!g && isId(g.id) && typeof g.name === 'string' && isTime(g.at) && !seen.has(g.id) && !!seen.add(g.id))
    .map((g) => ({ id: g.id, name: g.name.slice(0, MAX_GROUP_NAME), at: g.at, ...(g.deleted === true ? { deleted: true as const } : {}) }));
  for (const [key, m] of Object.entries(r.members ?? {})) if (isKey(key) && m && Array.isArray(m.groups) && isTime(m.at)) members[key] = { groups: [...new Set(m.groups.filter(isId))], at: m.at };
  return { notes, groups, members };
}

/** Reads saved data, keeping whatever is valid. */
export function decodeNotes(raw: string | null): NotesState {
  if (raw === null) return defaultNotesState;
  let saved: Partial<NotesState> | null;
  try { saved = JSON.parse(raw); } catch { return defaultNotesState; }
  if (!saved || saved.version !== 1) return defaultNotesState;
  const riwayat: NotesState['riwayat'] = {};
  for (const [id, value] of Object.entries(saved.riwayat ?? {})) if (Object.prototype.hasOwnProperty.call(RIWAYAT, id)) riwayat[id as Riwayah] = decodeRiwayah(value);
  return { version: 1, riwayat };
}

export type NotesChange = { riwayah: Riwayah; at: number } & (
  | { type: 'note'; key: string; text: string }
  /** A group made or renamed. */
  | { type: 'group'; id: string; name: string }
  | { type: 'ungroup'; id: string }
  | { type: 'member'; key: string; group: string; on: boolean }
);

export const notesOf = (state: NotesState, riwayah: Riwayah) => state.riwayat[riwayah] ?? empty;
/** The groups there are (those deleted aside). */
export const groupsOf = (notes: RiwayahNotes) => notes.groups.filter((g) => !g.deleted);
/** The groups an ayah is in, in their order. */
export const groupsAt = (notes: RiwayahNotes, key: string) => groupsOf(notes).filter((g) => notes.members[key]?.groups.includes(g.id));
/** What is written on an ayah; empty when nothing is. */
export const noteAt = (notes: RiwayahNotes, key: string) => notes.notes[key]?.text ?? '';
/** The ayahs with something written on them, the latest first. */
export const notedAyahs = (notes: RiwayahNotes) => Object.entries(notes.notes).filter(([, n]) => n.text).sort(([, a], [, b]) => b.at - a.at).map(([key]) => key);

export function applyNotes(state: NotesState, change: NotesChange): NotesState {
  const current = notesOf(state, change.riwayah);
  const { at } = change;
  let next: RiwayahNotes = current;
  if (change.type === 'note') {
    const text = change.text.trim() ? change.text.slice(0, MAX_NOTE) : '';
    if (!isKey(change.key) || text === noteAt(current, change.key)) return state;
    next = { ...current, notes: { ...current.notes, [change.key]: { text, at } } };
  } else if (change.type === 'group') {
    const name = change.name.trim().slice(0, MAX_GROUP_NAME);
    const known = current.groups.find((g) => g.id === change.id);
    if (!name || !isId(change.id) || (known?.name === name && !known.deleted) || (!known && groupsOf(current).length >= MAX_GROUPS)) return state;
    next = { ...current, groups: known ? current.groups.map((g) => g === known ? { id: g.id, name, at } : g) : [...current.groups, { id: change.id, name, at }] };
  } else if (change.type === 'ungroup') {
    if (!groupsOf(current).some((g) => g.id === change.id)) return state;
    next = { ...current, groups: current.groups.map((g) => g.id === change.id ? { ...g, at, deleted: true } : g) };
  } else {
    const before = current.members[change.key]?.groups ?? [];
    if (!isKey(change.key) || before.includes(change.group) === change.on) return state;
    next = { ...current, members: { ...current.members, [change.key]: { groups: change.on ? [...before, change.group] : before.filter((id) => id !== change.group), at } } };
  }
  return { ...state, riwayat: { ...state.riwayat, [change.riwayah]: next } };
}

/** The latest of each record; of the same moment, the first. */
function latest<T extends { at: number }>(a: Record<string, T>, b: Record<string, T>) {
  const all = { ...a };
  for (const [key, value] of Object.entries(b)) if (!all[key] || value.at > all[key].at) all[key] = value;
  return all;
}

/** Two phones' copies made into one. */
export function mergeNotes(phone: NotesState, account: NotesState): NotesState {
  const riwayat: NotesState['riwayat'] = {};
  for (const id of Object.keys(RIWAYAT) as Riwayah[]) {
    const a = account.riwayat[id], b = phone.riwayat[id];
    if (!a || !b) { if (a ?? b) riwayat[id] = a ?? b; continue; }
    const groups = latest(Object.fromEntries(a.groups.map((g) => [g.id, g])), Object.fromEntries(b.groups.map((g) => [g.id, g])));
    riwayat[id] = { notes: latest(a.notes, b.notes), groups: Object.values(groups), members: latest(a.members, b.members) };
  }
  return { version: 1, riwayat };
}
