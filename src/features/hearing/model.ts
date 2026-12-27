import { Directory, File, Paths } from 'expo-file-system';

/** The speech model's two files, as in this repository's release `hearing-model-1` (see README.md). */
const BASE = 'https://github.com/sadikBr/quraani/releases/download/hearing-model-1';
const FILES = [
  { name: 'model.int8.onnx', size: 36_081_762, md5: '7bb5013a682842553f532bc6194cd953' },
  { name: 'tokens.txt', size: 180, md5: '775fb2ee0fbe556ac70bc8b9177990c1' },
] as const;
export const MODEL_MB = 36;
const total = FILES.reduce((n, f) => n + f.size, 0);

const folder = () => new Directory(Paths.document, 'hearing-model-1');
export class ModelError extends Error { constructor(readonly issue: 'network' | 'storage' | 'damaged') { super(issue); } }

/** Where the model is, once it is whole on the phone; null otherwise. */
export function modelFolder(): string | null {
  try { return FILES.every((f) => { const file = new File(folder(), f.name); return file.exists && file.size === f.size; }) ? folder().uri : null; } catch { return null; }
}

export async function downloadModel(onProgress: (share: number) => void, signal: AbortSignal): Promise<void> {
  const dir = folder();
  try {
    if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
    if (Paths.availableDiskSpace < total * 1.5) throw new ModelError('storage');
  } catch { throw new ModelError('storage'); }
  let before = 0;
  for (const f of FILES) {
    const file = new File(dir, f.name), part = new File(dir, `${f.name}.part`);
    if (!(file.exists && file.size === f.size)) {
      try {
        if (part.exists) part.delete();
        await File.createDownloadTask(`${BASE}/${f.name}`, part, { signal, onProgress: ({ bytesWritten }) => onProgress(Math.min(1, (before + bytesWritten) / total)) }).downloadAsync();
      } catch (error) { if (signal.aborted) throw error; throw new ModelError('network'); }
      let whole = false;
      try { whole = part.size === f.size && part.info({ md5: true }).md5?.toLowerCase() === f.md5; } catch { /* Not whole. */ }
      if (!whole) { try { part.delete(); } catch { /* Written over next time. */ } throw new ModelError('damaged'); }
      try { if (file.exists) file.delete(); part.moveSync(file); } catch { throw new ModelError('storage'); }
    }
    before += f.size;
    onProgress(before / total);
  }
}

export function removeModel() { try { const dir = folder(); if (dir.exists) dir.delete(); } catch { /* Removed another time. */ } }
