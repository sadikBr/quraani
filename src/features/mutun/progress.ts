import { BOOK_IDS, BOOK_UNITS, isBookId, type BookId } from './books';

/**
 * Where one stopped in each book of «المتون», and what one has memorised of it. Each unit says when
 * it was last marked or unmarked: two phones' copies keep the latest of each. Pure; tested in
 * `tests/mutun.test.js`.
 */
interface BookProgress {
  /** The hadith or verse one was at. */
  unit: number; at: number;
  /** When each was memorised; below zero, when that was taken back. */
  known: Record<number, number>;
}
export interface MutunState { version: 1; books: { [id in BookId]?: BookProgress } }
export const MUTUN_KEY = 'mutun:v1';
export const defaultMutunState: MutunState = { version: 1, books: {} };

const isTime = (value: unknown): value is number => Number.isSafeInteger(value) && value !== 0;
const inBook = (id: BookId, unit: unknown): unit is number => Number.isInteger(unit) && (unit as number) >= 1 && (unit as number) <= BOOK_UNITS[id];
/** Reads saved data, keeping whatever is valid. */
export function decodeMutun(raw: string | null): MutunState {
  if (raw === null) return defaultMutunState;
  let saved: Partial<MutunState> | null;
  try { saved = JSON.parse(raw); } catch { return defaultMutunState; }
  if (!saved || saved.version !== 1) return defaultMutunState;
  const books: MutunState['books'] = {};
  for (const [id, b] of Object.entries(saved.books ?? {})) {
    if (!isBookId(id) || !b || !isTime(b.at)) continue;
    books[id] = { unit: inBook(id, b.unit) ? b.unit : 1, at: b.at, known: Object.fromEntries(Object.entries(b.known ?? {}).filter(([unit, at]) => inBook(id, Number(unit)) && isTime(at))) };
  }
  return { version: 1, books };
}

export type MutunChange = { book: BookId; at: number } & (
  /** The book is open at a unit. */
  | { type: 'open'; unit: number }
  /** Units memorised, or no longer. */
  | { type: 'mark'; units: readonly number[]; known: boolean });
export function applyMutun(state: MutunState, change: MutunChange): MutunState {
  const { book, at } = change, before = state.books[book] ?? { unit: 1, at, known: {} };
  const next = change.type === 'open' ? { ...before, unit: change.unit, at }
    : { ...before, known: { ...before.known, ...Object.fromEntries(change.units.map((unit) => [unit, change.known ? at : -at])) } };
  return { ...state, books: { ...state.books, [book]: next } };
}

export function mergeMutun(phone: MutunState, account: MutunState): MutunState {
  const books: MutunState['books'] = { ...account.books };
  for (const id of BOOK_IDS) {
    const mine = phone.books[id], other = books[id];
    if (!mine) continue;
    if (!other) { books[id] = mine; continue; }
    const known = { ...other.known };
    for (const [unit, at] of Object.entries(mine.known)) if (Math.abs(at) > Math.abs(known[Number(unit)] ?? 0)) known[Number(unit)] = at;
    books[id] = { ...(mine.at > other.at ? mine : other), known };
  }
  return { version: 1, books };
}

export const isKnown = (state: MutunState, book: BookId, unit: number) => (state.books[book]?.known[unit] ?? 0) > 0;
/** How many are memorised from one unit to another; of the whole book when none are given. */
export function knownIn(state: MutunState, book: BookId, from = 1, to = BOOK_UNITS[book]): number {
  let count = 0;
  for (let unit = from; unit <= to; unit++) if (isKnown(state, book, unit)) count++;
  return count;
}
/** The book last open. */
export const lastBook = (state: MutunState): BookId | undefined => BOOK_IDS.filter((id) => state.books[id]).sort((a, b) => state.books[b]!.at - state.books[a]!.at)[0];
