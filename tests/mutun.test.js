import { describe, expect, test } from 'bun:test';
import { bare, BOOK_IDS, BOOK_UNITS, bookOf, chapterAt, isPoem, lessonOn, searchBook } from '../src/features/mutun/books';
import { applyMutun, decodeMutun, defaultMutunState, isKnown, knownIn, lastBook, mergeMutun } from '../src/features/mutun/progress';
import { lessonsFor } from '../src/features/tajweed/lessons';

const MARKS = /[\u064b-\u0652]/g;
describe('the texts', () => {
  test('each book is whole, its chapters one after another', () => {
    for (const id of BOOK_IDS) {
      const { chapters, verses, hadiths } = bookOf(id);
      expect((verses ?? hadiths).length).toBe(BOOK_UNITS[id]);
      expect(chapters[0].from).toBe(1);
      expect(chapters.at(-1).to).toBe(BOOK_UNITS[id]);
      chapters.forEach((c, i) => { expect(c.title.length).toBeGreaterThan(2); expect(c.to).toBeGreaterThanOrEqual(c.from); if (i) expect(c.from).toBe(chapters[i - 1].to + 1); });
      expect(isPoem(id)).toBe(!!verses);
    }
  });
  test('the poems are in halves, in Arabic letters and their marks alone', () => {
    for (const id of BOOK_IDS.filter(isPoem)) for (const [n, verse] of bookOf(id).verses.entries()) {
      expect(verse.length, `${id} ${n + 1}`).toBe(2);
      for (const half of verse) {
        expect(half, `${id} ${n + 1}`).toMatch(/^[\u0621-\u065f\u0670\u0671\u06dc-\u06ed ،؛:()«»-]+$/);
        expect(half).toBe(half.trim());
        // No letter carries two vowels but where the edition gives a word two readings.
        if (id !== 'shatibiyya') expect(half.replace(/\u0651/g, ''), `${id} ${n + 1}`).not.toMatch(/[\u064b-\u0652]{2}/);
      }
    }
  });
  test('the hadiths are vowelled, each with who reported it and no mark left from its source', () => {
    for (const [n, parts] of bookOf('arbaeen').hadiths.entries()) {
      expect(parts.at(-1).by ?? parts[0].by, `${n + 1}`).toBeTruthy();
      for (const part of parts) for (const text of [part.from, part.text, part.by ?? '']) {
        expect(text, `${n + 1}`).toMatch(/^[\u0621-\u0652 ،.:؛؟ﷺ﴾﴿()]*$/);
        expect(text).not.toMatch(/ {2}|[تك](?= |$)/);
      }
      expect(parts[0].text.match(MARKS).length / bare(parts[0].text).replace(/ /g, '').length, `${n + 1}`).toBeGreaterThan(0.6);
    }
  });
  test('known verses are where they should be', () => {
    expect(bare(bookOf('tuhfa').verses[0].join(' '))).toBe('يقول راجي رحمة الغفور دوما سليمان هو الجمزوري');
    expect(bare(bookOf('jazariyya').verses[26].join(' '))).toBe('والأخذ بالتجويد حتم لازم من لم يجود القران آثم');
    expect(bare(bookOf('shatibiyya').verses[1172][0])).toContain('وتبدي على أصحابه');
    expect(bare(bookOf('durar').verses[242].join(' '))).toBe('ثم صلاة الله كل حين على النبي المصطفى المكين');
  });
});
describe('a book', () => {
  test('a search finds verses by a word or a number, and hadiths by their names first', () => {
    const tuhfa = bookOf('tuhfa');
    expect(searchBook(tuhfa, '')).toBeNull();
    expect(searchBook(tuhfa, 'الجمزوري').map((f) => f.unit)).toEqual([1]);
    expect(searchBook(tuhfa, '٧')).toMatchObject([{ unit: 7 }]);
    expect(searchBook(tuhfa, '99')).toEqual([]);
    expect(searchBook(bookOf('arbaeen'), 'لا تغضب')[0]).toMatchObject({ unit: 16, title: 'لا تغضب' });
    expect(chapterAt(tuhfa, 7)).toBe(1);
  });
  test('every lesson it leads to is in the course', () => {
    const lessons = [...lessonsFor('warsh'), ...lessonsFor('hafs')];
    let found = 0;
    for (const id of BOOK_IDS) for (const chapter of bookOf(id).chapters) {
      const link = lessonOn(id, chapter);
      if (!link) continue;
      found++;
      expect(lessons.some((l) => l.id === link[0] && l.parts.some((x) => x.id === link[1])), link.join(' ')).toBe(true);
    }
    // All of those written down stand at the head of a chapter.
    expect(found).toBe(8 + 14 + 16 + 15);
  });
});
describe('progress', () => {
  const at = (n) => 1000 + n;
  test('marks, takes back and counts', () => {
    let s = applyMutun(defaultMutunState, { book: 'tuhfa', at: at(1), type: 'mark', units: [1, 2, 3], known: true });
    s = applyMutun(s, { book: 'tuhfa', at: at(2), type: 'mark', units: [2], known: false });
    s = applyMutun(s, { book: 'durar', at: at(3), type: 'open', unit: 40 });
    expect([1, 2, 3].map((n) => isKnown(s, 'tuhfa', n))).toEqual([true, false, true]);
    expect(knownIn(s, 'tuhfa')).toBe(2);
    expect(knownIn(s, 'tuhfa', 2, 3)).toBe(1);
    expect(lastBook(s)).toBe('durar');
    expect(decodeMutun(JSON.stringify(s))).toEqual(s);
  });
  test('two phones are one: the latest of each verse, and the place last read', () => {
    const a = applyMutun(applyMutun(defaultMutunState, { book: 'tuhfa', at: at(1), type: 'mark', units: [1, 2], known: true }), { book: 'tuhfa', at: at(5), type: 'open', unit: 9 });
    const b = applyMutun(defaultMutunState, { book: 'tuhfa', at: at(3), type: 'mark', units: [2], known: false });
    for (const both of [mergeMutun(a, b), mergeMutun(b, a)]) { expect(isKnown(both, 'tuhfa', 1)).toBe(true); expect(isKnown(both, 'tuhfa', 2)).toBe(false); expect(both.books.tuhfa.unit).toBe(9); }
  });
  test('what cannot be read is left out', () => {
    expect(decodeMutun('nonsense')).toEqual(defaultMutunState);
    expect(decodeMutun(JSON.stringify({ version: 1, books: { tuhfa: { unit: 400, at: 5, known: { 1: 3, 99: 4, 2: 'x' } }, other: { unit: 1, at: 1 } } })).books).toEqual({ tuhfa: { unit: 1, at: 5, known: { 1: 3 } } });
  });
});
