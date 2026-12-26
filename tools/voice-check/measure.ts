/**
 * How well the follower judges real recitations (`heard.json`, from the voice-check workflow):
 * false alarms on correct ones, and how many planted mistakes it finds. A mistake is planted in the
 * text, not the audio: a word added to it was "left out" by the reciter, one replaced was "said
 * differently". Run: bun tools/voice-check/measure.ts heard.json
 */
import { readFileSync } from 'node:fs';
import warsh from '../../assets/quran/mushaf-4.json';
import { createFollower, type HearingSource } from '../../src/features/hearing/follow';
import { expandBundledMushaf } from '../../src/lib/quranpedia/bundled';
import { decodeQuran } from '../../src/lib/quranpedia/validation';

interface Heard { reciter: string; surah: number; kind: string; parts: string[] }
const heard: Heard[] = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const ayahs = decodeQuran(expandBundledMushaf(warsh as never), 4).surahs.flatMap((s) => s.ayahs);
const plain: HearingSource = { ayahs };
const first = (surah: number) => ayahs.findIndex((a) => a.surahNumber === surah);
const show = process.argv.includes('--show');
const run = (source: HearingSource, surah: number, parts: string[]) => {
  const f = createFollower(source, first(surah), first(surah) + ayahs.filter((a) => a.surahNumber === surah).length);
  for (const part of parts) f.take(part);
  return f.state().words;
};
const by = new Map<string, Record<string, number>>();
const add = (key: string, name: string, n = 1) => { const row = by.get(key) ?? {}; row[name] = (row[name] ?? 0) + n; by.set(key, row); };
const marks: Record<string, number> = {};
for (const x of heard) {
  for (const w of run(plain, x.surah, x.parts)) {
    if (!w.status) continue;
    for (const key of [x.kind, `${x.kind === 'clean' ? 'clean' : ''} ${x.reciter}`.trim()]) if (key !== x.reciter) { add(key, w.status); add(key, 'all'); }
    if (x.kind === 'clean' && w.status !== 'ok') { const k = `${w.status} ${w.text.trim()} ← ${w.heard ?? ''}`; marks[k] = (marks[k] ?? 0) + 1; }
  }
}
for (const [key, r] of by) console.log(key.padEnd(28), 'words', r.all, ...(['wrong', 'missed', 'unclear'] as const).map((s) => `${s} ${((100 * (r[s] ?? 0)) / r.all).toFixed(2)}%`));
if (show) console.log(Object.entries(marks).filter(([k]) => !k.startsWith('unclear')).sort((a, b) => b[1] - a[1]).slice(0, 60).map(([k, n]) => `${n} ${k}`).join('\n'));

// Planted mistakes, every 25 words or so.
let seed = 7; const random = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
if (process.argv.includes('--plain')) process.exit();
const everyWord = ayahs.flatMap((a) => a.text.split(' ')).filter((w) => w.length > 6);
for (const kind of ['clean', 'phone', 'high']) for (const type of ['left out', 'changed', 'ayah left out'] as const) {
  let planted = 0, told = 0, doubted = 0;
  for (const x of heard.filter((h) => h.kind === kind && h.surah !== 36)) {
    const marked: { ayah: number; word: number }[] = [];
    const mine = ayahs.map((a, i) => {
      if (a.surahNumber !== x.surah || a.ayahNumber < 2) return a;
      if (type === 'ayah left out') { if (a.ayahNumber % 7 !== 3) return a; const other = ayahs[Math.floor(random() * 6000)].text.split(' ').slice(0, 5); marked.push({ ayah: i, word: -1 }); return { ...a, text: `${other.join(' ')} ${a.text}`, planted: other.length }; }
      const words = a.text.split(' '); if (words.length < 3 || random() > 0.4) return a;
      const at = 1 + Math.floor(random() * (words.length - 2)), other = everyWord[Math.floor(random() * everyWord.length)];
      marked.push({ ayah: i, word: at }); if (type === 'left out') words.splice(at, 0, other); else words[at] = other;
      return { ...a, text: words.join(' ') };
    });
    const words = run({ ayahs: mine }, x.surah, x.parts);
    const at = new Map(words.map((w) => [`${w.ayah}:${w.word}`, w.status]));
    for (const m of marked) {
      const s = m.word >= 0 ? at.get(`${m.ayah}:${m.word}`) : [0, 1, 2, 3].map((w) => at.get(`${m.ayah}:${w}`)).filter((v) => v === 'missed').length >= 2 ? 'missed' : at.get(`${m.ayah}:1`);
      if (!s) continue;
      planted++; if (s === 'wrong' || s === 'missed') told++; else if (s === 'unclear') doubted++;
    }
  }
  console.log(kind, type, 'planted', planted, `told ${(100 * told / planted).toFixed(0)}% unsure ${(100 * doubted / planted).toFixed(0)}%`);
}
