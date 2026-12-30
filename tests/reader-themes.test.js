import { expect, test } from 'bun:test';
import { decodeReadingPreferences } from '../src/features/quran-reader/state/reading-preferences';
import { gildedPalette } from '../src/features/quran-reader/gilding';
import { readerThemeOptions, readerThemes, resolveReaderTheme } from '../src/features/quran-reader/theme';

test('every theme survives preference storage without losing reading settings', () => {
  for (const { id } of readerThemeOptions) {
    const saved = { appearance: id, mode: 'text', textLayout: 'flowing', fontSize: 36, spacious: true };
    expect(decodeReadingPreferences(JSON.stringify(saved))).toEqual({ metal: 'theme', auto: { light: 'light', dark: 'dark' }, themes: [], riwayah: 'warsh', tajweed: false, tajweedRules: true, reciters: {}, repeat: 1, listening: 'ayah', surahReciters: {}, surahRepeat: 1, warshScript: 'maghribi', thumunPages: false, ...saved });
  }
  for (const appearance of ['toString', '__proto__', 'constructor', {}, null]) {
    expect(decodeReadingPreferences(JSON.stringify({ appearance })).appearance).toBe('system');
  }
});

test('only the device option follows system appearance; custom night themes use light status icons', () => {
  expect(resolveReaderTheme('system', 'dark')).toEqual({ palette: gildedPalette(readerThemes.dark), dark: true });
  expect(resolveReaderTheme('system', 'light')).toEqual({ palette: gildedPalette(readerThemes.light), dark: false });
  expect(resolveReaderTheme('system', null)).toEqual({ palette: gildedPalette(readerThemes.light), dark: false });
  for (const { id, dark } of readerThemeOptions.filter(({ id }) => id !== 'system')) {
    expect(resolveReaderTheme(id, 'dark')).toEqual({ palette: gildedPalette(readerThemes[id]), dark });
    expect(resolveReaderTheme(id, 'light')).toEqual({ palette: gildedPalette(readerThemes[id]), dark });
  }
});

test('following the device moves between the two themes chosen for it, each of its own kind', () => {
  const auto = { light: 'ivory', dark: 'emerald' };
  expect(decodeReadingPreferences(JSON.stringify({ auto })).auto).toEqual(auto);
  expect(decodeReadingPreferences(JSON.stringify({ auto: { light: 'emerald', dark: 'ivory' } })).auto).toEqual({ light: 'light', dark: 'dark' });
  expect(decodeReadingPreferences(JSON.stringify({ auto: { light: 'system', dark: 'toString' } })).auto).toEqual({ light: 'light', dark: 'dark' });
  expect(resolveReaderTheme('system', 'light', 'theme', auto)).toEqual({ palette: gildedPalette(readerThemes.ivory), dark: false });
  expect(resolveReaderTheme('system', 'dark', 'theme', auto)).toEqual({ palette: gildedPalette(readerThemes.emerald), dark: true });
  expect(resolveReaderTheme('rose', 'dark', 'theme', auto).palette).toBe(gildedPalette(readerThemes.rose));
});

test('whoever had chosen a theme that is no more is moved to the nearest of its kind', () => {
  expect(decodeReadingPreferences(JSON.stringify({ appearance: 'porcelain' })).appearance).toBe('manuscript');
  expect(decodeReadingPreferences(JSON.stringify({ appearance: 'midnight', auto: { light: 'sea', dark: 'aurora' } }))).toMatchObject({ appearance: 'lapis', auto: { light: 'sea', dark: 'mauve' } });
  const light = 'apricot coralMint dates ink mint olive almond lavender cloud marble glacier porcelain'.split(' '), dark = 'forest ruby midnight glacierNight amber saffron andalus dunes pearl aurora fig coralMintNight kohl'.split(' ');
  for (const [ids, night] of [[light, false], [dark, true]]) for (const id of ids) {
    const { appearance } = decodeReadingPreferences(JSON.stringify({ appearance: id }));
    expect(readerThemeOptions.find((option) => option.id === appearance)?.dark, id).toBe(night);
    expect(appearance, id).not.toBe('system');
  }
});

function luminance(hex) {
  const channels = hex.slice(1).match(/../g).map((channel) => {
    const value = parseInt(channel, 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

function contrast(first, second) {
  const values = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

test('all themes keep Quran text, labels, and selected controls legible', () => {
  for (const [id, palette] of Object.entries(readerThemes)) {
    for (const [foreground, background] of [
      ['foreground', 'card'], ['foreground', 'background'], ['mutedForeground', 'card'], ['mutedForeground', 'background'],
      ['primaryForeground', 'primary'], ['accentForeground', 'accent'], ['secondaryForeground', 'secondary'], ['destructiveForeground', 'destructive'],
    ]) {
      expect(contrast(palette[foreground], palette[background]), `${id}: ${foreground} on ${background}`).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast(palette.ornament, palette.card), `${id}: ayah markers`).toBeGreaterThanOrEqual(3);
    expect(contrast(palette.primary, palette.card), `${id}: primary as text`).toBeGreaterThanOrEqual(4.5);
    expect(contrast(palette.mutedForeground, palette.muted), `${id}: inactive tab text`).toBeGreaterThanOrEqual(4);
    for (const surface of ['background', 'card']) expect(contrast(palette.muted, palette[surface]), `${id}: muted fill on ${surface}`).toBeGreaterThanOrEqual(1.08);
    expect(contrast(palette.destructive, palette.card), `${id}: destructive text`).toBeGreaterThanOrEqual(3);
    for (const value of Object.values(palette)) expect(value, `${id}: solid or alpha hex`).toMatch(/^#[0-9A-Fa-f]{6}([0-9A-Fa-f]{2})?$/);
  }
});
