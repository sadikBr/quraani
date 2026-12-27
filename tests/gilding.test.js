import { expect, test } from 'bun:test';
import { contrastRatio } from '../src/features/quran-reader/colors';
import { enamelOf, gild, gildedPalette } from '../src/features/quran-reader/gilding';
import { createReadingPreferencesStore, decodeReadingPreferences } from '../src/features/quran-reader/state/reading-preferences';
import { readerThemes, resolveReaderTheme } from '../src/features/quran-reader/theme';

test('the design is a choice of its own, kept apart from the colours', () => {
  expect(decodeReadingPreferences(JSON.stringify({ appearance: 'sea' })).design).toBe('gilding');
  expect(decodeReadingPreferences(JSON.stringify({ appearance: 'sea', design: 'gilding' }))).toMatchObject({ appearance: 'sea', design: 'gilding' });
  for (const design of ['toString', 'palm', 3, null]) expect(decodeReadingPreferences(JSON.stringify({ design, designChosen: true })).design).toBe('gilding');
  expect(resolveReaderTheme('sea', 'dark', 'arches').palette).toBe(readerThemes.sea);
  expect(resolveReaderTheme('sea', 'dark', 'gilding').palette).toBe(gildedPalette(readerThemes.sea));
  expect(readerThemes.sea.gilding).toBeUndefined();
});

test('the app comes gilded; the arches stay for whoever chose them, not for whoever only had them', async () => {
  expect(decodeReadingPreferences(null).design).toBe('gilding');
  // Saved unasked by the versions that came with the arches.
  expect(decodeReadingPreferences(JSON.stringify({ design: 'arches' }))).toMatchObject({ design: 'gilding', designChosen: false });
  let saved = JSON.stringify({ design: 'arches', appearance: 'sea' });
  const store = createReadingPreferencesStore({ getItem: async () => saved, setItem: async (_, value) => { saved = value; }, removeItem: async () => {} });
  store.start();
  await new Promise((done) => setTimeout(done, 20));
  store.update({ design: 'arches' });
  await new Promise((done) => setTimeout(done, 20));
  expect(decodeReadingPreferences(saved)).toMatchObject({ design: 'arches', designChosen: true, appearance: 'sea' });
  store.update({ appearance: 'rose' });
  await new Promise((done) => setTimeout(done, 20));
  expect(decodeReadingPreferences(saved)).toMatchObject({ design: 'arches', appearance: 'rose' });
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
