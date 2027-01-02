import { expect, test } from 'bun:test';
import { resolveReading } from '../src/features/adhkar/quran';
import { isWho, ruqya, WHO_IDS } from '../src/features/ruqya/ruqya';

test('each has its words, its source and a number', () => {
  for (const who of WHO_IDS) {
    expect(new Set(ruqya[who].map((d) => d.key)).size).toBe(ruqya[who].length);
    expect(ruqya[who][0].key).toBe('fatiha');
    for (const d of ruqya[who]) {
      expect(d.text, d.key).toMatch(/^[\u0621-\u0652 ،]+$/);
      expect(d.from, d.key).toMatch(/البخاري|مسلم|أبو داود|الترمذي|ابن ماجه|أحمد|الطبراني/);
      expect([1, 3, 7]).toContain(d.count);
    }
  }
  expect(isWho('self') && !isWho('toString')).toBe(true);
});
test('its ayahs are found in a mushaf', () => {
  const surah = (number, count) => ({ number, name: '', ayahs: Array.from({ length: count }, (_, i) => ({ ayahNumber: i + 1, text: 'x', hafsAyahNumbers: [i + 1] })) });
  const quran = { surahs: [surah(1, 7), surah(2, 286), surah(109, 6), surah(112, 4), surah(113, 5), surah(114, 6)] };
  const counts = Object.fromEntries(WHO_IDS.flatMap((who) => ruqya[who]).filter((d) => d.reading).map((d) => [d.key, resolveReading(quran, d.reading).map((x) => x.ayahs.length)]));
  expect(counts).toEqual({ fatiha: [7], kursi: [1], baqara: [2], quls: [4, 5, 6], qulsOver: [4, 5, 6], sting: [6, 5, 6] });
});
