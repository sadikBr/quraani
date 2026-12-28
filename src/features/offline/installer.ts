import { Directory, DownloadTask, File, FileMode, Paths } from 'expo-file-system';
import { Gunzip, gzipSync, strToU8 } from 'fflate';
import {
  decodeFatwas, decodeMeanings, decodeNotes, decodeQiraat, decodeSayings, decodeSimilar, decodeTopics,
} from '@/lib/quranpedia/ayah-services';
import type { SavedService, SavedServices } from '@/lib/quranpedia/offline-first';
import { decodeBookContent, type RelatedText } from '@/lib/quranpedia/related-content';
import { loadReaderContent } from '@/features/quran-reader/services/reader-service';
import { fetchTajweed, fetchTajweedFont } from '@/features/quran-reader/services/tajweed-source';
import { decodeTajweedPrintedSurah, decodeTajweedSurah } from '@/features/quran-reader/utils/tajweed';
import { urlOf, type OfflineItem } from './catalog';
import { bytesOf, changed, fileIn, folder, inTajweed, readJson, TAJWEED, type Saved } from './library';
import { DamagedFile, EntrySplitter, PackWriter, readHeader } from './pack';
import { assertWholeMushaf, readZipList } from './zip';

export type OfflineProblem = 'network' | 'storage' | 'damaged';
export class OfflineError extends Error { constructor(readonly issue: OfflineProblem) { super(issue); } }
export type Report = (share: number, preparing?: boolean) => void;

const decoders: { [K in SavedService]: (value: unknown) => SavedServices[K] } = {
  meanings: decodeMeanings, similar: decodeSimilar, qiraat: decodeQiraat, topics: decodeTopics, fatwa: decodeFatwas, notes: decodeNotes, sayings: decodeSayings,
};
/** Gives the screen a turn between pieces of work. */
const turn = () => new Promise<void>((resolve) => setTimeout(resolve, 0));
class Stopped extends Error {}
const stopped = (signal: AbortSignal) => { if (signal.aborted) throw new Stopped(); };
const remove = (file: File | Directory) => { try { if (file.exists) file.delete(); } catch { /* Written over next time. */ } };
/** Work on the phone's storage: a failure there is said to be one (no room, mostly). */
function onDisk<T>(work: () => T): T {
  try { return work(); } catch (error) { if (error instanceof DamagedFile) throw error; throw new OfflineError('storage'); }
}
function makeFolder() { onDisk(() => { for (const dir of [folder(), new Directory(folder(), TAJWEED)]) if (!dir.exists) dir.create({ intermediates: true, idempotent: true }); }); }

interface Part { url: string; mark: string; total: number }
const partOf = (id: string) => fileIn(`${id}.part`);
const partInfo = (id: string) => fileIn(`${id}.part.json`);
/** Files of the coloured mushaf: 604 fonts, and each surah's text twice (the printed pages, and the text view). */
const TAJWEED_FILES = 604 + 114 * 2;

/** How much of an item waits on the phone from a download cut short, 0 to 1. */
export function begun(item: OfflineItem): number {
  try {
    if (item.id === 'mushaf-tajweed') { const dir = new Directory(folder(), TAJWEED); return dir.exists ? Math.min(0.99, dir.list().length / TAJWEED_FILES) : 0; }
    const info = readJson<Part>(partInfo(item.id)), part = partOf(item.id);
    return info?.total && part.exists ? Math.min(0.99, part.size / info.total) : 0;
  } catch { return 0; }
}
export function forgetPart(id: string) { remove(partOf(id)); remove(partInfo(id)); if (id === 'mushaf-tajweed') remove(new Directory(folder(), TAJWEED)); }

/** The size of a file at the source, and its mark, which changes with it. */
export async function lookAt(url: string, signal?: AbortSignal) {
  const response = await fetch(url, { method: 'HEAD', signal, headers: { 'Cache-Control': 'no-cache' } });
  if (!response.ok) throw new OfflineError('network');
  const total = Number(response.headers.get('content-length')) || 0;
  return { total, mark: response.headers.get('etag') ?? response.headers.get('last-modified') ?? '' };
}

