import { describe, expect, test } from 'bun:test';
import warsh from '../assets/quran/mushaf-4.json';
import { expandBundledMushaf } from '../src/lib/quranpedia/bundled';
import { decodeQuran } from '../src/lib/quranpedia/validation';
import { createFollower, lettersOf, locate } from '../src/features/hearing/follow';
import { summarize } from '../src/features/hearing/results';

const source = { ayahs: decodeQuran(expandBundledMushaf(warsh), 4).surahs.flatMap((s) => s.ayahs) };
const at = (surah, ayah = 1) => source.ayahs.findIndex((a) => a.surahNumber === surah && a.ayahNumber === ayah);
const surah = (n) => [at(n), at(n) + source.ayahs.filter((a) => a.surahNumber === n).length];
const listen = (n, ...parts) => { const f = createFollower(source, ...surah(n)); let last = f.state(); for (const part of parts) last = f.take(part); return last; };
const marks = (followed) => followed.words.map((w) => ({ ok: '.', wrong: 'W', missed: 'M', unclear: '?' })[w.status] ?? '-').join('');

// As the model wrote real recitations (tools/voice-check).
const DUHA = ['والضحي واليل اذا سجي ما ودعك ربك وما قلي', 'وللاخره خير لك من الاولي', 'ولسوف يعطيك ربك فترضي', 'الم يجدك يتيما فاوي', 'ووجدك ضالا فهدي', 'ووجدك عايلا فاغني', 'فاما اليتيم فلا تقهر', 'واما السايل فلا تنهر', 'واما بنعمه ربك فحدث'];

