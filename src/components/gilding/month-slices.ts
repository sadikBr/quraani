import type { ImageProps } from 'expo-image';

type Piece = { source: ImageProps['source']; x: number; y: number; w: number; h: number };
/**
 * The gold of Ramadan's ring (see `MONTH`), piece by piece from the right, its crescent, and one of its thirty
 * rosettes. Written by `gilding/source/export.py` in the `design-library` branch.
 */
export const monthSlices: readonly Piece[] = [
  { source: require('@/assets/gilding/month-gold-0.webp'), x: 344, y: 14, w: 46, h: 282 },
  { source: require('@/assets/gilding/month-gold-1.webp'), x: 308, y: 14, w: 56, h: 282 },
  { source: require('@/assets/gilding/month-gold-2.webp'), x: 282, y: 14, w: 50, h: 282 },
  { source: require('@/assets/gilding/month-gold-3.webp'), x: 246, y: 14, w: 50, h: 282 },
  { source: require('@/assets/gilding/month-gold-4.webp'), x: 222, y: 14, w: 44, h: 282 },
  { source: require('@/assets/gilding/month-gold-5.webp'), x: 190, y: 14, w: 42, h: 282 },
  { source: require('@/assets/gilding/month-gold-6.webp'), x: 158, y: 14, w: 42, h: 282 },
  { source: require('@/assets/gilding/month-gold-7.webp'), x: 124, y: 14, w: 44, h: 282 },
  { source: require('@/assets/gilding/month-gold-8.webp'), x: 94, y: 14, w: 50, h: 282 },
  { source: require('@/assets/gilding/month-gold-9.webp'), x: 58, y: 14, w: 50, h: 282 },
  { source: require('@/assets/gilding/month-gold-10.webp'), x: 26, y: 14, w: 56, h: 282 },
  { source: require('@/assets/gilding/month-gold-11.webp'), x: 0, y: 14, w: 46, h: 282 },
];
export const monthMoon: Piece = { source: require('@/assets/gilding/month-moon.webp'), x: 180, y: 84, w: 30, h: 32 };
export const monthDay: ImageProps['source'] = require('@/assets/gilding/month-day.webp');
