import { Platform } from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';
import { BackupError, newestFirst, outdated, readName, type Copy } from './format';

/**
 * The folder the user chose for the copies, outside the app: Android keeps the app's leave to write
 * there (taken once, by its own folder picker), and what is in it stays when the app is removed.
 */
export const backupSupported = Platform.OS === 'android';
/** The picker opens on «Documents», a folder an app may be given; the phone's root and «Download» are not. */
const DOCUMENTS = 'content://com.android.externalstorage.documents/document/primary%3ADocuments';

/** A name out of a chosen folder's address (`…/tree/primary%3ADocuments%2Fقرآني`). */
export function lastName(uri: string) {
  let path = uri.replace(/\/+$/, '');
  try { path = decodeURIComponent(path); } catch { /* As it is. */ }
  return path.split(/[/:]/).pop() ?? '';
}

/** Null when the user turned back. */
export async function chooseFolder(): Promise<string | null> {
  try { return (await Directory.pickDirectoryAsync(DOCUMENTS)).uri; } catch { return null; }
}
export async function chooseFile(): Promise<string | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'application/octet-stream', 'text/plain'] });
  if (picked.canceled) return null;
  try { return await picked.result.text(); } catch { throw new BackupError('notBackup'); }
}

const files = (folder: string) => new Directory(folder).list().flatMap((entry) => {
  const copy = entry instanceof File ? readName(lastName(entry.uri)) : null;
  return copy ? [{ copy, file: entry as File }] : [];
});
export function listCopies(folder: string): Copy[] {
  try { return files(folder).map(({ copy }) => copy).sort(newestFirst); } catch { throw new BackupError('folder'); }
}
export function readCopy(folder: string, name: string): string {
  const found = (() => { try { return files(folder).find(({ copy }) => copy.name === name)?.file; } catch { throw new BackupError('folder'); } })();
  if (!found) throw new BackupError('folder');
  try { return found.textSync(); } catch { throw new BackupError('folder'); }
}

/** Writes a copy beside the others and reads it back; only then are those it takes the place of removed. */
export function writeCopy(folder: string, name: string, text: string) {
  const dir = new Directory(folder);
  try { if (!dir.exists) throw new Error('Gone'); } catch { throw new BackupError('folder'); }
  let file: File | undefined;
  try {
    file = dir.createFile(name, 'application/json');
    file.write(text);
    if (file.textSync() !== text) throw new Error('Cut short');
  } catch (error) {
    try { file?.delete(); } catch { /* It does not read as a copy. */ }
    throw new BackupError(/space|ENOSPC/i.test(String(error)) ? 'space' : 'folder');
  }
  try {
    const all = files(folder), old = new Set(outdated(all.map(({ copy }) => copy)));
    for (const { copy, file: other } of all) if (old.has(copy)) other.delete();
  } catch { /* Removed another time. */ }
}

// Inside the app: what the phone had before a copy was put back, to undo it.
const before = () => new File(Paths.document, 'before-restore.json');
export function keepBefore(text: string) { try { before().write(text); } catch { throw new BackupError('space'); } }
export function readBefore(): string | null { try { return before().exists ? before().textSync() : null; } catch { return null; } }
export function forgetBefore() { try { if (before().exists) before().delete(); } catch { /* Written over next time. */ } }

/** A copy as a file of the app's own, to be handed to another app. */
export function fileToSend(name: string, text: string): string {
  const file = new File(Paths.cache, name);
  try { if (file.exists) file.delete(); file.write(text); } catch { throw new BackupError('space'); }
  return file.uri;
}
