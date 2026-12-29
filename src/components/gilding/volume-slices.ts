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
      { source: require('@/assets/gilding/volume-khatma-gold-0.webp'), x: 22, y: 26, w: 208, h: 270 },
    ],
  },
  wird: {
    pictures: { skin: require('@/assets/gilding/volume-wird-skin.webp'), shade: require('@/assets/gilding/volume-wird-shade.webp'), light: require('@/assets/gilding/volume-wird-light.webp') },
    edges: { source: require('@/assets/gilding/volume-wird-edges.webp'), x: 22, y: 30, w: 204, h: 266 },
    slices: [
      { source: require('@/assets/gilding/volume-wird-gold-0.webp'), x: 22, y: 26, w: 208, h: 270 },
    ],
  },
  memorization: {
    pictures: { skin: require('@/assets/gilding/volume-memorization-skin.webp'), shade: require('@/assets/gilding/volume-memorization-shade.webp'), light: require('@/assets/gilding/volume-memorization-light.webp') },
    edges: { source: require('@/assets/gilding/volume-memorization-edges.webp'), x: 22, y: 30, w: 204, h: 266 },
    slices: [
      { source: require('@/assets/gilding/volume-memorization-gold-0.webp'), x: 22, y: 26, w: 208, h: 270 },
    ],
  },
  revision: {
    pictures: { skin: require('@/assets/gilding/volume-revision-skin.webp'), shade: require('@/assets/gilding/volume-revision-shade.webp'), light: require('@/assets/gilding/volume-revision-light.webp') },
    edges: { source: require('@/assets/gilding/volume-revision-edges.webp'), x: 22, y: 30, w: 204, h: 266 },
    slices: [
      { source: require('@/assets/gilding/volume-revision-gold-0.webp'), x: 22, y: 26, w: 208, h: 270 },
    ],
  },
  recurring: {
    pictures: { skin: require('@/assets/gilding/volume-recurring-skin.webp'), shade: require('@/assets/gilding/volume-recurring-shade.webp'), light: require('@/assets/gilding/volume-recurring-light.webp') },
    edges: { source: require('@/assets/gilding/volume-recurring-edges.webp'), x: 22, y: 30, w: 204, h: 266 },
    slices: [
      { source: require('@/assets/gilding/volume-recurring-gold-0.webp'), x: 22, y: 26, w: 208, h: 270 },
    ],
  },
} satisfies Record<string, Book>;
