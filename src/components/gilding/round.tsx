import { StyleSheet, View } from 'react-native';
import { gild } from '@/features/quran-reader/gilding';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { Stone } from './metal';

/** A round button of the theme's main colour: its fill and its icon's colour, a stone of enamel (drawn by `RoundFace` inside it). */
export const roundColors = (p: ReaderPalette) => ({ fill: 'transparent', ink: gild(p).onEnamel });
export function RoundFace({ size, palette: p }: { size: number; palette: ReaderPalette }) {
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}><Stone size={size} enamel={gild(p).enamel} /></View>;
}
