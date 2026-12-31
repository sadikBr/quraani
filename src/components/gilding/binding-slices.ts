import type { ImageProps } from 'expo-image';

type Source = ImageProps['source'];
interface Piece { source: Source; x: number; y: number; w: number; h: number }
interface Book { pictures: { skin: Source; shade: Source; light: Source }; fixed: Piece; slices: readonly Piece[] }
/** The goals' bindings opened out, one for each kind of goal: the gold there from the first, and its board's piece by piece from the spine (see `BINDING`). Written by `gilding/source/export.py` in the `design-library` branch. */
export const bindings = {
  khatma: {
    pictures: { skin: require('@/assets/gilding/binding-khatma-skin.webp'), shade: require('@/assets/gilding/binding-khatma-shade.webp'), light: require('@/assets/gilding/binding-khatma-light.webp') },
    fixed: { source: require('@/assets/gilding/binding-khatma-fixed.webp'), x: 190, y: 16, w: 224, h: 192 },
    slices: [
      { source: require('@/assets/gilding/binding-khatma-gold-0.webp'), x: 170, y: 16, w: 14, h: 192 },
      { source: require('@/assets/gilding/binding-khatma-gold-1.webp'), x: 138, y: 16, w: 36, h: 192 },
      { source: require('@/assets/gilding/binding-khatma-gold-2.webp'), x: 126, y: 16, w: 40, h: 192 },
      { source: require('@/assets/gilding/binding-khatma-gold-3.webp'), x: 108, y: 16, w: 44, h: 192 },
      { source: require('@/assets/gilding/binding-khatma-gold-4.webp'), x: 94, y: 16, w: 34, h: 192 },
      { source: require('@/assets/gilding/binding-khatma-gold-5.webp'), x: 74, y: 16, w: 44, h: 192 },
      { source: require('@/assets/gilding/binding-khatma-gold-6.webp'), x: 50, y: 16, w: 44, h: 192 },
      { source: require('@/assets/gilding/binding-khatma-gold-7.webp'), x: 38, y: 16, w: 38, h: 192 },
      { source: require('@/assets/gilding/binding-khatma-gold-8.webp'), x: 28, y: 16, w: 36, h: 192 },
      { source: require('@/assets/gilding/binding-khatma-gold-9.webp'), x: 16, y: 16, w: 18, h: 192 },
    ],
  },
  wird: {
    pictures: { skin: require('@/assets/gilding/binding-wird-skin.webp'), shade: require('@/assets/gilding/binding-wird-shade.webp'), light: require('@/assets/gilding/binding-wird-light.webp') },
    fixed: { source: require('@/assets/gilding/binding-wird-fixed.webp'), x: 190, y: 16, w: 224, h: 192 },
    slices: [
      { source: require('@/assets/gilding/binding-wird-gold-0.webp'), x: 170, y: 16, w: 14, h: 192 },
      { source: require('@/assets/gilding/binding-wird-gold-1.webp'), x: 146, y: 16, w: 28, h: 192 },
      { source: require('@/assets/gilding/binding-wird-gold-2.webp'), x: 128, y: 16, w: 36, h: 192 },
      { source: require('@/assets/gilding/binding-wird-gold-3.webp'), x: 116, y: 16, w: 26, h: 192 },
      { source: require('@/assets/gilding/binding-wird-gold-4.webp'), x: 94, y: 16, w: 34, h: 192 },
      { source: require('@/assets/gilding/binding-wird-gold-5.webp'), x: 74, y: 16, w: 34, h: 192 },
      { source: require('@/assets/gilding/binding-wird-gold-6.webp'), x: 60, y: 16, w: 26, h: 192 },
      { source: require('@/assets/gilding/binding-wird-gold-7.webp'), x: 38, y: 16, w: 36, h: 192 },
      { source: require('@/assets/gilding/binding-wird-gold-8.webp'), x: 28, y: 16, w: 28, h: 192 },
      { source: require('@/assets/gilding/binding-wird-gold-9.webp'), x: 16, y: 16, w: 16, h: 192 },
    ],
  },
  memorization: {
    pictures: { skin: require('@/assets/gilding/binding-memorization-skin.webp'), shade: require('@/assets/gilding/binding-memorization-shade.webp'), light: require('@/assets/gilding/binding-memorization-light.webp') },
    fixed: { source: require('@/assets/gilding/binding-memorization-fixed.webp'), x: 190, y: 16, w: 224, h: 192 },
    slices: [
      { source: require('@/assets/gilding/binding-memorization-gold-0.webp'), x: 170, y: 16, w: 14, h: 192 },
      { source: require('@/assets/gilding/binding-memorization-gold-1.webp'), x: 144, y: 16, w: 30, h: 192 },
      { source: require('@/assets/gilding/binding-memorization-gold-2.webp'), x: 126, y: 16, w: 48, h: 192 },
      { source: require('@/assets/gilding/binding-memorization-gold-3.webp'), x: 110, y: 16, w: 48, h: 192 },
      { source: require('@/assets/gilding/binding-memorization-gold-4.webp'), x: 90, y: 16, w: 44, h: 192 },
      { source: require('@/assets/gilding/binding-memorization-gold-5.webp'), x: 68, y: 16, w: 54, h: 192 },
      { source: require('@/assets/gilding/binding-memorization-gold-6.webp'), x: 44, y: 16, w: 48, h: 192 },
      { source: require('@/assets/gilding/binding-memorization-gold-7.webp'), x: 36, y: 16, w: 40, h: 192 },
      { source: require('@/assets/gilding/binding-memorization-gold-8.webp'), x: 28, y: 16, w: 38, h: 192 },
      { source: require('@/assets/gilding/binding-memorization-gold-9.webp'), x: 16, y: 16, w: 16, h: 192 },
    ],
  },
  revision: {
    pictures: { skin: require('@/assets/gilding/binding-revision-skin.webp'), shade: require('@/assets/gilding/binding-revision-shade.webp'), light: require('@/assets/gilding/binding-revision-light.webp') },
    fixed: { source: require('@/assets/gilding/binding-revision-fixed.webp'), x: 190, y: 16, w: 224, h: 192 },
    slices: [
      { source: require('@/assets/gilding/binding-revision-gold-0.webp'), x: 170, y: 16, w: 14, h: 192 },
      { source: require('@/assets/gilding/binding-revision-gold-1.webp'), x: 140, y: 16, w: 34, h: 192 },
      { source: require('@/assets/gilding/binding-revision-gold-2.webp'), x: 128, y: 16, w: 36, h: 192 },
      { source: require('@/assets/gilding/binding-revision-gold-3.webp'), x: 112, y: 16, w: 40, h: 192 },
      { source: require('@/assets/gilding/binding-revision-gold-4.webp'), x: 94, y: 16, w: 34, h: 192 },
      { source: require('@/assets/gilding/binding-revision-gold-5.webp'), x: 74, y: 16, w: 38, h: 192 },
      { source: require('@/assets/gilding/binding-revision-gold-6.webp'), x: 50, y: 16, w: 40, h: 192 },
      { source: require('@/assets/gilding/binding-revision-gold-7.webp'), x: 38, y: 16, w: 36, h: 192 },
      { source: require('@/assets/gilding/binding-revision-gold-8.webp'), x: 28, y: 16, w: 34, h: 192 },
      { source: require('@/assets/gilding/binding-revision-gold-9.webp'), x: 16, y: 16, w: 18, h: 192 },
    ],
  },
  recurring: {
    pictures: { skin: require('@/assets/gilding/binding-recurring-skin.webp'), shade: require('@/assets/gilding/binding-recurring-shade.webp'), light: require('@/assets/gilding/binding-recurring-light.webp') },
    fixed: { source: require('@/assets/gilding/binding-recurring-fixed.webp'), x: 190, y: 16, w: 224, h: 192 },
    slices: [
      { source: require('@/assets/gilding/binding-recurring-gold-0.webp'), x: 170, y: 16, w: 14, h: 192 },
      { source: require('@/assets/gilding/binding-recurring-gold-1.webp'), x: 148, y: 16, w: 26, h: 192 },
      { source: require('@/assets/gilding/binding-recurring-gold-2.webp'), x: 126, y: 16, w: 42, h: 192 },
      { source: require('@/assets/gilding/binding-recurring-gold-3.webp'), x: 116, y: 16, w: 36, h: 192 },
      { source: require('@/assets/gilding/binding-recurring-gold-4.webp'), x: 84, y: 16, w: 50, h: 192 },
      { source: require('@/assets/gilding/binding-recurring-gold-5.webp'), x: 68, y: 16, w: 50, h: 192 },
      { source: require('@/assets/gilding/binding-recurring-gold-6.webp'), x: 50, y: 16, w: 36, h: 192 },
      { source: require('@/assets/gilding/binding-recurring-gold-7.webp'), x: 34, y: 16, w: 42, h: 192 },
      { source: require('@/assets/gilding/binding-recurring-gold-8.webp'), x: 28, y: 16, w: 26, h: 192 },
      { source: require('@/assets/gilding/binding-recurring-gold-9.webp'), x: 16, y: 16, w: 16, h: 192 },
    ],
  },
  tajweed: {
    pictures: { skin: require('@/assets/gilding/binding-tajweed-skin.webp'), shade: require('@/assets/gilding/binding-tajweed-shade.webp'), light: require('@/assets/gilding/binding-tajweed-light.webp') },
    fixed: { source: require('@/assets/gilding/binding-tajweed-fixed.webp'), x: 190, y: 16, w: 224, h: 192 },
    slices: [
      { source: require('@/assets/gilding/binding-tajweed-gold-0.webp'), x: 170, y: 16, w: 14, h: 192 },
      { source: require('@/assets/gilding/binding-tajweed-gold-1.webp'), x: 144, y: 16, w: 30, h: 192 },
      { source: require('@/assets/gilding/binding-tajweed-gold-2.webp'), x: 128, y: 16, w: 38, h: 192 },
      { source: require('@/assets/gilding/binding-tajweed-gold-3.webp'), x: 106, y: 16, w: 36, h: 192 },
      { source: require('@/assets/gilding/binding-tajweed-gold-4.webp'), x: 96, y: 16, w: 30, h: 192 },
      { source: require('@/assets/gilding/binding-tajweed-gold-5.webp'), x: 76, y: 16, w: 44, h: 192 },
      { source: require('@/assets/gilding/binding-tajweed-gold-6.webp'), x: 60, y: 16, w: 36, h: 192 },
      { source: require('@/assets/gilding/binding-tajweed-gold-7.webp'), x: 36, y: 16, w: 38, h: 192 },
      { source: require('@/assets/gilding/binding-tajweed-gold-8.webp'), x: 28, y: 16, w: 30, h: 192 },
      { source: require('@/assets/gilding/binding-tajweed-gold-9.webp'), x: 16, y: 16, w: 16, h: 192 },
    ],
  },
} satisfies Record<string, Book>;