/** Downloads a file, going on from where an earlier attempt stopped when the file is still the same. */
async function download(item: OfflineItem, report: Report, signal: AbortSignal): Promise<{ file: File; mark: string }> {
  const url = urlOf(item), part = partOf(item.id), info = partInfo(item.id);
  let total = 0, mark = '';
  // A translation is compressed as it is sent, so its size on the way is not known; it is small, and taken again whole.
  if (item.kind !== 'translation') {
    try { ({ total, mark } = await lookAt(url, signal)); } catch { stopped(signal); throw new OfflineError('network'); }
  }
  const known = readJson<Part>(info), same = !!total && !!mark && known?.url === url && known.mark === mark && known.total === total && part.exists && part.size <= total;
  if (!same) { remove(part); onDisk(() => info.write(JSON.stringify({ url, mark, total } satisfies Part))); }
  const size = total || item.bytes, have = same ? part.size : 0;
  onDisk(() => { if (Paths.availableDiskSpace < (size - have) * 1.2 + 20_000_000) throw new Error('No room'); });
  if (!total || have < total) {
    const options = { signal, onProgress: ({ bytesWritten }: { bytesWritten: number }) => report(Math.min(1, bytesWritten / size)) };
    const task = have > 0 ? DownloadTask.fromSavable({ url, fileUri: part.uri, isDirectory: false, resumeData: String(have) }, options) : new DownloadTask(url, part, options);
    const left = new Promise<never>((_, reject) => signal.addEventListener('abort', () => reject(new Stopped()), { once: true }));
    left.catch(() => {});
    try { await Promise.race([have > 0 ? task.resumeAsync() : task.downloadAsync(), left]); }
    catch (error) { stopped(signal); throw new OfflineError(/space|ENOSPC/i.test(String(error)) ? 'storage' : 'network'); }
  }
  stopped(signal);
  const file = partOf(item.id);
  if (total && file.size !== total) { if (file.size > total) forgetPart(item.id); throw new OfflineError('network'); }
  return { file, mark };
}

/** Puts an item's new files in place of the old, its description last. */
function finish(value: Saved, files: Record<string, File>) {
  onDisk(() => {
    const { id } = value.item, meta = fileIn(`${id}.meta.json`);
    remove(meta);
    for (const [name, file] of Object.entries(files)) { const target = fileIn(name); if (target.exists) target.delete(); file.moveSync(target); }
    meta.write(JSON.stringify(value));
  });
  remove(partInfo(value.item.id)); remove(partOf(value.item.id));
  changed(value.item.id, value);
}

type Texts = Pick<RelatedText, 'texts' | 'citations'>;
async function writePack(item: OfflineItem, fill: (writer: PackWriter) => Promise<About>, mark: string) {
  const data = fileIn(`${item.id}.data.new`), index = fileIn(`${item.id}.index.new`);
  remove(data); remove(index);
  onDisk(() => data.create());
  const handle = onDisk(() => data.open(FileMode.ReadWrite));
  try {
    const writer = new PackWriter((bytes) => onDisk(() => handle.writeBytes(bytes)));
    const about = await fill(writer);
    writer.flush();
    handle.close();
    onDisk(() => index.write(JSON.stringify(writer.index)));
    finish({ version: 1, item, bytes: data.size + index.size, savedAt: Date.now(), ...about, ...(mark ? { mark } : {}) }, { [`${item.id}.data`]: data, [`${item.id}.index.json`]: index });
  } catch (error) {
    try { handle.close(); } catch { /* Closed already. */ }
    remove(data); remove(index);
    // A file that cannot be read is not kept to go on from.
    if (error instanceof OfflineError || error instanceof Stopped) throw error;
    forgetPart(item.id);
    throw new OfflineError('damaged');
  }
}
type About = Pick<Saved, 'book' | 'direction' | 'language'>;

interface Entry { surah: number; ayah: number; [field: string]: unknown }

/** A book, or a service: the source's file is read piece by piece, each ayah's entry kept as the app shows it. */
function installEntries(item: OfflineItem & { kind: 'book' | 'service' }, file: File, mark: string, report: Report, signal: AbortSignal) {
  return writePack(item, async (writer) => {
    let header: Record<string, unknown> = {}, about: About = {};
    const splitter = new EntrySplitter((text) => { header = readHeader(text); }, (text) => {
      const value = JSON.parse(text) as Entry;
      if (item.kind === 'service') {
        const content = decoders[item.service](value[item.service]);
        if (content.length) writer.add(value.surah, value.ayah, content);
        return;
      }
      const content = decodeBookContent({ book: header.book, content: value.content });
      if (!about.book) {
        if (content.book.id !== item.book) throw new DamagedFile('Another book');
        about = { book: { ...content.book, author: content.book.author || item.author }, direction: content.direction };
      }
      if (content.texts.some((text) => text.trim())) writer.add(value.surah, value.ayah, { texts: content.texts, citations: content.citations } satisfies Texts);
    });
    let ended = false;
    const gunzip = new Gunzip((piece, last) => { splitter.push(piece); ended = last; });
    const source = bytesOf(file), step = 1 << 15;
    for (let at = 0; at < source.size; at += step) {
      try { gunzip.push(source.read(at, step), at + step >= source.size); }
      catch (error) { throw error instanceof OfflineError ? error : new DamagedFile(String(error)); }
      report(Math.min(1, (at + step) / source.size), true);
      await turn(); stopped(signal);
    }
    if (!ended) throw new DamagedFile('Cut short');
    splitter.end();
    return about;
  }, mark);
}