describe('following a recitation', () => {
  test('the mushaf\'s letters are the model\'s', () => {
    expect(source.ayahs.slice(...surah(93)).map((a) => a.text.split(' ').map(lettersOf).join(' ')).join(' ')).toBe(DUHA.join(' '));
  });
  test('a whole surah, with the isti\'adha and the basmala, ends by itself', () => {
    const f = listen(93, 'اعوذ بالله من الشيطن الرجيم', 'بسم الله الرحمن الرحيم', ...DUHA);
    expect(f).toMatchObject({ done: true, at: 40 });
    expect(marks(f)).toBe('.'.repeat(40));
    expect(summarize(f.words)).toMatchObject({ spots: [], unclear: [], total: 40, first: 40, streak: 40, done: true });
    expect(summarize(f.words).clean).toHaveLength(11);
  });
  test('going on past the end is the end', () => { expect(listen(93, ...DUHA.slice(0, -1), `${DUHA.at(-1)} الم نشرح لك صدرك ووضعنا عنك وزرك`).done).toBe(true); });
  test('going back after a breath is no mistake', () => {
    const f = listen(93, DUHA[0], DUHA[1], 'وللاخره خير لك من الاولي ولسوف يعطيك', 'ولسوف يعطيك ربك فترضي');
    expect(marks(f)).toBe(`${'.'.repeat(18)}${'-'.repeat(22)}`);
    expect(f).toMatchObject({ at: 18, done: false });
  });
  test('an ayah left out holds the recitation until it is said', () => {
    const f = createFollower(source, ...surah(93));
    for (const part of DUHA.slice(0, 5)) f.take(part);
    expect(f.take(DUHA[6])).toMatchObject({ at: 25, stop: { from: 25, to: 27, kind: 'missed', tries: 0 } });
    // Going on without it does not get past it.
    expect(f.take(DUHA[7])).toMatchObject({ at: 25, stop: { from: 25, to: 27 } });
    expect(marks(f.state())).toBe(`${'.'.repeat(25)}${'-'.repeat(15)}`);
    // Said, it goes on; what was said meanwhile need not be said again.
    expect(f.take(DUHA[5]).stop).toBeUndefined();
    const end = f.take(DUHA[8]);
    expect(end.done).toBe(true);
    expect(summarize(end.words)).toMatchObject({ first: 37, streak: 25, spots: [{ kind: 'missed', first: 0, last: 2, fixed: true, hinted: false }] });
  });
  test('a word said for another holds it; said wrong again, it still does', () => {
    const f = createFollower(source, ...surah(93));
    f.take(DUHA[0]);
    expect(f.take('وللاخره خير لك من الدنيا ولسوف يعطيك ربك فترضي')).toMatchObject({ at: 13, stop: { from: 13, to: 13, kind: 'wrong', heard: 'الدنيا', tries: 0 } });
    expect(f.take('وللاخره خير لك من الدنيا').stop).toMatchObject({ from: 13, tries: 1 });
    f.hint();
    const f2 = f.take('خير لك من الاولي ولسوف يعطيك ربك فترضي');
    expect(f2).toMatchObject({ at: 18 }); expect(f2.stop).toBeUndefined();
    expect(summarize(f2.words).spots).toEqual([expect.objectContaining({ kind: 'wrong', heard: 'الدنيا', tries: 1, hinted: true, fixed: true })]);
  });
  test('the reciter may say it was right: no mistake is kept, and what followed counts', () => {
    const f = createFollower(source, ...surah(93));
    f.take(DUHA[0]); f.take('وللاخره خير لك من الدنيا ولسوف يعطيك ربك فترضي');
    const on = f.accept();
    expect(on).toMatchObject({ at: 18 }); expect(on.stop).toBeUndefined();
    expect(summarize(on.words)).toMatchObject({ spots: [], first: 18 });
  });
  test('a word misheard is a doubt, and holds nothing', () => {
    const f = listen(93, DUHA[0], 'وللاخره خير لك من اظقفخ ولسوف يعطيك ربك فترضي');
    expect(f.words[13].status).toBe('unclear'); expect(f).toMatchObject({ at: 18 }); expect(f.stop).toBeUndefined();
  });
  test('a stray word like one further on shows nothing', () => {
    const f = createFollower(source, ...surah(93));
    f.take(DUHA[0]);
    for (const stray of ['ربك', 'فاما', 'فحدث', 'خير', 'لك من']) expect(f.preview(stray).at).toBe(9);
    for (const stray of ['ربك', 'فاما', 'فحدث', 'خير']) expect(f.take(stray).at).toBe(9);
  });
  test('a hint is kept as one', () => {
    const f = createFollower(source, ...surah(93));
    f.take(DUHA[0]);
    expect(f.hint().words[9].hinted).toBe(true);
    expect(f.hint().words[10].hinted).toBe(true);
    expect(summarize(f.take(DUHA[1]).words).spots).toEqual([expect.objectContaining({ kind: 'hint', first: 0, last: 1 })]);
  });
  test('words run together or split are still the words', () => { expect(marks(listen(93, 'والضحي واليلاذا سجي ماودعك ربكوما قلي'))).toStartWith('.........'); });
  test('a stop in a stretch still being heard is told once it is seen twice', () => {
    const f = createFollower(source, ...surah(93));
    f.take(DUHA[0]);
    const slip = 'وللاخره خير لك من الدنيا ولسوف يعطيك ربك';
    expect(f.preview(slip)).toMatchObject({ at: 13 }); expect(f.state().stop).toBeUndefined();
    expect(f.preview(`${slip} فترضي`).stop).toMatchObject({ from: 13, kind: 'wrong' });
    expect(f.accept()).toMatchObject({ at: 14 });
  });
  test('a stretch still being heard is shown, not kept', () => {
    const f = createFollower(source, ...surah(93));
    expect(f.preview(DUHA[0]).at).toBe(9);
    expect(f.take('').at).toBe(0);
  });
  test('crossing to a similar ayah elsewhere is noticed, and the way back too', () => {
    const f = createFollower(source, at(2, 47), at(2, 60));
    const other = source.ayahs[at(3, 20)].text.split(' ').map(lettersOf).filter(Boolean);
    f.take(other.slice(0, 9).join(' '));
    const lost = f.take(other.slice(9, 18).join(' '));
    expect(lost).toMatchObject({ lost: true, elsewhere: at(3, 20), at: 0 });
    const text = source.ayahs[at(2, 47)].text.split(' ').map(lettersOf).filter(Boolean).join(' ');
    expect(f.take(text)).toMatchObject({ lost: false });
  });
  test('a run of words is found in the mushaf; a common one is not', () => {
    expect(locate(source, 'والضحي واليل اذا سجي ما ودعك')).toBe(at(93));
    expect(locate(source, 'يايها الذين ءامنوا اتقوا الله')).toBeUndefined();
  });
  test('nothing heard: nothing said', () => { expect(summarize(listen(93, '', 'ال').words)).toMatchObject({ spots: [], total: 0, first: 0 }); });
});
