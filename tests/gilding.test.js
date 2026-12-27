import { expect, test } from 'bun:test';
import { contrastRatio } from '../src/features/quran-reader/colors';
import { enamelOf, gild, gildedPalette } from '../src/features/quran-reader/gilding';
import { decodeReadingPreferences } from '../src/features/quran-reader/state/reading-preferences';
import { readerThemes, resolveReaderTheme } from '../src/features/quran-reader/theme';

test('the design is a choice of its own, kept apart from the colours', () => {
  expect(decodeReadingPreferences(JSON.stringify({ appearance: 'sea' })).design).toBe('arches');
  expect(decodeReadingPreferences(JSON.stringify({ appearance: 'sea', design: 'gilding' }))).toMatchObject({ appearance: 'sea', design: 'gilding' });
  for (const design of ['toString', 'palm', 3, null]) expect(decodeReadingPreferences(JSON.stringify({ design })).design).toBe('arches');
  expect(resolveReaderTheme('sea', 'dark', 'arches').palette).toBe(readerThemes.sea);
  expect(resolveReaderTheme('sea', 'dark', 'gilding').palette).toBe(gildedPalette(readerThemes.sea));
  expect(readerThemes.sea.gilding).toBeUndefined();
});

test('gilding reads well in every theme: on the page, on its surfaces, on leather and on enamel', () => {
  for (const [id, theme] of Object.entries(readerThemes)) {
    const p = gildedPalette(theme), g = gild(p);
    for (const [what, ink, ground, least] of [
      ['text on the page', p.foreground, p.background, 7], ['text on a surface', p.foreground, p.card, 7],
      ['quiet text on the page', p.mutedForeground, p.background, 4.5], ['quiet text on a surface', p.mutedForeground, p.card, 4.5],
      ['gold on the page', p.ornament, p.background, 4.5], ['gold on a surface', p.ornament, p.card, 4.5],
      ['text on leather', g.hide, g.leather.base, 6], ['quiet text on leather', g.hideMuted, g.leather.base, 4.5], ['gold on leather', g.foil, g.leather.base, 4.5],
      ['a button', '#FFFFFF', g.enamel.base, 5.5], ['a button that deletes', '#FFFFFF', enamelOf(p.destructive).base, 5.5],
    ]) {
      const ratio = contrastRatio(ink, ground);
      if (ratio < least) throw new Error(`${id}: ${what} is ${ratio.toFixed(2)}:1, less than ${least}`);
    }
  }
});
