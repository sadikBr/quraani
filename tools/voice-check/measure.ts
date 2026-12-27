/**
 * How well the follower holds real recitations (`heard.json`, from the voice-check workflow): how
 * often it stops at a mistake in correct ones, whether they end by themselves, and how many planted
 * mistakes it stops at. A mistake is planted in the text, not the audio: a word added to it was
 * "left out" by the reciter, one replaced was "said differently". The reciter here says of every
 * stop that it was right, to go on. Run: bun tools/voice-check/measure.ts heard.json [--hafs] [--show]
 */
import { readFileSync } from 'node:fs';
import { createFollower, type Followed, type HearingSource, type Stop } from '../../src/features/hearing/follow';
import { expandBundledMushaf } from '../../src/lib/quranpedia/bundled';
import { decodeQuran } from '../../src/lib/quranpedia/validation';

interface Heard { reciter: string; surah: number; kind: string; parts: string[] }
const heard: Heard[] = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const edition = process.argv.includes('--hafs') ? 2 : 4;
const ayahs = decodeQuran(expandBundledMushaf(JSON.parse(readFileSync(`${import.meta.dir}/../../assets/quran/mushaf-${edition}.json`, 'utf8'))), edition).surahs.flatMap((s) => s.ayahs);
const first = (surah: number) => ayahs.findIndex((a) => a.surahNumber === surah), count = (surah: number) => ayahs.filter((a) => a.surahNumber === surah).length;
const run = (source: HearingSource, x: Heard, stopped: (stop: Stop, state: Followed, part: string) => void) => {
  const f = createFollower(source, first(x.surah), first(x.surah) + count(x.surah));
  for (const part of x.parts) {
    let state = f.take(part);
    for (let i = 0; state.stop && i < 30; i++) { stopped(state.stop, state, part); state = f.accept(); }
    if (state.done) break;
  }
  return f.state();
};
const show = process.argv.includes('--show');
for (const kind of new Set(heard.map((x) => x.kind))) {
  let runs = 0, done = 0, words = 0, stops = 0, unheard = 0, unclear = 0;
  for (const x of heard.filter((h) => h.kind === kind)) {
    const end = run({ ayahs }, x, (stop, state, part) => {
      if (stop.kind === 'unheard') { unheard++; return; }
      stops++;
      if (show) console.log(x.reciter, x.surah, stop.kind, state.words.slice(stop.from, stop.to + 1).map((w) => w.text.trim()).join(' '), '←', stop.heard ?? '', '|', part.slice(0, 120));
    });
    runs++; if (end.done) done++;
    words += end.at; unclear += end.words.filter((w) => w.status === 'unclear').length;
  }
  console.log(kind.padEnd(6), `${done}/${runs} to the end; words to a false stop ${(words / stops).toFixed(0)}, to one asked for again ${(words / unheard).toFixed(0)}; unclear ${(100 * unclear / words).toFixed(1)}%`);
}

// Planted mistakes, every 25 words or so.
let seed = 7; const random = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const everyWord = ayahs.flatMap((a) => a.text.split(' ')).filter((w) => w.length > 6);
for (const kind of ['clean', 'phone', 'high']) for (const type of ['left out', 'changed', 'ayah left out'] as const) {
  let planted = 0, held = 0, doubted = 0;
  for (const x of heard.filter((h) => h.kind === kind && h.surah !== 36)) {
    const marked: string[] = [];
    const mine = ayahs.map((a, i) => {
      if (a.surahNumber !== x.surah || a.ayahNumber < 2) return a;
      if (type === 'ayah left out') { if (a.ayahNumber % 7 !== 3) return a; marked.push(`${i}:1`); return { ...a, text: `${ayahs[Math.floor(random() * 6000)].text.split(' ').slice(0, 5).join(' ')} ${a.text}` }; }
      const words = a.text.split(' '); if (words.length < 3 || random() > 0.4) return a;
      const at = 1 + Math.floor(random() * (words.length - 2)), other = everyWord[Math.floor(random() * everyWord.length)];
      marked.push(`${i}:${at}`); if (type === 'left out') words.splice(at, 0, other); else words[at] = other;
      return { ...a, text: words.join(' ') };
    });
    const hit = new Set<string>(), soft = new Set<string>();
    const end = run({ ayahs: mine }, x, (stop, state) => state.words.slice(stop.from, stop.to + 1).forEach((w) => (stop.kind === 'unheard' ? soft : hit).add(`${w.ayah}:${w.word}`)));
    const reached = new Map(end.words.slice(0, end.at).map((w) => [`${w.ayah}:${w.word}`, w.status]));
    for (const key of marked) {
      if (!reached.has(key)) continue;
      planted++; if (hit.has(key)) held++; else if (soft.has(key) || reached.get(key) === 'unclear') doubted++;
    }
  }
  console.log(kind, type, 'planted', planted, `held at ${(100 * held / planted).toFixed(0)}% unsure ${(100 * doubted / planted).toFixed(0)}%`);
}
