import { inflateSync, strFromU8 } from 'fflate';
import { DamagedFile } from './pack';

/**
 * Reads one file out of a ZIP archive kept as it was downloaded: the archive's list of files is at
 * its end, so a page of the mushaf is read without unpacking the other six hundred.
 */
export interface Bytes { size: number; read: (offset: number, length: number) => Uint8Array }
export interface ZipEntry { offset: number; packed: number; size: number; method: number }

const u16 = (b: Uint8Array, at: number) => b[at] | (b[at + 1] << 8);
const u32 = (b: Uint8Array, at: number) => (b[at] | (b[at + 1] << 8) | (b[at + 2] << 16) | (b[at + 3] << 24)) >>> 0;
const END = 0x06054b50, LISTED = 0x02014b50, LOCAL = 0x04034b50;

export function readZipList(source: Bytes): Map<string, ZipEntry> {
  const tail = source.read(Math.max(0, source.size - 66_000), Math.min(66_000, source.size));
  let end = tail.length - 22;
  while (end >= 0 && u32(tail, end) !== END) end--;
  if (end < 0) throw new DamagedFile('Not a whole archive');
  const count = u16(tail, end + 10), size = u32(tail, end + 12), offset = u32(tail, end + 16);
  if (offset + size > source.size) throw new DamagedFile('Not a whole archive');
  const list = source.read(offset, size), entries = new Map<string, ZipEntry>();
  for (let i = 0, at = 0; i < count; i++) {
    if (at + 46 > list.length || u32(list, at) !== LISTED) throw new DamagedFile('Unexpected archive');
    const name = u16(list, at + 28);
    entries.set(strFromU8(list.subarray(at + 46, at + 46 + name)), { method: u16(list, at + 10), packed: u32(list, at + 20), size: u32(list, at + 24), offset: u32(list, at + 42) });
    at += 46 + name + u16(list, at + 30) + u16(list, at + 32);
  }
  return entries;
}

export function readZipEntry(source: Bytes, entry: ZipEntry): Uint8Array {
  const head = source.read(entry.offset, 30);
  if (head.length < 30 || u32(head, 0) !== LOCAL) throw new DamagedFile('Unexpected archive');
  const packed = source.read(entry.offset + 30 + u16(head, 26) + u16(head, 28), entry.packed);
  if (packed.length !== entry.packed) throw new DamagedFile('Not a whole archive');
  if (entry.method === 0) return packed;
  if (entry.method !== 8) throw new DamagedFile('Unknown compression');
  const bytes = inflateSync(packed, { out: new Uint8Array(entry.size) });
  if (bytes.length !== entry.size) throw new DamagedFile('Damaged page');
  return bytes;
}

export const pageFile = (page: number) => `${String(page).padStart(3, '0')}.svg`;
/** Every page of the mushaf is in the archive. */
export function assertWholeMushaf(entries: Map<string, ZipEntry>) {
  for (let page = 1; page <= 604; page++) if (!entries.get(pageFile(page))?.size) throw new DamagedFile(`Page ${page} is missing`);
}
