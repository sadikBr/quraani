import type { ImageProps } from 'expo-image';

/**
 * The gold of the day's arch, piece by piece from its foot, up on the right, over and down (see `DAY`): two for
 * Fajr, three for each stretch to the next time (the last with that time's rosette), and two for the end.
 * Written by `gilding/source/export.py` in the `design-library` branch.
 */
export const daySlices: readonly { source: ImageProps['source']; x: number; y: number; w: number; h: number }[] = [
  { source: require('@/assets/gilding/day-gold-0.webp'), x: 194, y: 264, w: 96, h: 16 },
  { source: require('@/assets/gilding/day-gold-1.webp'), x: 274, y: 168, w: 116, h: 112 },
  { source: require('@/assets/gilding/day-gold-2.webp'), x: 302, y: 138, w: 88, h: 50 },
  { source: require('@/assets/gilding/day-gold-3.webp'), x: 282, y: 94, w: 108, h: 68 },
  { source: require('@/assets/gilding/day-gold-4.webp'), x: 280, y: 22, w: 110, h: 122 },
  { source: require('@/assets/gilding/day-gold-5.webp'), x: 254, y: 14, w: 136, h: 96 },
  { source: require('@/assets/gilding/day-gold-6.webp'), x: 248, y: 14, w: 82, h: 92 },
  { source: require('@/assets/gilding/day-gold-7.webp'), x: 216, y: 14, w: 64, h: 78 },
  { source: require('@/assets/gilding/day-gold-8.webp'), x: 188, y: 14, w: 44, h: 68 },
  { source: require('@/assets/gilding/day-gold-9.webp'), x: 158, y: 14, w: 42, h: 68 },
  { source: require('@/assets/gilding/day-gold-10.webp'), x: 110, y: 14, w: 66, h: 78 },
  { source: require('@/assets/gilding/day-gold-11.webp'), x: 60, y: 14, w: 82, h: 94 },
  { source: require('@/assets/gilding/day-gold-12.webp'), x: 0, y: 14, w: 136, h: 96 },
  { source: require('@/assets/gilding/day-gold-13.webp'), x: 0, y: 22, w: 110, h: 122 },
  { source: require('@/assets/gilding/day-gold-14.webp'), x: 0, y: 94, w: 108, h: 68 },
  { source: require('@/assets/gilding/day-gold-15.webp'), x: 0, y: 136, w: 88, h: 54 },
  { source: require('@/assets/gilding/day-gold-16.webp'), x: 0, y: 168, w: 100, h: 64 },
  { source: require('@/assets/gilding/day-gold-17.webp'), x: 0, y: 206, w: 116, h: 74 },
  { source: require('@/assets/gilding/day-gold-18.webp'), x: 100, y: 264, w: 96, h: 16 },
];
