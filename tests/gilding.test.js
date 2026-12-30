import { expect, test } from 'bun:test';
import { contrastRatio } from '../src/features/quran-reader/colors';
import { enamelOf, gild, gildedPalette } from '../src/features/quran-reader/gilding';
import { decodeReadingPreferences } from '../src/features/quran-reader/state/reading-preferences';
import { readerThemes, resolveReaderTheme } from '../src/features/quran-reader/theme';

test('the app is drawn gilded in every theme, whatever design was once chosen', () => {
  const kept = decodeReadingPreferences(JSON.stringify({ appearance: 'rose', design: 'arches', designChosen: true }));
  expect(kept.appearance).toBe('rose');
  expect(kept).not.toHaveProperty('design');
  expect(resolveReaderTheme('rose', 'dark').palette).toBe(gildedPalette(readerThemes.rose));
  expect(readerThemes.rose.gilding).toBeUndefined();
});

test('the metal is a choice of its own: each theme keeps the one it was made with unless one is chosen for them all', () => {
  expect(decodeReadingPreferences(null).metal).toBe('theme');
  expect(decodeReadingPreferences(JSON.stringify({ metal: 'silver' })).metal).toBe('silver');
  expect(decodeReadingPreferences(JSON.stringify({ metal: 'tin' })).metal).toBe('theme');
  expect(gild(resolveReaderTheme('cloud', 'dark').palette).metal).toBe('silver');
  expect(gild(resolveReaderTheme('cloud', 'dark', 'copper').palette).metal).toBe('copper');
});

test('gilding reads well in every theme: on the page, on its surfaces, on leather and on enamel', () => {
  for (const metal of [undefined, 'gold', 'silver', 'copper']) for (const [id, theme] of Object.entries(readerThemes)) {
    const p = gildedPalette(theme, metal), g = gild(p);
    if (metal) expect(g.metal).toBe(metal);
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
