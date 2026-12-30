import { OnSurface } from './surface';
import { type ReactNode } from 'react';
import { type StyleProp, type ViewStyle } from 'react-native';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { LeafPanel } from '@/components/gilding/boards';

/**
 * A panel under a wide pointed arch, as a window of the Maghrib: the page's main figure sits in
 * it (the day's prayers seen as the sun's path, a dhikr being said). The outline is drawn to the
 * size the content takes; a line of gold runs just inside it, and the top of the arch is washed
 * with `sky` (the theme's primary by default) fading down.
 */
export function ArchPanel({ palette: p, tone, style, contentStyle, children }: {
  palette: ReaderPalette; rise?: number; sky?: string | null; tone?: string; style?: StyleProp<ViewStyle>; contentStyle?: StyleProp<ViewStyle>; children: ReactNode;
}) {
  return <LeafPanel palette={p} tone={tone} style={style} contentStyle={contentStyle}><OnSurface>{children}</OnSurface></LeafPanel>;
}
