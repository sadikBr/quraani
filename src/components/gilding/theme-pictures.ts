import type { ImageProps } from 'expo-image';
import type { Metal } from '@/features/quran-reader/gilding';
import type { ReaderThemeId } from '@/features/quran-reader/theme';

/** Each theme as «اليوم» looks in it, small, in each metal: one picture, its corners cut round. Written by `gilding/source/theme_cards.py` in the `design-library` branch, to be run again when a theme's colours change. */
export const themePictures: Record<ReaderThemeId, Record<Metal, ImageProps['source']>> = {
  light: { gold: require('@/assets/gilding/theme-light-gold.webp'), silver: require('@/assets/gilding/theme-light-silver.webp'), copper: require('@/assets/gilding/theme-light-copper.webp') },
  blush: { gold: require('@/assets/gilding/theme-blush-gold.webp'), silver: require('@/assets/gilding/theme-blush-silver.webp'), copper: require('@/assets/gilding/theme-blush-copper.webp') },
  manuscript: { gold: require('@/assets/gilding/theme-manuscript-gold.webp'), silver: require('@/assets/gilding/theme-manuscript-silver.webp'), copper: require('@/assets/gilding/theme-manuscript-copper.webp') },
  jujube: { gold: require('@/assets/gilding/theme-jujube-gold.webp'), silver: require('@/assets/gilding/theme-jujube-silver.webp'), copper: require('@/assets/gilding/theme-jujube-copper.webp') },
  rose: { gold: require('@/assets/gilding/theme-rose-gold.webp'), silver: require('@/assets/gilding/theme-rose-silver.webp'), copper: require('@/assets/gilding/theme-rose-copper.webp') },
  cedar: { gold: require('@/assets/gilding/theme-cedar-gold.webp'), silver: require('@/assets/gilding/theme-cedar-silver.webp'), copper: require('@/assets/gilding/theme-cedar-copper.webp') },
  purple: { gold: require('@/assets/gilding/theme-purple-gold.webp'), silver: require('@/assets/gilding/theme-purple-silver.webp'), copper: require('@/assets/gilding/theme-purple-copper.webp') },
  sea: { gold: require('@/assets/gilding/theme-sea-gold.webp'), silver: require('@/assets/gilding/theme-sea-silver.webp'), copper: require('@/assets/gilding/theme-sea-copper.webp') },
  ivory: { gold: require('@/assets/gilding/theme-ivory-gold.webp'), silver: require('@/assets/gilding/theme-ivory-silver.webp'), copper: require('@/assets/gilding/theme-ivory-copper.webp') },
  dark: { gold: require('@/assets/gilding/theme-dark-gold.webp'), silver: require('@/assets/gilding/theme-dark-silver.webp'), copper: require('@/assets/gilding/theme-dark-copper.webp') },
  lapis: { gold: require('@/assets/gilding/theme-lapis-gold.webp'), silver: require('@/assets/gilding/theme-lapis-silver.webp'), copper: require('@/assets/gilding/theme-lapis-copper.webp') },
  garnet: { gold: require('@/assets/gilding/theme-garnet-gold.webp'), silver: require('@/assets/gilding/theme-garnet-silver.webp'), copper: require('@/assets/gilding/theme-garnet-copper.webp') },
  roseNight: { gold: require('@/assets/gilding/theme-roseNight-gold.webp'), silver: require('@/assets/gilding/theme-roseNight-silver.webp'), copper: require('@/assets/gilding/theme-roseNight-copper.webp') },
  emerald: { gold: require('@/assets/gilding/theme-emerald-gold.webp'), silver: require('@/assets/gilding/theme-emerald-silver.webp'), copper: require('@/assets/gilding/theme-emerald-copper.webp') },
  mauve: { gold: require('@/assets/gilding/theme-mauve-gold.webp'), silver: require('@/assets/gilding/theme-mauve-silver.webp'), copper: require('@/assets/gilding/theme-mauve-copper.webp') },
  turquoise: { gold: require('@/assets/gilding/theme-turquoise-gold.webp'), silver: require('@/assets/gilding/theme-turquoise-silver.webp'), copper: require('@/assets/gilding/theme-turquoise-copper.webp') },
  copper: { gold: require('@/assets/gilding/theme-copper-gold.webp'), silver: require('@/assets/gilding/theme-copper-silver.webp'), copper: require('@/assets/gilding/theme-copper-copper.webp') },
  silver: { gold: require('@/assets/gilding/theme-silver-gold.webp'), silver: require('@/assets/gilding/theme-silver-silver.webp'), copper: require('@/assets/gilding/theme-silver-copper.webp') },
};
