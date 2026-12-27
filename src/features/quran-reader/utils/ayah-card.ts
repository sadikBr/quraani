import { relatedPlainText, type RelatedText } from '@/lib/quranpedia/related-content';
import { gild } from '../gilding';
import type { ReaderPalette } from '../theme';
import { t } from '@/i18n';

/** The leather a card is bound in, and what is written on it: the words, quieter ones, and those in gold. */
export type AyahCardColors = { base: string; text: string; muted: string; accent: string };
export const ayahCardThemes = {
  emerald: { get label() { return t('reader.ayahCard.themes.emerald'); }, base: '#0E4033', text: '#FBF5E4', muted: '#BDD0C2', accent: '#F2CD70' },
  burgundy: { get label() { return t('reader.ayahCard.themes.burgundy'); }, base: '#571A22', text: '#FCF3E6', muted: '#E0BFB8', accent: '#F4D078' },
  night: { get label() { return t('reader.ayahCard.themes.night'); }, base: '#141C2B', text: '#F6F0E2', muted: '#AEBCCB', accent: '#F2CD70' },
  paper: { get label() { return t('reader.ayahCard.themes.paper'); }, base: '#EFE3C8', text: '#2C2417', muted: '#665538', accent: '#7D531A' },
} as const satisfies Record<string, AyahCardColors & { label: string }>;
/** 'app' follows whatever theme is in use, so the card matches the screen it came from. */
export type AyahCardTheme = keyof typeof ayahCardThemes | 'app';
export function appCardColors(palette: ReaderPalette): AyahCardColors {
  const { leather, hide, hideMuted, foil } = gild(palette);
  return { base: leather.base, text: hide, muted: hideMuted, accent: foil };
}
export const cardColors = (theme: AyahCardTheme, palette: ReaderPalette): AyahCardColors => theme === 'app' ? appCardColors(palette) : ayahCardThemes[theme];
export type AyahCardFormat = 'status' | 'square';
export type CardTranslation = { text: string; source: string; bookId: number };

/** Keep one source across every parallel Hafs ayah; never mix translators. */
export function cardTranslation(rows: RelatedText[][]): CardTranslation | null {
  if (!rows.length) return null;
  const source = rows[0].find((candidate) => rows.every((row) => row.some((item) => item.book.id === candidate.book.id && item.texts.some((text) => relatedPlainText(text)))));
  if (!source) return null;
  return {
    bookId: source.book.id,
    source: source.book.name,
    text: rows.map((row) => row.find((item) => item.book.id === source.book.id)!.texts.map(relatedPlainText).filter(Boolean).join('\n')).join('\n'),
  };
}

/** A letter's width over the font's size, on average, spaces with them; and how much of its room a text fills once broken
 * into lines, at worst. Measured on every ayah of both mushafs: one in five hundred makes a card longer that need not be. */
const LETTER = 0.35, FILLED = 0.59;
/** The room for the ayah on a card 360 wide, its lines' height, and how large and small it may be written. */
const ROOM = {
  status: { width: 266, height: 304, line: 1.86, largest: 50, smallest: 22 },
  square: { width: 280, height: 178, line: 1.7, largest: 36, smallest: 19 },
} as const;
export const cardLineHeight = (format: AyahCardFormat) => ROOM[format].line;

/** The ayah is written as large as its room allows: a short one large, a long one smaller, and the
 * longest on a longer card. Diacritics don't occupy a separate letter width. This only sizes the
 * font; the original Quran text is always rendered unchanged, without a line limit. */
export function cardQuranFontSize(text: string, translated: boolean, format: AyahCardFormat): number {
  const { width, height, line, largest, smallest } = ROOM[format];
  const letters = text.replace(/\p{M}/gu, '').length + 3; // the ayah's own mark, with its space
  const room = translated ? height * 0.48 : height;
  const size = Math.sqrt((room * width * FILLED) / (letters * LETTER * line));
  return Math.round(Math.max(smallest, Math.min(largest, size)) * 2) / 2;
}

export function cardMinimumHeight(width: number, format: AyahCardFormat): number {
  return format === 'status' ? width * 16 / 9 : width;
}
