import { ayahWords } from '@/features/quran-reader/utils/page-practice';
import { normalizeArabicSearch } from '@/features/quran-reader/utils/search';

/**
 * Follows a recitation through the mushaf from what the speech model heard, stretch by stretch
 * (each ends at a pause), and says of each word whether it was recited. The model writes the
 * letters it hears without marks, in the mushaf's own spelling, so only letters are compared:
 * vowels, madd and tajweed are not judged.
 *
 * Reciters go back a few words after a breath: a word said right in any pass is recited. The model
 * also mishears, so a doubt is never told as a mistake: `wrong` and `missed` need what is around
 * them to be heard well, and a word said for another must itself be a word of the Quran; the rest
 * is `unclear`. Pure; tested in `tests/hearing.test.js`, tuned on Warsh reciters the model had not
 * heard (`tools/voice-check`).
 */
export interface HearingSource { ayahs: readonly { surahNumber: number; ayahNumber: number; text: string }[] }
export type HeardStatus = 'ok' | 'wrong' | 'missed' | 'unclear';
export interface HeardWord {
  /** Its ayah's position in the mushaf, and its place in the ayah. */
  ayah: number; word: number;
  text: string;
  /** Unset until the recitation passes it. */
  status?: HeardStatus;
  /** `wrong`: what was heard in its place. */
  heard?: string;
}

interface Corpus { words: { ayah: number; word: number; text: string; letters: string }[]; first: number[]; vocabulary: Set<string>; runs: Map<string, number[]> }
const corpora = new WeakMap<object, Corpus>();
/** Words in a row that place a stretch in the mushaf. */
const RUN = 4;
function corpusOf(source: HearingSource): Corpus {
  let corpus = corpora.get(source.ayahs);
  if (!corpus) {
    const words: Corpus['words'] = [], first: number[] = [];
    source.ayahs.forEach((a, ayah) => {
      first.push(words.length);
      ayahWords(a.text).forEach((text, word) => { const letters = lettersOf(text); if (letters) words.push({ ayah, word, text, letters }); });
    });
    first.push(words.length);
    const runs = new Map<string, number[]>();
    for (let i = 0; i + RUN <= words.length; i++) {
      const key = words.slice(i, i + RUN).map((w) => w.letters).join(' ');
      const at = runs.get(key);
      if (at) at.push(i); else runs.set(key, [i]);
    }
    corpora.set(source.ayahs, corpus = { words, first, vocabulary: new Set(words.map((w) => w.letters)), runs });
  }
  return corpus;
}

/** A word's letters, the same for the mushaf's text and the model's. */
export const lettersOf = (word: string) => normalizeArabicSearch(word).replace(/[^\p{L}]/gu, '');
const tokens = (text: string) => text.split(/\s+/).map(lettersOf).filter(Boolean);

/* eslint-disable no-restricted-syntax -- phrases said around a recitation, not interface text */
const PHRASES = ['اعوذ بالله من الشيطن الرجيم', 'بسم الله الرحمن الرحيم', 'صدق الله العظيم'].map((x) => x.split(' '));
/* eslint-enable no-restricted-syntax */

/** Letters to change to make one word the other. */
export function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}
const likeness = (a: string, b: string) => 1 - distance(a, b) / Math.max(1, a.length, b.length);

/** Takes the phrases said around a recitation off a stretch (not where the mushaf has them there). */
function withoutPhrases(heard: string[], next: string[]) {
  let words = heard;
  for (const phrase of PHRASES) {
    if (phrase.every((x, i) => next[i] === x)) continue;
    const said = words.slice(0, phrase.length);
    if (said.length === phrase.length && likeness(said.join(''), phrase.join('')) >= 0.7) words = words.slice(phrase.length);
    // The basmala run into what follows it, or cut: told by its opening.
    const tail = words.slice(-phrase.length);
    if (tail.length === phrase.length && likeness(tail.join(''), phrase.join('')) >= 0.75) words = words.slice(0, -phrase.length);
  }
  return words;
}

// A stretch is aligned letter by letter, so words run together or split still compare. Leaving
// out or adding a letter costs nearly what changing one does; going back, or on past some words,
// costs about what a few wrong letters do.
const GAP = 0.9, BACK = 2.2, AHEAD = 2.6, AHEAD_WORD = 0.12;
/** How far back a stretch may start again, and how far on it may skip, in words. */
const BEHIND = 40, BEYOND = 70;
/** Letters alike for a word to be the one written. */
const SAME = 0.67;

