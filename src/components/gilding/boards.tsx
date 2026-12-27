import type { ReactNode } from 'react';
import { StyleSheet, View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Rect } from 'react-native-svg';
import { gild } from '@/features/quran-reader/gilding';
import { isDarkColor, withAlpha } from '@/features/quran-reader/colors';
import { readerElevation, readerLayout } from '@/features/quran-reader/design';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { GroundProvider } from './context';
import { claspPath, Fillet, RimGradient, useSize, useSvgId } from './metal';
import { Leather, Picture, Stamp } from './pieces';
import { pictures } from './pictures';

/** A small board of the binding: leather with a gold fillet, and the ring of twelve where its figure sits. The gilding design's counterpart of `ArchTile`. */
export function BoardTile({ w, h, palette: p, focus, medallion, cartouche }: { w: number; h: number; palette: ReaderPalette; focus?: number; medallion?: number; cartouche?: { width: number; height: number } }) {
  const id = useSvgId(), { foil, leather } = gild(p);
  const small = w < 80, frame = cartouche && { height: cartouche.height, width: Math.min(cartouche.width, w - 28) }, radius = small ? 4 : 7, ring = medallion ? Math.min(medallion * 2.65, w - 30) : 0;
  return <View aria-hidden style={[{ width: w, height: h, borderRadius: radius, direction: 'ltr' }, readerElevation(2, p)]}>
    <Leather palette={p} style={{ borderRadius: radius }} />
    <Svg width={w} height={h} style={{ position: 'absolute', left: 0, top: 0 }}>
      <Rect x={0.5} y={0.5} width={w - 1} height={h - 1} rx={radius} fill="none" stroke={leather.light} strokeOpacity={0.16} strokeWidth={1} />
      <Fillet w={w} h={h} radius={radius} inset={small ? 3 : w < 140 ? 5 : 6} color={foil} />
      {frame && focus !== undefined && <Path d={claspPath(frame.width, frame.height)} transform={`translate(${(w - frame.width) / 2} ${focus - frame.height / 2})`} fill="none" stroke={`url(#rim${id})`} strokeWidth={1.6} />}
      {cartouche && <RimGradient id={`rim${id}`} />}
    </Svg>
    {ring > 0 && focus !== undefined && <View style={{ position: 'absolute', left: (w - ring) / 2, top: focus - ring / 2 }}><Stamp name="ring" on size={ring} palette={p} base={leather.base} /></View>}
  </View>;
}

/** A leaf of the book: what the page has to show, in a gold fillet with a flower at each corner. The counterpart of `ArchPanel`. */
export function LeafPanel({ palette: p, tone, style, contentStyle, children }: { palette: ReaderPalette; tone?: string; style?: StyleProp<ViewStyle>; contentStyle?: StyleProp<ViewStyle>; children: ReactNode }) {
  const { size, onLayout } = useSize();
  const color = tone ?? (isDarkColor(p.background) ? '#C99C47' : '#A87632');
  const at = 7, flower = 20;
  return <View onLayout={onLayout} style={[{ borderRadius: 8, backgroundColor: p.card }, readerElevation(1, p), style]}>
    {size && <View pointerEvents="none" aria-hidden style={[StyleSheet.absoluteFill, { direction: 'ltr' }]}>
      <Svg width={size.width} height={size.height} style={{ position: 'absolute', left: 0, top: 0 }}><Fillet w={size.width} h={size.height} radius={6} inset={9} color={color} /></Svg>
      {[[at, at], [size.width - at - flower, at], [at, size.height - at - flower], [size.width - at - flower, size.height - at - flower]].map(([left, top], i) => <View key={i} style={{ position: 'absolute', left: left - 3.5, top: top - 3.5, width: flower, height: flower, borderRadius: flower / 2, backgroundColor: p.card }}>
        <Picture source={pictures.flower} />
      </View>)}
    </View>}
    <View style={[{ paddingTop: 26, paddingHorizontal: 24, paddingBottom: 26 }, contentStyle, { paddingTop: 28, paddingBottom: 28, paddingHorizontal: 26 }]}>{children}</View>
  </View>;
}

/**
 * The head of a page: a strip of leather across the whole width, up under the status bar, closed
 * by a line of gold. It draws behind the bar it is placed in.
 */
export function LeatherHead({ palette: p, gutter = 0 }: { palette: ReaderPalette; /** How far the bar stands in from the page's edges. */ gutter?: number }) {
  const { width } = useWindowDimensions(), { top } = useSafeAreaInsets();
  const side = Math.max(0, (width - readerLayout.maxWidth) / 2) + gutter;
  return <View pointerEvents="none" aria-hidden style={{ position: 'absolute', top: -top, bottom: 0, left: -side, right: -side }}>
    <Leather palette={p} />
    <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 5 }}>
      <View style={{ height: 1.6, backgroundColor: withAlpha(gild(p).foil, 0.95) }} /><View style={{ height: 0.8, marginTop: 1.6, backgroundColor: withAlpha(gild(p).foil, 0.6) }} />
    </View>
  </View>;
}
/** A band of leather the width of the page between two edges of gold, for what belongs together. What is on it is coloured for leather. */
export function LeatherPanel({ palette: p, flush = false, fill = false, style, children }: { palette: ReaderPalette; /** It goes on down to the foot of the page, without an edge there. */ fill?: boolean; /** It goes on from the head's leather, whose gold is then its upper edge. */ flush?: boolean; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const { foil } = gild(p), thick = { height: 1.6, backgroundColor: withAlpha(foil, 0.95) }, thin = { height: 0.8, backgroundColor: withAlpha(foil, 0.6) };
  return <View style={fill && { flexGrow: 1 }}>
    <Leather palette={p} />
    {!flush && <View aria-hidden style={{ gap: 1.6 }}><View style={thick} /><View style={thin} /></View>}
    <OnLeather><View style={[{ width: '100%', maxWidth: readerLayout.maxWidth, alignSelf: 'center', paddingHorizontal: 18, paddingVertical: 20 }, style]}>{children}</View></OnLeather>
    {!fill && <View aria-hidden style={{ gap: 1.6 }}><View style={thin} /><View style={thick} /></View>}
  </View>;
}
export const OnLeather = ({ children }: { children: ReactNode }) => <GroundProvider value="leather">{children}</GroundProvider>;
export const OnWalnut = ({ children }: { children: ReactNode }) => <GroundProvider value="walnut">{children}</GroundProvider>;
