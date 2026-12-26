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
  /** Unset until the recitation passes it; then `ok` or `unclear`, as a mistake holds it back. */
  status?: HeardStatus;
  /** `wrong`: what was heard in its place. */
  heard?: string;
  /** The recitation was stopped at it: how, and how many more tries it took. */
  slip?: Slip;
  /** It was shown to the reciter before they said it. */
  hinted?: boolean;
  /** The recitation was stopped at it, and the reciter says it was right. */
  accepted?: boolean;
}
export interface Slip { kind: 'missed' | 'wrong'; heard?: string; tries: number }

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

/** Where the recitation is held until it is put right. */
export interface Stop {
  /** The words to say (places in `words`), the last included. */
  from: number; to: number;
  /** `unheard`: several words in a row not made out; asked for again once, and no mistake. */
  kind: 'missed' | 'wrong' | 'unheard';
  heard?: string;
  /** Times it was tried again without success. */
  tries: number;
}
export interface Followed {
  words: readonly HeardWord[];
  /** The word awaited next (its place in `words`): nothing from here on was recited. */
  at: number;
  stop?: Stop;
  /** Recited to the end. */
  done: boolean;
  /** The last stretches were not found near where the recitation was. */
  lost: boolean;
  /** Lost, but heard clearly elsewhere: the ayah (its position in the mushaf). */
  elsewhere?: number;
}

type Mark = { status: HeardStatus; heard?: string };
type Marks = Map<number, Mark>;
const RANK = { ok: 4, wrong: 3, unclear: 2, missed: 1 };
/** Words in a row not made out before they are asked for again. */
const BLUR = 3;
/** Words left out in a row that need more than a word or two after them to be believed: a breath or a stray word is not a leap. */
const LEAP = 2;

/**
 * Follows a recitation from the ayah at `start` to the end of the one before `end`, as a teacher
 * would: it goes on only over what was said, and stops at a word left out or changed until it is
 * said right, or the reciter says it was (`accept`). What was said past a stop is not lost: once
 * it is put right, the reciter may go on from there or from where they were.
 */