interface Pass {
  word: number; like: number;
  /** The letters heard for it, and the whole word heard they are most of. */
  heard: string; said: string;
}
/** One stretch against the words from `from` to `to`, started at `at`: each word passed, in order, with how alike it was. */
function align(words: { letters: string }[], from: number, to: number, at: number, heard: string[]): { passes: Pass[]; end: number; cost: number } {
  const letters: string[] = [], owner: number[] = [], begins: number[] = [];
  for (let w = from; w < to; w++) { begins.push(letters.length); for (const c of words[w].letters) { letters.push(c); owner.push(w); } }
  const n = letters.length, said = heard.join(''), m = said.length;
  begins.push(n);
  const wordOf = new Map(begins.map((position, i) => [position, i]));
  const breaks = new Set<number>(); let length = 0;
  for (const h of heard) { breaks.add(length); length += h.length; }
  const cols = n + 1;
  const step = new Uint8Array((m + 1) * cols), jump = new Int32Array((m + 1) * cols).fill(-1);
  let row = new Float64Array(cols).fill(Infinity);
  row[begins[at - from] ?? n] = 0;
  // From a word's start to another's: back a little, or on past some.
  const jumps = (j: number) => {
    const base = Float64Array.from(row);
    let on = Infinity, onFrom = -1;
    begins.forEach((position, w) => {
      if (on + AHEAD_WORD * w + AHEAD < row[position]) { row[position] = on + AHEAD_WORD * w + AHEAD; jump[j * cols + position] = onFrom; }
      if (base[position] - AHEAD_WORD * w < on) { on = base[position] - AHEAD_WORD * w; onFrom = position; }
    });
    let back = Infinity, backFrom = -1;
    for (let w = begins.length - 1; w >= 0; w--) {
      const position = begins[w];
      if (back + BACK < row[position]) { row[position] = back + BACK; jump[j * cols + position] = backFrom; }
      if (base[position] < back) { back = base[position]; backFrom = position; }
    }
  };
  const fill = (j: number) => { for (let i = 1; i <= n; i++) if (row[i - 1] + GAP < row[i]) { row[i] = row[i - 1] + GAP; step[j * cols + i] = 2; jump[j * cols + i] = -1; } };
  jumps(0); fill(0);
  for (let j = 1; j <= m; j++) {
    const next = new Float64Array(cols), c = said[j - 1];
    next[0] = row[0] + GAP; step[j * cols] = 1;
    for (let i = 1; i <= n; i++) {
      const diagonal = row[i - 1] + (letters[i - 1] === c ? 0 : 1), added = row[i] + GAP;
      if (diagonal <= added) { next[i] = diagonal; step[j * cols + i] = 0; } else { next[i] = added; step[j * cols + i] = 1; }
    }
    row = next;
    if (breaks.has(j)) jumps(j);
    fill(j);
  }
  let end = 0;
  for (let i = 0; i <= n; i++) if (row[i] < row[end] - 1e-9) end = i;
  const cost = row[end];
  // Read back: each letter of the mushaf passed, with the letter heard for it.
  const passes: (Pass & { from: number; to: number })[] = [];
  let i = end, j = m, open: (typeof passes)[number] | null = null;
  const touch = (w: number) => { if (!open || open.word !== w) { open = { word: w, like: 0, heard: '', said: '', from: -1, to: -1 }; passes.push(open); } return open; };
  while (j > 0 || jump[j * cols + i] >= 0 || (step[j * cols + i] === 2 && i > 0)) {
    const source = jump[j * cols + i];
    if (source >= 0) { i = source; open = null; if (j === 0) break; continue; }
    const how = step[j * cols + i];
    if (how === 0) { const o = touch(owner[i - 1]); o.heard = said[j - 1] + o.heard; o.from = j - 1; if (o.to < 0) o.to = j; i--; j--; }
    else if (how === 2) { touch(owner[i - 1]); i--; }
    else { if (open) { (open as Pass).heard = said[j - 1] + (open as Pass).heard; } j--; }
    if (i === 0 && j === 0) break;
  }
  passes.reverse();
  const starts = [...breaks];
  for (const pass of passes) {
    pass.like = likeness(words[pass.word].letters, pass.heard);
    let most = 0;
    heard.forEach((h, k) => { const over = Math.min(pass.to, starts[k] + h.length) - Math.max(pass.from, starts[k]); if (over > most) { most = over; pass.said = h; } });
  }
  return { passes, end: wordOf.get(end) !== undefined ? from + wordOf.get(end)! : owner[Math.min(end, n - 1)] + 1, cost };
}

export interface Followed {
  words: readonly HeardWord[];
  /** The word awaited next (its place in `words`). */
  at: number;
  /** The last stretches were not found near where the recitation was. */
  lost: boolean;
  /** Lost, but heard clearly elsewhere: the ayah (its position in the mushaf). */
  elsewhere?: number;
}

