import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { GROUP_IDS, groups, opening, searchDuas, situationOf } from '../src/features/duas/duas';

const source = JSON.parse(readFileSync(new URL('../scripts/adhkar/hisnmuslim-ar.json', import.meta.url), 'utf8'));
const wordsOf = (text) => text.normalize('NFC').replace(/[\u0640\u064b-\u0655\u0670]/g, '').split(/[^\u0621-\u064a]+/).filter(Boolean);
const book = new Map(Object.values(source.chapters).flat().map((x) => [x.id, wordsOf(x.text)]));
const situations = groups.flatMap((g) => g.situations);
const duas = situations.flatMap((s) => s.items);

describe('the duas of Hisn al-Muslim', () => {
  test('the groups and the situations are whole, and each is found by its id', () => {
    expect(groups.map((g) => g.id)).toEqual([...GROUP_IDS]);
    expect(new Set(situations.map((s) => s.id)).size).toBe(situations.length);
    for (const s of situations) {
      expect(situationOf(s.id)?.situation).toBe(s);
      expect(new Set(s.items.map((i) => i.key)).size).toBe(s.items.length);
      expect(opening(s).length).toBeGreaterThan(2);
    }
    expect(situationOf('none')).toBeUndefined();
  });
  test('every dua is the words of the book, word by word', () => {
    for (const dua of duas.filter((x) => !x.guide)) {
      // Its words, in the book's order (what is cut out of a hadith leaves the rest as it was).
      const words = book.get(parseInt(dua.key, 10));
      let at = 0;
      for (const word of wordsOf(dua.text)) {
        // Two words the book's site spells wrong.
        if (word === 'أسأل' && dua.key === '165' || word === 'وأحي') continue;
        at = words.indexOf(word, at) + 1;
        if (!at) throw new Error(`${dua.key}: ${word}`);
      }
      expect(dua.text).not.toMatch(/[()[\]*–"]|\.\./);
      expect(dua.from.length).toBeGreaterThan(2);
      if (dua.audio !== undefined) expect(dua.key).toBe(String(dua.audio));
    }
  });
  test('a search finds a situation by its name first, then by the words of its duas, with marks or none', () => {
    expect(searchDuas('')).toBeNull();
    expect(searchDuas('السفر')[0].title).toContain('السفر');
    expect(searchDuas('استخيرك').map((s) => s.id)).toEqual(['istikhara']);
    expect(searchDuas('وعثاء السفر').map((s) => s.id)).toEqual(['travelling']);
    expect(searchDuas('قضضض')).toEqual([]);
  });
});