interface TranslationFile { id?: unknown; name?: unknown; language?: unknown; locale_code?: unknown; direction?: unknown; ayahs?: unknown }
function installTranslation(item: OfflineItem & { kind: 'translation' }, file: File, mark: string) {
  return writePack(item, async (writer) => {
    const value = JSON.parse(file.textSync()) as TranslationFile;
    const code = typeof value.locale_code === 'string' ? value.locale_code.toLowerCase().split(/[-_]/)[0] : '';
    if (value.id !== item.book || typeof value.name !== 'string' || !/^[a-z]{2,3}$/.test(code) || !Array.isArray(value.ayahs)) throw new DamagedFile('Unexpected translation');
    let count = 0;
    for (const ayah of value.ayahs as { surah_number?: unknown; ayah_number?: unknown; translated_text?: unknown }[]) {
      if (typeof ayah?.translated_text !== 'string' || !ayah.translated_text.trim() || !Number.isInteger(ayah.surah_number) || !Number.isInteger(ayah.ayah_number)) continue;
      writer.add(ayah.surah_number as number, ayah.ayah_number as number, { texts: [ayah.translated_text] } satisfies Texts);
      if (++count % 500 === 0) await turn();
    }
    if (!count) throw new DamagedFile('Unexpected translation');
    return { book: { id: item.book, name: value.name, author: '' }, direction: value.direction === 'rtl' ? 'rtl' as const : 'ltr' as const, language: { code, localName: typeof value.language === 'string' ? value.language : item.title } };
  }, mark);
}

/** The coloured mushaf comes page by page and surah by surah; what is already there is kept. */
async function installTajweed(item: OfflineItem, report: Report, signal: AbortSignal) {
  const { data } = await loadReaderContent('hafs');
  onDisk(() => { if (Paths.availableDiskSpace < item.bytes * 1.2) throw new Error('No room'); });
  const jobs = [
    ...data.quran.surahs.flatMap((surah) => (['tajweed', 'tajweed-uthmani'] as const).map((format) => ({ name: `${format}-${surah.number}.gz`, async bytes() {
      const html = await fetchTajweed(format, surah.number, signal);
      try { if (format === 'tajweed') decodeTajweedSurah(html, surah); else decodeTajweedPrintedSurah(html, surah); } catch { throw new OfflineError('damaged'); }
      return gzipSync(strToU8(html), { level: 1 });
    } }))),
    ...Array.from({ length: 604 }, (_, i) => ({ name: `p${i + 1}.woff2`, bytes: () => fetchTajweedFont(i + 1, signal) })),
  ].filter(({ name }) => !inTajweed(name).exists);
  let done = TAJWEED_FILES - jobs.length, next = 0;
  report(done / TAJWEED_FILES);
  const worker = async () => {
    while (next < jobs.length) {
      const job = jobs[next++];
      stopped(signal);
      let bytes: Uint8Array;
      try { bytes = await job.bytes(); } catch (error) { stopped(signal); throw error instanceof OfflineError ? error : new OfflineError('network'); }
      stopped(signal);
      const target = inTajweed(job.name), part = fileIn(`${job.name}.part`);
      onDisk(() => { remove(part); part.write(bytes); part.moveSync(target); });
      report(++done / TAJWEED_FILES);
      await turn();
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  finish({ version: 1, item, bytes: new Directory(folder(), TAJWEED).size ?? item.bytes, savedAt: Date.now() }, {});
}

/** Downloads an item and prepares it to be read without a connection. */
export async function installItem(item: OfflineItem, report: Report, signal: AbortSignal): Promise<void> {
  makeFolder();
  if (item.id === 'mushaf-tajweed') return installTajweed(item, report, signal);
  const { file, mark } = await download(item, report, signal);
  if (item.kind === 'mushaf') {
    try { assertWholeMushaf(readZipList(bytesOf(file))); } catch { forgetPart(item.id); throw new OfflineError('damaged'); }
    const { size } = file;
    finish({ version: 1, item, bytes: size, savedAt: Date.now(), ...(mark ? { mark } : {}) }, { [`${item.id}.zip`]: file });
  } else if (item.kind === 'translation') { report(1, true); await turn(); await installTranslation(item, file, mark); }
  else await installEntries(item, file, mark, report, signal);
}

/** Removes an item from the phone, with what is left of its download. */
export function removeItem(id: string) {
  remove(fileIn(`${id}.meta.json`));
  for (const ending of ['data', 'index.json', 'zip']) remove(fileIn(`${id}.${ending}`));
  forgetPart(id);
  changed(id, null);
}