/** Follows a recitation from the ayah at `start` to the end of the one before `end`. */
export function createFollower(source: HearingSource, start: number, end = source.ayahs.length) {
  const corpus = corpusOf(source);
  const base = corpus.first[start], limit = corpus.first[end];
  const all = corpus.words;
  let status: (Pick<HeardWord, 'status' | 'heard'>)[] = Array.from({ length: limit - base }, () => ({}));
  let at = base, strayed = 0, elsewhere: number | undefined;

  const set = (list: typeof status, word: number, value: HeardStatus, heard?: string) => {
    const old = list[word - base].status;
    // Said right once is said right; then what is known best.
    const rank = { ok: 4, wrong: 3, unclear: 2, missed: 1 };
    if (old && rank[old] >= rank[value]) return;
    list[word - base] = heard ? { status: value, heard } : { status: value };
  };

  function pass(text: string, final: boolean) {
    const next = all.slice(at, at + 6).map((w) => w.letters);
    const heard = withoutPhrases(tokens(text), next);
    const list = final ? status : [...status];
    if (!heard.length || at >= limit && !heard.length) return { list, at, strayed, elsewhere };
    const from = Math.max(base, at - BEHIND), to = Math.min(limit, at + Math.max(BEYOND, heard.length * 2 + 20));
    const { passes, end: stop } = align(all, from, to, Math.min(at, limit), heard);
    const same = (p: Pass | undefined) => !!p && p.like >= SAME && (all[p.word].letters.length > 2 || p.like === 1);
    const right = passes.filter(same).length;
    // Hardly any of it is here: the place is kept, and where it might be is looked for.
    if (right < Math.max(1, heard.length * 0.4)) {
      const found = heard.length >= 3 ? locate(source, heard, { from: base, to: limit }) : undefined;
      return { list, at, strayed: strayed + (heard.length >= 3 ? 1 : 0), elsewhere: found ?? elsewhere };
    }
    // Words skipped on the way in, and between two passes.
    // The model loses a word or two where the audio is cut (`cut`), and little words anywhere: one
    // or two missing there are a doubt.
    const skipped = (a: number, b: number, sure: boolean, cut = false) => {
      const few = b - a <= (cut ? 2 : 1) && (cut || all[a].letters.length <= 2);
      for (let w = a; w < b; w++) set(list, w, sure && !few ? 'missed' : 'unclear');
    };
    const sureAt = (i: number, step: 1 | -1) => same(passes[i]) && (same(passes[i + step]) || (passes[i + step] === undefined && all[passes[i].word].letters.length > 3));
    if (passes.length && passes[0].word > at) skipped(at, passes[0].word, sureAt(0, 1), true);
    passes.forEach((p, i) => {
      const before = passes[i - 1], after = passes[i + 1];
      if (before && p.word > before.word + 1) skipped(before.word + 1, p.word, sureAt(i, 1) && sureAt(i - 1, -1));
      const expected = all[p.word].letters;
      const exact = p.heard === expected;
      if (exact || (same(p) && !(corpus.vocabulary.has(p.heard) && distance(p.heard, expected) >= 2))) { set(list, p.word, 'ok'); return; }
      // The stretch's ends are where the audio was cut: a word there may be half heard.
      const inside = same(before) && same(after);
      if (!p.heard && inside && expected.length > 2 && i > 1 && i < passes.length - 2) set(list, p.word, 'missed');
      else if (inside && p.like < SAME && p.said.length > 2 && corpus.vocabulary.has(p.said) && likeness(p.said, expected) < SAME && p.said !== before!.said && p.said !== after!.said) set(list, p.word, 'wrong', p.said);
      else set(list, p.word, 'unclear');
    });
    return { list, at: Math.max(base, stop), strayed: 0, elsewhere: undefined };
  }

  const view = (state: ReturnType<typeof pass>): Followed => ({
    words: state.list.map((s, i) => ({ ayah: all[base + i].ayah, word: all[base + i].word, text: all[base + i].text, ...s })),
    at: state.at - base, lost: state.strayed >= 2, ...(state.strayed >= 1 && state.elsewhere !== undefined ? { elsewhere: state.elsewhere } : {}),
  });
  return {
    /** Takes in a stretch the model has finished hearing. */
    take(text: string): Followed {
      const state = pass(text, true);
      status = state.list; at = state.at; strayed = state.strayed; elsewhere = state.elsewhere;
      return view(state);
    },
    /** How it would stand with a stretch still being heard; nothing is kept. */
    preview: (text: string): Followed => view(pass(text, false)),
    state: (): Followed => view({ list: status, at, strayed, elsewhere }),
  };
}
export type Follower = ReturnType<typeof createFollower>;

/** The ayah a stretch is from, when its runs of words point to one place outside `beside`; undefined otherwise. */
export function locate(source: HearingSource, heard: string[] | string, beside?: { from: number; to: number }): number | undefined {
  const { runs, words } = corpusOf(source);
  const list = typeof heard === 'string' ? tokens(heard) : heard;
  const votes = new Map<number, number>();
  for (let i = 0; i + RUN <= list.length; i++) {
    const at = runs.get(list.slice(i, i + RUN).join(' ')) ?? [];
    for (const place of at) { const start = place - i; votes.set(start, (votes.get(start) ?? 0) + 1 / at.length); }
  }
  const [best, second] = [...votes].sort((a, b) => b[1] - a[1]);
  if (!best || best[1] < 1 || (second && second[1] > best[1] * 0.6)) return undefined;
  const at = Math.max(0, best[0]);
  return beside && at >= beside.from && at < beside.to ? undefined : words[at]?.ayah;
}
