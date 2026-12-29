import type { ImageProps } from 'expo-image';

type Source = ImageProps['source'];
interface Piece { source: Source; x: number; y: number; w: number; h: number }
interface Book { pictures: { skin: Source; shade: Source; light: Source }; edges: Piece; slices: readonly Piece[] }
/** The goals' volumes, small, one for each kind of goal: its gilt edges, and its gold piece by piece from the right (see `VOLUME`). Written by `gilding/source/export.py` in the `design-library` branch. */
export const volumes = {
  khatma: {
    pictures: { skin: require('@/assets/gilding/volume-khatma-skin.webp'), shade: require('@/assets/gilding/volume-khatma-shade.webp'), light: require('@/assets/gilding/volume-khatma-light.webp') },
    edges: { source: require('@/assets/gilding/volume-khatma-edges.webp'), x: 22, y: 30, w: 204, h: 266 },
    slices: [
      { source: require('@/assets/gilding/volume-khatma-gold-0.webp'), x: 210, y: 48, w: 20, h: 248 },
      { source: require('@/assets/gilding/volume-khatma-gold-1.webp'), x: 190, y: 26, w: 22, h: 270 },
      { source: require('@/assets/gilding/volume-khatma-gold-2.webp'), x: 156, y: 26, w: 36, h: 270 },
      { source: require('@/assets/gilding/volume-khatma-gold-3.webp'), x: 138, y: 26, w: 42, h: 270 },
      { source: require('@/assets/gilding/volume-khatma-gold-4.webp'), x: 124, y: 26, w: 40, h: 270 },
      { source: require('@/assets/gilding/volume-khatma-gold-5.webp'), x: 98, y: 26, w: 42, h: 270 },
      { source: require('@/assets/gilding/volume-khatma-gold-6.webp'), x: 80, y: 26, w: 40, h: 270 },
      { source: require('@/assets/gilding/volume-khatma-gold-7.webp'), x: 56, y: 26, w: 44, h: 270 },
      { source: require('@/assets/gilding/volume-khatma-gold-8.webp'), x: 46, y: 26, w: 34, h: 270 },
      { source: require('@/assets/gilding/volume-khatma-gold-9.webp'), x: 22, y: 26, w: 32, h: 270 },
    ],
  },
  wird: {
    pictures: { skin: require('@/assets/gilding/volume-wird-skin.webp'), shade: require('@/assets/gilding/volume-wird-shade.webp'), light: require('@/assets/gilding/volume-wird-light.webp') },
    edges: { source: require('@/assets/gilding/volume-wird-edges.webp'), x: 22, y: 30, w: 204, h: 266 },
    slices: [
      { source: require('@/assets/gilding/volume-wird-gold-0.webp'), x: 210, y: 48, w: 20, h: 248 },
      { source: require('@/assets/gilding/volume-wird-gold-1.webp'), x: 190, y: 26, w: 22, h: 270 },
      { source: require('@/assets/gilding/volume-wird-gold-2.webp'), x: 162, y: 26, w: 30, h: 270 },
      { source: require('@/assets/gilding/volume-wird-gold-3.webp'), x: 144, y: 26, w: 34, h: 270 },
      { source: require('@/assets/gilding/volume-wird-gold-4.webp'), x: 122, y: 26, w: 42, h: 270 },
      { source: require('@/assets/gilding/volume-wird-gold-5.webp'), x: 102, y: 26, w: 34, h: 270 },
      { source: require('@/assets/gilding/volume-wird-gold-6.webp'), x: 86, y: 26, w: 34, h: 270 },
      { source: require('@/assets/gilding/volume-wird-gold-7.webp'), x: 60, y: 26, w: 42, h: 270 },
      { source: require('@/assets/gilding/volume-wird-gold-8.webp'), x: 46, y: 26, w: 28, h: 270 },
      { source: require('@/assets/gilding/volume-wird-gold-9.webp'), x: 22, y: 26, w: 32, h: 270 },
    ],
  },
  memorization: {
    pictures: { skin: require('@/assets/gilding/volume-memorization-skin.webp'), shade: require('@/assets/gilding/volume-memorization-shade.webp'), light: require('@/assets/gilding/volume-memorization-light.webp') },
    edges: { source: require('@/assets/gilding/volume-memorization-edges.webp'), x: 22, y: 30, w: 204, h: 266 },
    slices: [
      { source: require('@/assets/gilding/volume-memorization-gold-0.webp'), x: 210, y: 48, w: 20, h: 248 },
      { source: require('@/assets/gilding/volume-memorization-gold-1.webp'), x: 190, y: 26, w: 22, h: 270 },
      { source: require('@/assets/gilding/volume-memorization-gold-2.webp'), x: 152, y: 26, w: 40, h: 270 },
      { source: require('@/assets/gilding/volume-memorization-gold-3.webp'), x: 130, y: 26, w: 54, h: 270 },
      { source: require('@/assets/gilding/volume-memorization-gold-4.webp'), x: 124, y: 26, w: 34, h: 270 },
      { source: require('@/assets/gilding/volume-memorization-gold-5.webp'), x: 98, y: 26, w: 54, h: 270 },
      { source: require('@/assets/gilding/volume-memorization-gold-6.webp'), x: 78, y: 26, w: 52, h: 270 },
      { source: require('@/assets/gilding/volume-memorization-gold-7.webp'), x: 54, y: 26, w: 52, h: 270 },
      { source: require('@/assets/gilding/volume-memorization-gold-8.webp'), x: 46, y: 26, w: 38, h: 270 },
      { source: require('@/assets/gilding/volume-memorization-gold-9.webp'), x: 22, y: 26, w: 30, h: 270 },
    ],
  },
  revision: {
    pictures: { skin: require('@/assets/gilding/volume-revision-skin.webp'), shade: require('@/assets/gilding/volume-revision-shade.webp'), light: require('@/assets/gilding/volume-revision-light.webp') },
    edges: { source: require('@/assets/gilding/volume-revision-edges.webp'), x: 22, y: 30, w: 204, h: 266 },
    slices: [
      { source: require('@/assets/gilding/volume-revision-gold-0.webp'), x: 210, y: 48, w: 20, h: 248 },
      { source: require('@/assets/gilding/volume-revision-gold-1.webp'), x: 190, y: 26, w: 22, h: 270 },
      { source: require('@/assets/gilding/volume-revision-gold-2.webp'), x: 162, y: 26, w: 30, h: 270 },
      { source: require('@/assets/gilding/volume-revision-gold-3.webp'), x: 144, y: 26, w: 38, h: 270 },
      { source: require('@/assets/gilding/volume-revision-gold-4.webp'), x: 122, y: 26, w: 38, h: 270 },
      { source: require('@/assets/gilding/volume-revision-gold-5.webp'), x: 100, y: 26, w: 38, h: 270 },
      { source: require('@/assets/gilding/volume-revision-gold-6.webp'), x: 80, y: 26, w: 40, h: 270 },
      { source: require('@/assets/gilding/volume-revision-gold-7.webp'), x: 62, y: 26, w: 34, h: 270 },
      { source: require('@/assets/gilding/volume-revision-gold-8.webp'), x: 46, y: 26, w: 34, h: 270 },
      { source: require('@/assets/gilding/volume-revision-gold-9.webp'), x: 22, y: 26, w: 30, h: 270 },
    ],
  },
  recurring: {
    pictures: { skin: require('@/assets/gilding/volume-recurring-skin.webp'), shade: require('@/assets/gilding/volume-recurring-shade.webp'), light: require('@/assets/gilding/volume-recurring-light.webp') },
    edges: { source: require('@/assets/gilding/volume-recurring-edges.webp'), x: 22, y: 30, w: 204, h: 266 },
    slices: [
      { source: require('@/assets/gilding/volume-recurring-gold-0.webp'), x: 210, y: 48, w: 20, h: 248 },
      { source: require('@/assets/gilding/volume-recurring-gold-1.webp'), x: 190, y: 26, w: 22, h: 270 },
      { source: require('@/assets/gilding/volume-recurring-gold-2.webp'), x: 166, y: 26, w: 26, h: 270 },
      { source: require('@/assets/gilding/volume-recurring-gold-3.webp'), x: 134, y: 26, w: 52, h: 270 },
      { source: require('@/assets/gilding/volume-recurring-gold-4.webp'), x: 118, y: 26, w: 38, h: 270 },
      { source: require('@/assets/gilding/volume-recurring-gold-5.webp'), x: 100, y: 26, w: 36, h: 270 },
      { source: require('@/assets/gilding/volume-recurring-gold-6.webp'), x: 80, y: 26, w: 44, h: 270 },
      { source: require('@/assets/gilding/volume-recurring-gold-7.webp'), x: 52, y: 26, w: 52, h: 270 },
      { source: require('@/assets/gilding/volume-recurring-gold-8.webp'), x: 46, y: 26, w: 40, h: 270 },
      { source: require('@/assets/gilding/volume-recurring-gold-9.webp'), x: 22, y: 26, w: 32, h: 270 },
    ],
  },
} satisfies Record<string, Book>;
