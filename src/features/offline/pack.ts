import { strFromU8, strToU8 } from 'fflate';

/**
 * Quranpedia's data files (quranpedia.net/dumps) hold a whole book, or a whole service, in one JSON
 * document: a header, then one entry for each ayah (`{"surah":2,"ayah":255,…}`). A large one is
 * tens of megabytes, too much to parse at once on a phone and to read again for each ayah. So a
 * file is cut into its entries as it is read, and each entry is written after the other in one
 * file, with where each ayah's begins: an ayah is then read alone, in a moment.
 */

const OPEN = 0x7b, MARK = strToU8('{"surah":'), AYAH = strToU8(',"ayah":');
/** Enough to hold an entry's beginning, up to the first digit of its ayah. */
const HEAD = MARK.length + 3 + AYAH.length + 1;
const digit = (byte: number) => byte >= 0x30 && byte <= 0x39;

export class DamagedFile extends Error {}

/** Cuts the document, given in pieces, into its header and its entries, each as its JSON text. */
export class EntrySplitter {
  private buffer = new Uint8Array(1 << 18);
  private length = 0;
  private scanned = 0;
  private start = -1;
  entries = 0;
  constructor(private readonly onHeader: (text: string) => void, private readonly onEntry: (text: string) => void) {}

  push(piece: Uint8Array) {
    if (this.length + piece.length > this.buffer.length) {
      const larger = new Uint8Array(Math.max(this.buffer.length * 2, this.length + piece.length));
      larger.set(this.buffer.subarray(0, this.length));
      this.buffer = larger;
    }
    this.buffer.set(piece, this.length);
    this.length += piece.length;
    this.scan();
  }

  /** The last entry, once the whole document was given. Its end must be the document's. */
  end() {
    this.scan(true);
    if (this.start < 0) throw new DamagedFile('No entries');
    const last = strFromU8(this.buffer.subarray(this.start, this.length)).trimEnd();
    if (!last.endsWith(']}')) throw new DamagedFile('Cut short');
    this.emit(last.slice(0, -2));
  }

  private emit(text: string) { this.entries++; this.onEntry(text); }

  /** An entry begins here. Text inside the document never looks like it: its quotes are escaped. */
  private begins(at: number) {
    for (let i = 1; i < MARK.length; i++) if (this.buffer[at + i] !== MARK[i]) return false;
    let next = at + MARK.length;
    if (!digit(this.buffer[next])) return false;
    while (digit(this.buffer[next])) next++;
    for (let i = 0; i < AYAH.length; i++) if (this.buffer[next + i] !== AYAH[i]) return false;
    return digit(this.buffer[next + AYAH.length]);
  }

  private scan(last = false) {
    const limit = last ? this.length : this.length - HEAD;
    let at = this.scanned;
    while (at < limit) {
      const found = this.buffer.indexOf(OPEN, at);
      if (found < 0 || found >= limit) { at = Math.max(at, limit); break; }
      if (this.begins(found)) {
        const before = strFromU8(this.buffer.subarray(Math.max(0, this.start), found));
        if (this.start < 0) this.onHeader(before);
        else this.emit(before.slice(0, before.lastIndexOf(',')));
        this.start = found;
      }
      at = found + 1;
    }
    // What was given back is dropped; the entry under way moves to the front.
    const keep = Math.max(0, this.start);
    if (keep > 0) {
      this.buffer.copyWithin(0, keep, this.length);
      this.length -= keep; at -= keep; this.start = 0;
    }
    this.scanned = Math.max(0, at);
  }
}

/** The header's own fields: the document without its entries. */
export function readHeader(text: string): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(`${text}]}`);
    if (value && typeof value === 'object') return value as Record<string, unknown>;
  } catch { /* Said below. */ }
  throw new DamagedFile('Unexpected header');
}

/** Where each ayah's entry begins in the file, and its length: `{"2:255": [1024, 300]}`. */
export type PackIndex = Record<string, [number, number]>;
export const ayahPlace = (surah: number, ayah: number) => `${surah}:${ayah}`;

/** Passages often cover several ayahs, one after the other, and are given again for each: kept once. */
const RECENT = 48, FLUSH = 1 << 18;

export class PackWriter {
  readonly index: PackIndex = {};
  bytes = 0;
  private waiting: Uint8Array[] = [];
  private waitingBytes = 0;
  private recent = new Map<string, [number, number]>();
  constructor(private readonly write: (bytes: Uint8Array) => void) {}

  add(surah: number, ayah: number, value: unknown) {
    const text = JSON.stringify(value), known = this.recent.get(text);
    if (known) { this.index[ayahPlace(surah, ayah)] = known; return; }
    const bytes = strToU8(text), place: [number, number] = [this.bytes, bytes.length];
    this.index[ayahPlace(surah, ayah)] = place;
    this.recent.set(text, place);
    if (this.recent.size > RECENT) this.recent.delete(this.recent.keys().next().value!);
    this.waiting.push(bytes);
    this.bytes += bytes.length; this.waitingBytes += bytes.length;
    if (this.waitingBytes >= FLUSH) this.flush();
  }

  flush() {
    if (!this.waitingBytes) return;
    const all = new Uint8Array(this.waitingBytes);
    let at = 0;
    for (const bytes of this.waiting) { all.set(bytes, at); at += bytes.length; }
    this.write(all);
    this.waiting = []; this.waitingBytes = 0;
  }
}
