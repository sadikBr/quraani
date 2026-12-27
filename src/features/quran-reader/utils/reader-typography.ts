import { READER_FONT_DEFAULT } from '../theme';
import { SURAH_NAME_FONT_FAMILY } from '../config';
import type { TextStyle } from 'react-native';
import { t } from '@/i18n';

export const readerFontSteps = [24, 28, 32, 36, 40, 44, 48] as const;
const readerFontStepNames = ['smallest', 'small', 'normal', 'medium', 'large', 'larger', 'largest'] as const;
/** The name of a font-size step (0–6), e.g. "عادي". */
export const readerFontLabel = (step: number) => t(`settings.fontSize.steps.${readerFontStepNames[step]}`);

export function readerFontStep(fontSize: number): number {
  const size = Number.isFinite(fontSize) ? fontSize : READER_FONT_DEFAULT;
  return Math.max(0, Math.min(6, Math.round((size - readerFontSteps[0]) / 4)));
}

export function snapReaderFontSize(fontSize: number): number {
  return readerFontSteps[readerFontStep(fontSize)];
}

export function readerTextLineHeight(fontSize: number, spacious: boolean): number {
  return Math.ceil(fontSize * (spacious ? 2.25 : 1.9));
}

// eslint-disable-next-line no-restricted-syntax -- digit glyphs of the surah-name font, not interface text
export const surahNameGlyph = (number: number) => String(number).replace(/[0-9]/g, (digit) => '٠١٢٣٤٥٦٧٨٩'[Number(digit)]);

/** How wide each surah's name is in calligraphy, in hundredths of its size, from al-Fatiha on (measured in the font). */
const nameWidths = [
  285, 216, 272, 249, 260, 279, 268, 286, 259, 251, 219, 267, 235, 234, 242, 215, 244, 248, 246,
  240, 234, 235, 272, 224, 244, 254, 248, 270, 294, 254, 255, 243, 278, 206, 228, 202, 296, 269,
  222, 253, 258, 283, 269, 301, 255, 305, 244, 250, 290, 222, 304, 253, 271, 241, 267, 275, 292,
  279, 264, 287, 255, 273, 332, 298, 264, 288, 247, 259, 256, 284, 197, 238, 244, 257, 258, 291,
  294, 238, 304, 234, 276, 286, 292, 287, 264, 295, 232, 323, 255, 239, 282, 243, 273, 254, 224,
  260, 273, 225, 238, 348, 289, 252, 250, 219, 255, 242, 295, 256, 320, 232, 237, 282, 273, 287,
];
export const surahNameWidth = (number: number, size: number) => Math.ceil((nameWidths[number - 1] ?? 350) * size / 100);

/** Shared optical scale: this font's complete calligraphy has different metrics
 * from the Quran body font. Leave room for the widest title and the basmala. */
export function openingTypography(bodySize: number, width = Infinity) {
  const available = Math.max(1, width - 32);
  return {
    title: Math.min(bodySize * 2, available / 3.5),
    basmala: Math.min(bodySize * 1.7, available / 4.21),
    gap: Math.round(bodySize * 0.22),
    after: Math.round(bodySize * 0.4),
  };
}

export function calligraphyStyle(fontSize: number): TextStyle {
  return {
    fontFamily: SURAH_NAME_FONT_FAMILY, fontWeight: '400', fontSize,
    lineHeight: Math.ceil(fontSize * 1.12), writingDirection: 'rtl', includeFontPadding: false,
  };
}
