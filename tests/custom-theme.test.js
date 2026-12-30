import { expect, test } from 'bun:test';
import { contrastRatio, isDarkColor } from '../src/features/quran-reader/colors';
import { colourOf, decodeCustomThemes, fromHex, pickOf } from '../src/features/quran-reader/custom-theme';
import { gild, gildedPalette } from '../src/features/quran-reader/gilding';
import { decodeReadingPreferences, defaultReadingPreferences, dropTheme, keepTheme } from '../src/features/quran-reader/state/reading-preferences';
import { customPalette, resolveReaderTheme } from '../src/features/quran-reader/theme';

const steps = [0, 0.1, 0.21, 0.23, 0.5, 0.8, 1], hues = Array.from({ length: 18 }, (_, i) => i * 20);
const reads = (theme, metal, name) => {
  const p = gildedPalette(customPalette(theme), metal), g = gild(p);
  for (const [what, ink, ground, least] of [
    ['text on the page', p.foreground, p.background, 7], ['text on a surface', p.foreground, p.card, 7],
    ['quiet text on the page', p.mutedForeground, p.background, 4.5], ['quiet text on a surface', p.mutedForeground, p.card, 4.5],
    ['metal on the page', p.ornament, p.background, 4.5], ['metal on a surface', p.ornament, p.card, 4.5],
    ['text on leather', g.hide, g.leather.base, 6], ['quiet text on leather', g.hideMuted, g.leather.base, 4.5], ['metal on leather', g.foil, g.leather.base, 4.5],
    ['a button', '#FFFFFF', g.enamel.base, 5.5],
  ]) { const ratio = contrastRatio(ink, ground); if (ratio < least) throw new Error(`${name}: ${what} is ${ratio.toFixed(2)}:1, less than ${least} (${ink} on ${ground})`); }
};

test('a theme of the user\'s own reads well whatever is picked', () => {
  for (const dark of [false, true]) for (const metal of ['gold', 'silver', 'copper']) {
    // The page and the leather in every hue, strength and depth, one after the other.
    for (const hue of hues) for (const strength of [0, 0.5, 1]) for (const depth of steps) {
      const pick = { hue, strength, depth }, other = { hue: (hue + 140) % 360, strength: 1, depth: 0.4 };
      const page = colourOf('page', dark, pick), leather = colourOf('leather', dark, pick), clasp = colourOf('clasp', dark, pick);
      expect(isDarkColor(page)).toBe(dark);
      reads({ page, leather: colourOf('leather', dark, other), clasp, metal: 'gold' }, metal, `page ${JSON.stringify(pick)} ${dark} ${metal}`);
      reads({ page: colourOf('page', dark, other), leather, clasp, metal: 'gold' }, metal, `leather ${JSON.stringify(pick)} ${dark} ${metal}`);
    }
  }
});

test('a colour is found again where it was picked', () => {
  for (const dark of [false, true]) for (const part of ['page', 'leather', 'clasp']) for (const hue of [30, 150, 260]) for (const depth of [0.1, 0.5, 0.9]) {
    const color = colourOf(part, dark, { hue, strength: 0.8, depth }), again = colourOf(part, dark, pickOf(part, dark, color));
    expect(Math.abs(fromHex(color).L - fromHex(again).L)).toBeLessThan(0.02);
    expect(Math.abs(fromHex(color).C - fromHex(again).C)).toBeLessThan(0.02);
  }
});

test('themes made are kept, and only whole ones', () => {
  const mine = { id: 'my-abc', name: ' ليلي ', page: '#0B1542', leather: '#1A38A8', clasp: '#B91E42', metal: 'silver' };
  const kept = decodeReadingPreferences(JSON.stringify({ appearance: 'my-abc', auto: { light: 'my-abc', dark: 'my-abc' }, themes: [mine, mine, { id: 'my-x', page: 'red' }, null] }));
  expect(kept.themes).toEqual([{ ...mine, name: 'ليلي' }]);
  expect(kept.appearance).toBe('my-abc');
  // Each setting of the device takes only a theme of its own kind.
  expect(kept.auto).toEqual({ light: 'light', dark: 'my-abc' });
  const { palette, dark } = resolveReaderTheme('my-abc', 'light', 'theme', kept.auto, kept.themes);
  expect([dark, gild(palette).metal, gild(palette).leather.base]).toEqual([true, 'silver', '#1A38A8']);
  expect(decodeReadingPreferences(JSON.stringify(kept))).toEqual(kept);
});

test('a theme that is gone gives way to the app\'s own', () => {
  expect(decodeReadingPreferences(JSON.stringify({ appearance: 'my-gone' })).appearance).toBe('system');
  expect(resolveReaderTheme('my-gone', 'dark')).toEqual(resolveReaderTheme('dark', 'dark'));
});

test('a colour out of bounds is brought within them', () => {
  const [theme] = decodeCustomThemes([{ id: 'my-a', name: '', page: '#808080', leather: '#FFFF00', clasp: '#FFFFFF', metal: 'tin' }]);
  expect(theme.metal).toBe('gold');
  reads(theme, 'gold', 'brought in');
});

test('a theme made is put on in its own metal, and gives way to the app\'s own when it is deleted', () => {
  const theme = { id: 'my-a', name: 'ليلي', page: '#0B1542', leather: '#1A38A8', clasp: '#B91E42', metal: 'silver' };
  const plain = { ...defaultReadingPreferences, metal: 'gold' }, on = { ...plain, ...keepTheme(plain, theme) };
  expect([on.appearance, on.auto, on.metal, on.themes]).toEqual(['system', { light: 'light', dark: 'my-a' }, 'theme', [theme]]);
  const fixed = { ...on, appearance: 'rose', ...keepTheme({ ...on, appearance: 'rose' }, { ...theme, page: '#FBF7EE' }) };
  expect([fixed.appearance, fixed.auto, fixed.themes.length]).toEqual(['my-a', defaultReadingPreferences.auto, 1]);
  const gone = { ...fixed, ...dropTheme(fixed, 'my-a') };
  expect([gone.appearance, gone.auto, gone.themes]).toEqual(['light', defaultReadingPreferences.auto, []]);
});
