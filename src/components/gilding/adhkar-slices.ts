import type { ImageProps } from 'expo-image';

type Piece = { source: ImageProps['source']; x: number; y: number; w: number; h: number };
/**
 * The adhkar's medallion (see `SHAMSA`): the cord round its window, gold from the first, and the gold of
 * its rays in twenty-four parts, from the top toward the right. Written by `gilding/source/export.py`
 * in the `design-library` branch.
 */
export const adhkarCord: Piece = { source: require('@/assets/gilding/adhkar-fixed.webp'), x: 86, y: 86, w: 210, h: 210 };
export const adhkarSlices: readonly Piece[] = [
  { source: require('@/assets/gilding/adhkar-gold-0.webp'), x: 190, y: 26, w: 44, h: 66 },
  { source: require('@/assets/gilding/adhkar-gold-1.webp'), x: 216, y: 36, w: 56, h: 66 },
  { source: require('@/assets/gilding/adhkar-gold-2.webp'), x: 242, y: 54, w: 62, h: 64 },
  { source: require('@/assets/gilding/adhkar-gold-3.webp'), x: 262, y: 78, w: 66, h: 62 },
  { source: require('@/assets/gilding/adhkar-gold-4.webp'), x: 280, y: 110, w: 66, h: 56 },
  { source: require('@/assets/gilding/adhkar-gold-5.webp'), x: 290, y: 148, w: 66, h: 44 },
  { source: require('@/assets/gilding/adhkar-gold-6.webp'), x: 290, y: 190, w: 66, h: 44 },
  { source: require('@/assets/gilding/adhkar-gold-7.webp'), x: 280, y: 216, w: 66, h: 56 },
  { source: require('@/assets/gilding/adhkar-gold-8.webp'), x: 264, y: 242, w: 64, h: 62 },
  { source: require('@/assets/gilding/adhkar-gold-9.webp'), x: 242, y: 262, w: 62, h: 66 },
  { source: require('@/assets/gilding/adhkar-gold-10.webp'), x: 216, y: 280, w: 56, h: 66 },
  { source: require('@/assets/gilding/adhkar-gold-11.webp'), x: 190, y: 290, w: 44, h: 66 },
  { source: require('@/assets/gilding/adhkar-gold-12.webp'), x: 148, y: 290, w: 44, h: 66 },
  { source: require('@/assets/gilding/adhkar-gold-13.webp'), x: 110, y: 280, w: 56, h: 66 },
  { source: require('@/assets/gilding/adhkar-gold-14.webp'), x: 78, y: 264, w: 62, h: 64 },
  { source: require('@/assets/gilding/adhkar-gold-15.webp'), x: 54, y: 242, w: 66, h: 62 },
  { source: require('@/assets/gilding/adhkar-gold-16.webp'), x: 36, y: 216, w: 66, h: 56 },
  { source: require('@/assets/gilding/adhkar-gold-17.webp'), x: 26, y: 190, w: 66, h: 44 },
  { source: require('@/assets/gilding/adhkar-gold-18.webp'), x: 26, y: 148, w: 66, h: 44 },
  { source: require('@/assets/gilding/adhkar-gold-19.webp'), x: 36, y: 110, w: 66, h: 56 },
  { source: require('@/assets/gilding/adhkar-gold-20.webp'), x: 54, y: 78, w: 64, h: 62 },
  { source: require('@/assets/gilding/adhkar-gold-21.webp'), x: 78, y: 54, w: 62, h: 66 },
  { source: require('@/assets/gilding/adhkar-gold-22.webp'), x: 110, y: 36, w: 56, h: 66 },
  { source: require('@/assets/gilding/adhkar-gold-23.webp'), x: 148, y: 26, w: 44, h: 66 },
];
