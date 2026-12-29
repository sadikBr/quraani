import type { ImageProps } from 'expo-image';

type Source = ImageProps['source'];
interface Board { pictures: { skin: Source; shade: Source; light: Source }; slices: readonly { source: Source; x: number; y: number; w: number; h: number }[] }
/** The goals' boards, one for each kind of goal, and the gold of each piece by piece from the right (see `GOAL`). Written by `gilding/source/export.py` in the `design-library` branch. */
export const goalBoards = {
  khatma: {
    pictures: { skin: require('@/assets/gilding/goal-khatma-skin.webp'), shade: require('@/assets/gilding/goal-khatma-shade.webp'), light: require('@/assets/gilding/goal-khatma-light.webp') },
    slices: [
      { source: require('@/assets/gilding/goal-khatma-gold-0.webp'), x: 350, y: 14, w: 40, h: 282 },
      { source: require('@/assets/gilding/goal-khatma-gold-1.webp'), x: 306, y: 14, w: 70, h: 282 },
      { source: require('@/assets/gilding/goal-khatma-gold-2.webp'), x: 284, y: 14, w: 46, h: 282 },
      { source: require('@/assets/gilding/goal-khatma-gold-3.webp'), x: 250, y: 14, w: 50, h: 282 },
      { source: require('@/assets/gilding/goal-khatma-gold-4.webp'), x: 222, y: 14, w: 38, h: 282 },
      { source: require('@/assets/gilding/goal-khatma-gold-5.webp'), x: 194, y: 14, w: 34, h: 282 },
      { source: require('@/assets/gilding/goal-khatma-gold-6.webp'), x: 162, y: 14, w: 36, h: 282 },
      { source: require('@/assets/gilding/goal-khatma-gold-7.webp'), x: 130, y: 14, w: 38, h: 282 },
      { source: require('@/assets/gilding/goal-khatma-gold-8.webp'), x: 90, y: 14, w: 50, h: 282 },
      { source: require('@/assets/gilding/goal-khatma-gold-9.webp'), x: 60, y: 14, w: 46, h: 282 },
      { source: require('@/assets/gilding/goal-khatma-gold-10.webp'), x: 14, y: 14, w: 70, h: 282 },
      { source: require('@/assets/gilding/goal-khatma-gold-11.webp'), x: 0, y: 14, w: 40, h: 282 },
    ],
  },
  revision: {
    pictures: { skin: require('@/assets/gilding/goal-revision-skin.webp'), shade: require('@/assets/gilding/goal-revision-shade.webp'), light: require('@/assets/gilding/goal-revision-light.webp') },
    slices: [
      { source: require('@/assets/gilding/goal-revision-gold-0.webp'), x: 342, y: 14, w: 48, h: 282 },
      { source: require('@/assets/gilding/goal-revision-gold-1.webp'), x: 312, y: 14, w: 48, h: 282 },
      { source: require('@/assets/gilding/goal-revision-gold-2.webp'), x: 282, y: 14, w: 48, h: 282 },
      { source: require('@/assets/gilding/goal-revision-gold-3.webp'), x: 254, y: 14, w: 48, h: 282 },
      { source: require('@/assets/gilding/goal-revision-gold-4.webp'), x: 222, y: 14, w: 40, h: 282 },
      { source: require('@/assets/gilding/goal-revision-gold-5.webp'), x: 194, y: 14, w: 36, h: 282 },
      { source: require('@/assets/gilding/goal-revision-gold-6.webp'), x: 160, y: 14, w: 46, h: 282 },
      { source: require('@/assets/gilding/goal-revision-gold-7.webp'), x: 128, y: 14, w: 40, h: 282 },
      { source: require('@/assets/gilding/goal-revision-gold-8.webp'), x: 88, y: 14, w: 48, h: 282 },
      { source: require('@/assets/gilding/goal-revision-gold-9.webp'), x: 60, y: 14, w: 48, h: 282 },
      { source: require('@/assets/gilding/goal-revision-gold-10.webp'), x: 30, y: 14, w: 48, h: 282 },
      { source: require('@/assets/gilding/goal-revision-gold-11.webp'), x: 0, y: 14, w: 48, h: 282 },
    ],
  },
  memorization: {
    pictures: { skin: require('@/assets/gilding/goal-memorization-skin.webp'), shade: require('@/assets/gilding/goal-memorization-shade.webp'), light: require('@/assets/gilding/goal-memorization-light.webp') },
    slices: [
      { source: require('@/assets/gilding/goal-memorization-gold-0.webp'), x: 338, y: 14, w: 52, h: 282 },
      { source: require('@/assets/gilding/goal-memorization-gold-1.webp'), x: 300, y: 14, w: 70, h: 282 },
      { source: require('@/assets/gilding/goal-memorization-gold-2.webp'), x: 276, y: 14, w: 58, h: 282 },
      { source: require('@/assets/gilding/goal-memorization-gold-3.webp'), x: 244, y: 14, w: 56, h: 282 },
      { source: require('@/assets/gilding/goal-memorization-gold-4.webp'), x: 226, y: 14, w: 34, h: 282 },
      { source: require('@/assets/gilding/goal-memorization-gold-5.webp'), x: 194, y: 14, w: 46, h: 282 },
      { source: require('@/assets/gilding/goal-memorization-gold-6.webp'), x: 150, y: 14, w: 50, h: 282 },
      { source: require('@/assets/gilding/goal-memorization-gold-7.webp'), x: 130, y: 14, w: 34, h: 282 },
      { source: require('@/assets/gilding/goal-memorization-gold-8.webp'), x: 90, y: 14, w: 56, h: 282 },
      { source: require('@/assets/gilding/goal-memorization-gold-9.webp'), x: 56, y: 14, w: 58, h: 282 },
      { source: require('@/assets/gilding/goal-memorization-gold-10.webp'), x: 20, y: 14, w: 70, h: 282 },
      { source: require('@/assets/gilding/goal-memorization-gold-11.webp'), x: 0, y: 14, w: 52, h: 282 },
    ],
  },
  surah: {
    pictures: { skin: require('@/assets/gilding/goal-surah-skin.webp'), shade: require('@/assets/gilding/goal-surah-shade.webp'), light: require('@/assets/gilding/goal-surah-light.webp') },
    slices: [
      { source: require('@/assets/gilding/goal-surah-gold-0.webp'), x: 346, y: 14, w: 44, h: 282 },
      { source: require('@/assets/gilding/goal-surah-gold-1.webp'), x: 312, y: 14, w: 54, h: 282 },
      { source: require('@/assets/gilding/goal-surah-gold-2.webp'), x: 280, y: 14, w: 52, h: 282 },
      { source: require('@/assets/gilding/goal-surah-gold-3.webp'), x: 246, y: 14, w: 52, h: 282 },
      { source: require('@/assets/gilding/goal-surah-gold-4.webp'), x: 212, y: 14, w: 52, h: 282 },
      { source: require('@/assets/gilding/goal-surah-gold-5.webp'), x: 178, y: 14, w: 52, h: 282 },
      { source: require('@/assets/gilding/goal-surah-gold-6.webp'), x: 160, y: 14, w: 52, h: 282 },
      { source: require('@/assets/gilding/goal-surah-gold-7.webp'), x: 126, y: 14, w: 52, h: 282 },
      { source: require('@/assets/gilding/goal-surah-gold-8.webp'), x: 92, y: 14, w: 52, h: 282 },
      { source: require('@/assets/gilding/goal-surah-gold-9.webp'), x: 58, y: 14, w: 52, h: 282 },
      { source: require('@/assets/gilding/goal-surah-gold-10.webp'), x: 24, y: 14, w: 52, h: 282 },
      { source: require('@/assets/gilding/goal-surah-gold-11.webp'), x: 0, y: 14, w: 50, h: 282 },
    ],
  },
} satisfies Record<string, Board>;
