import { StyleSheet, View } from 'react-native';
import { gild } from '@/features/quran-reader/gilding';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { Stone } from './metal';

/** A round button of the theme's main colour: its fill and its icon's colour, a stone of enamel in the gilding design (drawn by `RoundFace` inside it). */
export const roundColors = (p: ReaderPalette) => p.gilding ? { fill: 'transparent', ink: '#FFFFFF' } : { fill: p.primary, ink: p.primaryForeground };
export function RoundFace({ size, palette: p }: { size: number; palette: ReaderPalette }) {
  if (!p.gilding) return null;
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}><Stone size={size} enamel={gild(p).enamel} /></View>;
}