export function createFollower(source: HearingSource, start: number, end = source.ayahs.length) {
  const corpus = corpusOf(source);
  const base = corpus.first[start], limit = corpus.first[end];
  const all = corpus.words;
  const kept: Omit<HeardWord, 'ayah' | 'word' | 'text'>[] = Array.from({ length: limit - base }, () => ({}));
  /** Said beyond the word awaited. */
  let ahead: Marks = new Map();
  /** Words the reciter says were right. */
  const accepted = new Set<number>();
  /** Not made out once already: let by the second time. */
  const blurred = new Set<number>();
  let at = base, strayed = 0, elsewhere: number | undefined, stop: Stop | undefined;
  /** A stop seen in a stretch still being heard, to be seen again before it is told. */
  let glimpse = -1;
  let shown: Followed;

  /** What a stretch says of the words from the one awaited on; undefined when it is not from near there. */
  function judge(text: string, final: boolean): { marks: Marks; end: number } | 'nothing' | { astray: number | undefined; long: boolean } {
    const heard = withoutPhrases(tokens(text), all.slice(at, at + 6).map((w) => w.letters));
    if (!heard.length) return 'nothing';
    const from = Math.max(base, at - BEHIND), to = Math.min(all.length, at + Math.max(BEYOND, heard.length * 2 + 20));
    const { passes, end: stopped } = align(all, from, to, at, heard);
    const same = (p: Pass | undefined) => !!p && p.like >= SAME && (all[p.word].letters.length > 2 || p.like === 1);
    const right = passes.filter(same).length;
    if (right < Math.max(1, heard.length * 0.4)) return { astray: heard.length >= 3 ? locate(source, heard, { from: base, to: limit }) : undefined, long: heard.length >= 3 };
    const marks: Marks = new Map();
    const set = (word: number, status: HeardStatus, text?: string) => {
      const old = marks.get(word);
      if (word < at || (old && RANK[old.status] >= RANK[status])) return;
      marks.set(word, text ? { status, heard: text } : { status });
    };
    // Words skipped on the way in, and between two passes. The model loses a word or two where the
    // audio is cut (`cut`), and little words anywhere: one or two missing there are a doubt.
    const skipped = (a: number, b: number, sure: boolean, cut = false) => {
      const words = Array.from({ length: b - a }, (_, i) => a + i).filter((w) => ahead.get(w)?.status !== 'ok');
      const few = words.length <= (cut ? 2 : 1) && (cut || words.every((w) => all[w].letters.length <= 2));
      for (const w of words) set(w, sure && !few ? 'missed' : 'unclear');
    };
    const sureAt = (i: number, step: 1 | -1) => same(passes[i]) && (same(passes[i + step]) || (passes[i + step] === undefined && all[passes[i].word].letters.length > 3));
    const awaited = (a: number, b: number) => { let n = 0; for (let w = Math.max(a, at); w < b; w++) if (ahead.get(w)?.status !== 'ok') n++; return n; };
    const believed = (i: number) => same(passes[i]) && same(passes[i + 1]) && same(passes[i + 2]);
    let last = passes.length;
    if (passes.length && passes[0].word > at) {
      // Words not heard are passed over only on good evidence: nothing shows before it is said.
      const gap = awaited(at, passes[0].word);
      if (gap > 0 && !believed(0) && (!final || gap > LEAP || (right < 2 && !sureAt(0, 1)))) return 'nothing';
      skipped(at, passes[0].word, sureAt(0, 1), true);
    }
    for (let i = 1; i < passes.length; i++) if (awaited(passes[i - 1].word + 1, passes[i].word) > LEAP && !believed(i)) { last = i; break; }
    passes.forEach((p, i) => {
      if (i >= last) return;
      const before = passes[i - 1], after = passes[i + 1];
      if (before && p.word > before.word + 1) skipped(Math.max(at, before.word + 1), Math.max(at, p.word), sureAt(i, 1) && sureAt(i - 1, -1));
      const expected = all[p.word].letters;
      const exact = p.heard === expected;
      if (exact || (same(p) && !(corpus.vocabulary.has(p.heard) && distance(p.heard, expected) >= 2))) { set(p.word, 'ok'); return; }
      // The stretch's ends are where the audio was cut: a word there may be half heard.
      const inside = same(before) && same(after);
      if (!p.heard && inside && expected.length > 2 && i > 1 && i < passes.length - 2) set(p.word, 'missed');
      else if (inside && p.like < SAME && p.said.length > 2 && corpus.vocabulary.has(p.said) && likeness(p.said, expected) < SAME && p.said !== before!.said && p.said !== after!.said) set(p.word, 'wrong', p.said);
      else set(p.word, 'unclear');
    });
    return { marks, end: last < passes.length ? passes[last - 1].word + 1 : stopped };
  }

  /** Goes on from the word awaited as far as the words were said: how far, and what stops it there. */
  function walk(marks: Marks, reached: number, final: boolean) {
    const of = (w: number): Mark | undefined => accepted.has(w) ? { status: 'ok' } : marks.get(w)?.status === 'ok' ? marks.get(w) : ahead.get(w)?.status === 'ok' ? ahead.get(w) : marks.get(w);
    const passed: [number, Mark][] = [];
    // Held: only its being said lets it go.
    const held = stop && stop.kind !== 'unheard' ? stop : undefined;
    let w = at, good = at, next: Stop | undefined;
    for (; w < limit; w++) {
      const mark = of(w);
      if (!mark) break;
      const must = held && w - base >= held.from && w - base <= held.to;
      if (mark.status === 'ok') {
        // What was said ahead counts once the word before it is; alone, it does not carry the reciter on.
        if (!marks.has(w) && !accepted.has(w) && !restIsSaid(w, marks)) break;
        passed.push([w, mark]); good = w + 1; continue;
      }
      if (must || mark.status !== 'unclear') {
        let to = w;
        if (must) to = base + held.to; else if (mark.status === 'missed') while (to + 1 < limit && of(to + 1)?.status === 'missed') to++;
        next = must ? { ...held, from: w - base } : { from: w - base, to: to - base, kind: mark.status as 'missed' | 'wrong', tries: 0, ...(mark.heard ? { heard: mark.heard } : {}) };
        good = w; break;
      }
      passed.push([w, mark]);
      if (w - good + 1 >= BLUR && !blurred.has(w)) { next = { from: good - base, to: w - base, kind: 'unheard', tries: 0 }; break; }
    }
    // The last word or two half heard, and nothing after them: that was the end.
    if (final && !next && w >= limit && reached >= limit && limit - good <= 2) good = limit;
    return { at: good, passed: passed.filter(([x]) => x < good), next };
  }
  /** Everything from `w` to the end of the portion, or to what this stretch says, was said already. */
  const restIsSaid = (w: number, marks: Marks) => { for (let x = w; x < limit; x++) { if (marks.has(x)) return true; if (ahead.get(x)?.status !== 'ok' && !accepted.has(x)) return false; } return true; };

  const view = (to: number, stopped: Stop | undefined, passed: [number, Mark][] = []): Followed => {
    const over = new Map(passed);
    return shown = {
      words: kept.map((k, i) => ({ ayah: all[base + i].ayah, word: all[base + i].word, text: all[base + i].text, ...k, ...(over.get(base + i) ?? {}) })),
      at: to - base, done: to >= limit, lost: strayed >= 2, ...(stopped ? { stop: stopped } : {}),
      ...(strayed >= 1 && elsewhere !== undefined ? { elsewhere } : {}),
    };
  };
  const slip = (from: number, to: number, change: (old: Slip | undefined) => Slip) => { for (let i = from; i <= to; i++) kept[i] = { ...kept[i], slip: change(kept[i].slip) }; };
  /** Keeps what a finished stretch came to. */
  function keep(marks: Marks, reached: number) {
    const before = stop;
    const { at: to, passed, next } = walk(marks, reached, true);
    for (const [w, mark] of passed) kept[w - base] = { ...kept[w - base], ...mark };
    for (const [w, mark] of marks) if (mark.status === 'ok') ahead.set(w, mark);
    for (const w of [...ahead.keys()]) if (w < to) ahead.delete(w);
    at = to; glimpse = -1;
    if (next && next.kind === 'unheard') for (let i = next.from; i <= next.to + BLUR; i++) blurred.add(base + i);
    // Said short of it, or wrong again.
    stop = next && before && next.kind === before.kind && next.to === before.to ? { ...next, tries: before.tries + (next.from === before.from ? 1 : 0) } : next;
    if (stop && stop.kind !== 'unheard' && stop !== before) {
      const { kind, heard, tries } = stop;
      slip(stop.from, stop.to, (old) => ({ ...old, kind: old?.kind ?? kind, ...(old?.heard ?? heard ? { heard: old?.heard ?? heard } : {}), tries: Math.max(old?.tries ?? 0, tries) }));
    }
  }
  view(at, undefined);

  return {
    /** Takes in a stretch the model has finished hearing. */
    take(text: string): Followed {
      const heard = judge(text, true);
      if (heard === 'nothing') return view(at, stop);
      if ('astray' in heard) { strayed += heard.long ? 1 : 0; elsewhere = heard.astray ?? elsewhere; return view(at, stop); }
      strayed = 0; elsewhere = undefined;
      keep(heard.marks, heard.end);
      return view(at, stop);
    },
    /** How it would stand with a stretch still being heard; nothing is kept, and a new stop is told once it is seen twice. */
    preview(text: string): Followed {
      const heard = judge(text, false);
      if (heard === 'nothing' || 'astray' in heard) return view(at, stop);
      const { at: to, passed, next } = walk(heard.marks, heard.end, false);
      const sure = !next || next.kind === 'unheard' ? false : (stop && stop.to === next.to) || glimpse === next.from;
      glimpse = next ? next.from : -1;
      return view(to, sure ? next : undefined, passed);
    },
    /** The reciter says what it is stopped at was said right: it goes on, and no mistake is kept. */
    accept(): Followed {
      const at0 = shown.stop;
      if (!at0) return shown;
      for (let i = at0.from; i <= at0.to; i++) { accepted.add(base + i); kept[i] = { ...(kept[i].hinted ? { hinted: true } : {}), accepted: true }; }
      if (at0.kind === 'unheard' || (stop && stop.to === at0.to)) { stop = undefined; keep(new Map(ahead), base + at0.to + 1); return view(at, stop); }
      // Not kept yet: the stretch it is in is still being heard.
      const to = at0.to + 1;
      return shown = { ...shown, stop: undefined, at: to, done: to >= kept.length, words: shown.words.map((w, i) => i < at0.from || i > at0.to ? w : { ayah: w.ayah, word: w.word, text: w.text, status: 'ok', accepted: true }) };
    },
    /** Shows the word awaited; it is kept that it was. */
    hint(): Followed {
      const from = shown.at;
      let i = from;
      while (i < kept.length && kept[i].hinted) i++;
      if (i < kept.length) kept[i] = { ...kept[i], hinted: true };
      return shown = { ...shown, words: shown.words.map((w, k) => k === i ? { ...w, hinted: true } : w) };
    },
    state: (): Followed => shown,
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
