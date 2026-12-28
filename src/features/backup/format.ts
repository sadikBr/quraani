import { canonical, hash } from '@/features/account/sync/fingerprint';
import type { DocumentSource } from '@/features/account/sync/types';
import { decodeHalaqat, type HalaqatState } from '@/features/halaqat/model';

/**
 * A copy of the user's data in one file: the same datasets the account keeps (`account/registry.ts`),
 * read and put back through their own stores. The prayer settings stay out of it, as they do of the
 * account: they hold the phone's location.
 */
export interface Backup {
  format: 'quraani-backup';
  version: 1;
  /** When it was made (ms). */
  at: number;
  app: string;
  documents: Record<string, unknown>;
  halaqat?: HalaqatState;
}

export type BackupProblem = 'folder' | 'space' | 'notBackup' | 'newer' | 'busy';
export class BackupError extends Error { constructor(readonly issue: BackupProblem) { super(issue); } }

/** The phone's data as it is now; undefined while some of it is still being read (a copy is whole, or not made). */
export function snapshot(sources: readonly DocumentSource[], halaqat: HalaqatState | undefined): { documents: Record<string, unknown>; halaqat: HalaqatState; empty: boolean; mark: string } | undefined {
  if (!halaqat) return undefined;
  const documents: Record<string, unknown> = {}, marks: string[] = [];
  let empty = !halaqat.halaqat.length;
  for (const source of [...sources].sort((a, b) => a.key.localeCompare(b.key))) {
    const raw = source.read();
    if (raw === undefined) return undefined;
    documents[source.key] = JSON.parse(raw);
    marks.push(source.key, raw);
    // Settings alone, which the app writes by itself, are not yet anyone's progress.
    if (source.policy !== 'restore' && !source.empty(raw)) empty = false;
  }
  if (!Object.keys(documents).length) return undefined;
  return { documents, halaqat, empty, mark: hash([...marks, canonical(halaqat)].join('\n')) };
}

export const encodeBackup = (data: { documents: Record<string, unknown>; halaqat: HalaqatState }, at: number, app: string) =>
  JSON.stringify({ format: 'quraani-backup', version: 1, at, app, documents: data.documents, halaqat: data.halaqat } satisfies Backup);

export function decodeBackup(text: string): Backup {
  let value: Partial<Backup> | null;
  try { value = JSON.parse(text) as Partial<Backup> | null; } catch { throw new BackupError('notBackup'); }
  if (value?.format !== 'quraani-backup') throw new BackupError('notBackup');
  if (value.version !== 1) throw new BackupError('newer');
  if (!Number.isFinite(value.at) || !value.documents || typeof value.documents !== 'object' || Array.isArray(value.documents)) throw new BackupError('notBackup');
  return value as Backup;
}

/** What a restored list of halaqat is: the copy's, and those begun since. Signed in, a halaqa the phone has stays as the account knows it. */
export function restoredHalaqat(current: HalaqatState, copy: HalaqatState, signedIn: boolean): HalaqatState {
  const own = new Set(current.halaqat.map((h) => h.id)), copied = new Set(copy.halaqat.map((h) => h.id));
  return signedIn ? { ...current, halaqat: [...current.halaqat, ...copy.halaqat.filter((h) => !own.has(h.id))] }
    : { ...current, halaqat: [...copy.halaqat, ...current.halaqat.filter((h) => !copied.has(h.id))] };
}

/**
 * Reads all of a copy before any of it is put back: one this version can't use whole changes
 * nothing. `exact`: to undo a restore, what was empty is emptied again.
 */
export function readable(backup: Backup, sources: readonly DocumentSource[], exact = false) {
  try {
    const documents = sources.flatMap((source) => {
      if (!(source.key in backup.documents)) return [];
      const raw = JSON.stringify(backup.documents[source.key]);
      source.check(raw);
      // An empty part of a copy never takes the place of something.
      return !exact && source.empty(raw) ? [] : [{ source, raw }];
    });
    return { documents, halaqat: backup.halaqat ? decodeHalaqat(JSON.stringify(backup.halaqat)) : undefined };
  } catch { throw new BackupError('newer'); }
}

// The files -------------------------------------------------------------------------------------

const two = (n: number) => String(n).padStart(2, '0');
/** `quraani-2026-12-28-210733.json`: read by its name, and in order. */
export const copyName = (at: Date) => `quraani-${at.getFullYear()}-${two(at.getMonth() + 1)}-${two(at.getDate())}-${two(at.getHours())}${two(at.getMinutes())}${two(at.getSeconds())}.json`;
export interface Copy { name: string; day: string; /** «21:07». */ time: string; /** What puts it in order. */ order: string }
/** A copy by its file's name (a file manager may add « (1)»); null for anything else in the folder. */
export function readName(name: string): Copy | null {
  const found = /^quraani-(\d{4}-\d{2}-\d{2})-(\d{2})(\d{2})(\d{2})(?: ?\(\d+\))?\.json$/.exec(name);
  return found ? { name, day: found[1], time: `${found[2]}:${found[3]}`, order: found.slice(1, 5).join('') } : null;
}
export const newestFirst = (a: Copy, b: Copy) => a.order < b.order ? 1 : a.order > b.order ? -1 : 0;

const DAYS = 7, MONTHS = 3;
/**
 * The copies no longer needed: the last of each of the seven latest days is kept, and the last of
 * each of the three latest months, so a loss noticed late can still be undone.
 */
export function outdated(copies: readonly Copy[]): Copy[] {
  const days = new Set<string>(), months = new Set<string>(), keep = new Set<Copy>();
  for (const copy of [...copies].sort(newestFirst)) {
    const month = copy.day.slice(0, 7);
    if (!days.has(copy.day) && days.size < DAYS) { days.add(copy.day); keep.add(copy); }
    if (!months.has(month) && months.size < MONTHS) { months.add(month); keep.add(copy); }
  }
  return copies.filter((copy) => !keep.has(copy));
}
