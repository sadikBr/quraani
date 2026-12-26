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
  test('a whole surah, with the isti\'adha and the basmala', () => {
    const f = listen(93, 'اعوذ بالله من الشيطن الرجيم', 'بسم الله الرحمن الرحيم', ...DUHA, 'صدق الله العظيم');
    expect(marks(f)).toBe('.'.repeat(f.words.length));
    expect(summarize(f.words)).toMatchObject({ spots: [], unclear: [], total: 40, ok: 40 });
    expect(summarize(f.words).clean).toHaveLength(11);
  });
  test('going back after a breath is no mistake, and puts right what was not', () => {
    const f = listen(93, DUHA[0], DUHA[1], 'وللاخره خير لك من الاولي ولسوف يعطيك', 'ولسوف يعطيك ربك فترضي');
    expect(marks(f)).toBe(`${'.'.repeat(18)}${'-'.repeat(22)}`);
  });
  test('stopping early: what comes after is not left out', () => { expect(marks(listen(93, DUHA[0]))).toBe(`${'.'.repeat(9)}${'-'.repeat(31)}`); });
  test('an ayah left out is told', () => {
    const f = listen(93, ...DUHA.filter((_, i) => i !== 5));
    expect(marks(f)).toBe(`${'.'.repeat(25)}MMM${'.'.repeat(12)}`);
    expect(summarize(f.words).spots).toEqual([expect.objectContaining({ kind: 'missed', whole: true, first: 0, last: 2 })]);
  });
  test('a word said for another is told; a word misheard is a doubt', () => {
    const wrong = listen(93, DUHA[0], 'وللاخره خير لك من الدنيا ولسوف يعطيك ربك فترضي');
    expect(wrong.words[13]).toMatchObject({ status: 'wrong', heard: 'الدنيا' });
    const doubt = listen(93, DUHA[0], 'وللاخره خير لك من اظقفخ ولسوف يعطيك ربك فترضي');
    expect(doubt.words[13].status).toBe('unclear');
  });
  test('words run together or split are still the words', () => { expect(marks(listen(93, 'والضحي واليلاذا سجي ماودعك ربكوما قلي'))).toStartWith('.........'); });
  test('a stretch still being heard is shown, not kept', () => {
    const f = createFollower(source, ...surah(93));
    expect(f.preview(DUHA[0]).at).toBe(9);
    expect(f.state().at).toBe(0);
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
  test('nothing heard: nothing said', () => { expect(summarize(listen(93, '', 'ال').words)).toMatchObject({ spots: [], total: 0, ok: 0 }); });
});
