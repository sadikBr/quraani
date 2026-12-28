import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/**
 * A stand-in for `expo-file-system` on a temporary folder of this machine, and for the server its
 * downloads ask: `server.files[url]` holds `{ bytes, etag }`, and `server.cut` stops a download
 * after so many bytes, as a lost connection does. Like react-native's, it stays for the whole run.
 */
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'quraani-'));
export const server = { files: {}, cut: null, asked: [], picked: null };
export const temporary = () => fs.mkdtempSync(path.join(root, 'folder-'));
const at = (parts) => path.join(...parts.map((part) => typeof part === 'string' ? part : part.uri));

class Directory {
  constructor(...parts) { this.uri = at(parts); }
  get exists() { return fs.existsSync(this.uri) && fs.statSync(this.uri).isDirectory(); }
  get name() { return path.basename(this.uri); }
  get size() { return this.list().reduce((sum, entry) => sum + entry.size, 0); }
  create() { fs.mkdirSync(this.uri, { recursive: true }); }
  delete() { fs.rmSync(this.uri, { recursive: true }); }
  createFile(name) { if (!this.exists) throw new Error('No such folder'); let file = new File(this.uri, name); for (let i = 1; file.exists; i++) file = new File(this.uri, name.replace(/(\.\w+)$/, ` (${i})$1`)); file.create(); return file; }
  static async pickDirectoryAsync() { if (!server.picked) throw new Error('Cancelled'); return new Directory(server.picked); }
  list() { return fs.readdirSync(this.uri).map((name) => { const full = path.join(this.uri, name); return fs.statSync(full).isDirectory() ? new Directory(full) : new File(full); }); }
}
class File {
  constructor(...parts) { this.uri = at(parts); }
  get exists() { return fs.existsSync(this.uri) && fs.statSync(this.uri).isFile(); }
  get name() { return path.basename(this.uri); }
  get size() { return this.exists ? fs.statSync(this.uri).size : 0; }
  get parentDirectory() { return new Directory(path.dirname(this.uri)); }
  create() { if (this.exists) throw new Error('Exists'); fs.writeFileSync(this.uri, ''); }
  delete() { fs.unlinkSync(this.uri); }
  write(value) { fs.writeFileSync(this.uri, value); }
  async text() { return this.textSync(); }
  textSync() { return fs.readFileSync(this.uri, 'utf8'); }
  bytesSync() { return new Uint8Array(fs.readFileSync(this.uri)); }
  moveSync(target) { if (target.exists) throw new Error('Exists'); fs.renameSync(this.uri, target.uri); this.uri = target.uri; }
  open(mode) {
    const fd = fs.openSync(this.uri, mode === 'r' ? 'r' : 'r+');
    let offset = 0;
    return {
      get offset() { return offset; }, set offset(value) { offset = value; },
      readBytes(length) { const bytes = new Uint8Array(length), read = fs.readSync(fd, bytes, 0, length, offset); offset += read; return bytes.slice(0, read); },
      writeBytes(bytes) { fs.writeSync(fd, bytes, 0, bytes.length, offset); offset += bytes.length; },
      close() { fs.closeSync(fd); },
    };
  }
}
class DownloadTask {
  constructor(url, file, options = {}) { Object.assign(this, { url, file, options, from: 0 }); }
  static fromSavable({ url, fileUri, resumeData }, options) { const task = new DownloadTask(url, new File(fileUri), options); task.from = Number(resumeData); return task; }
  downloadAsync() { return this.run(); }
  resumeAsync() { return this.run(); }
  async run() {
    server.asked.push([this.url, this.from]);
    const file = server.files[this.url];
    if (!file) throw new Error('HTTP 404');
    const whole = file.bytes.subarray(this.from), sent = server.cut === null ? whole : whole.subarray(0, server.cut);
    fs.writeFileSync(this.file.uri, sent, { flag: this.from ? 'a' : 'w' });
    this.options.onProgress?.({ bytesWritten: this.from + sent.length, totalBytes: file.bytes.length });
    if (sent.length < whole.length) throw new Error('unexpected end of stream');
    return this.file;
  }
}
/** Answers the app's own requests for the same files. */
export async function serve(url, init = {}) {
  const file = server.files[String(url)];
  if (!file) return new Response('', { status: 404 });
  return new Response(init.method === 'HEAD' ? null : file.bytes, { status: 200, headers: { 'content-length': String(file.bytes.length), etag: file.etag ?? '' } });
}
export const fileSystem = () => ({
  File, Directory, DownloadTask, Paths: { document: root, cache: root, availableDiskSpace: 5e9 },
  FileMode: { ReadWrite: 'rw', ReadOnly: 'r', WriteOnly: 'w', Append: 'wa', Truncate: 'wt' },
});
