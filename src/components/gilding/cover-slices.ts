import type { ImageProps } from 'expo-image';

/** The gold of the cover, piece by piece from the right: where each part lies on it (see `COVER`). Written by `gilding/source/export.py` in the `design-library` branch. */
export const coverSlices: readonly { source: ImageProps['source']; x: number; y: number; w: number; h: number }[] = [
  { source: require('@/assets/gilding/cover-gold-0.webp'), x: 360, y: 20, w: 24, h: 336 },
  { source: require('@/assets/gilding/cover-gold-1.webp'), x: 330, y: 20, w: 34, h: 344 },
  { source: require('@/assets/gilding/cover-gold-2.webp'), x: 302, y: 20, w: 52, h: 352 },
  { source: require('@/assets/gilding/cover-gold-3.webp'), x: 264, y: 20, w: 68, h: 360 },
  { source: require('@/assets/gilding/cover-gold-4.webp'), x: 220, y: 20, w: 78, h: 366 },
  { source: require('@/assets/gilding/cover-gold-5.webp'), x: 222, y: 20, w: 70, h: 374 },
  { source: require('@/assets/gilding/cover-gold-6.webp'), x: 168, y: 20, w: 102, h: 382 },
  { source: require('@/assets/gilding/cover-gold-7.webp'), x: 168, y: 20, w: 98, h: 390 },
  { source: require('@/assets/gilding/cover-gold-8.webp'), x: 76, y: 20, w: 238, h: 390 },
  { source: require('@/assets/gilding/cover-gold-9.webp'), x: 120, y: 20, w: 102, h: 382 },
  { source: require('@/assets/gilding/cover-gold-10.webp'), x: 98, y: 20, w: 70, h: 374 },
  { source: require('@/assets/gilding/cover-gold-11.webp'), x: 92, y: 20, w: 78, h: 366 },
  { source: require('@/assets/gilding/cover-gold-12.webp'), x: 58, y: 20, w: 68, h: 360 },
  { source: require('@/assets/gilding/cover-gold-13.webp'), x: 36, y: 20, w: 52, h: 352 },
  { source: require('@/assets/gilding/cover-gold-14.webp'), x: 26, y: 20, w: 34, h: 344 },
  { source: require('@/assets/gilding/cover-gold-15.webp'), x: 6, y: 20, w: 24, h: 336 },
];
