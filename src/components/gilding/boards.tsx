import type { ReactNode } from 'react';
import { ArabicText as Text } from '@/components/arabic-text';
import { Pressable, StyleSheet, View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Rect } from 'react-native-svg';
import { gild } from '@/features/quran-reader/gilding';
import { isDarkColor, withAlpha } from '@/features/quran-reader/colors';
import { readerElevation, readerLayout } from '@/features/quran-reader/design';
import { ReaderIcon, type ReaderIconName } from '@/features/quran-reader/components/ui/reader-icon';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { GroundProvider } from './context';
import { Clasp, claspPath, Fillet, RimGradient, useSize, useSvgId } from './metal';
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
export function LeafPanel({ palette: p, tone, bare = false, style, contentStyle, children }: { palette: ReaderPalette; tone?: string; /** Drawn on the page itself, as a page of the mushaf is framed. */ bare?: boolean; style?: StyleProp<ViewStyle>; contentStyle?: StyleProp<ViewStyle>; children: ReactNode }) {
  const { size, onLayout } = useSize();
  const color = tone ?? (gild(p).metal === 'gold' ? isDarkColor(p.background) ? '#C99C47' : '#A87632' : withAlpha(p.ornament, 0.75)), ground = bare ? p.background : p.card;
  const at = 7, flower = 20;
  return <View onLayout={onLayout} style={[{ borderRadius: 8, backgroundColor: ground }, !bare && readerElevation(1, p), style]}>
    {size && <View pointerEvents="none" aria-hidden style={[StyleSheet.absoluteFill, { direction: 'ltr' }]}>
      <Svg width={size.width} height={size.height} style={{ position: 'absolute', left: 0, top: 0 }}><Fillet w={size.width} h={size.height} radius={6} inset={9} color={color} /></Svg>
      {[[at, at], [size.width - at - flower, at], [at, size.height - at - flower], [size.width - at - flower, size.height - at - flower]].map(([left, top], i) => <View key={i} style={{ position: 'absolute', left: left - 3.5, top: top - 3.5, width: flower, height: flower, borderRadius: flower / 2, backgroundColor: ground }}>
        <Picture source={pictures.flower} />
      </View>)}
    </View>}
    <View style={[{ paddingTop: 26, paddingHorizontal: 24, paddingBottom: 26 }, contentStyle, { paddingTop: 28, paddingBottom: 28, paddingHorizontal: 26 }]}>{children}</View>
  </View>;
}

/** A board of tooled leather with what a page has to say on it, and hanging from its foot the clasp that does something about it, if any (`action`: a `ClaspButton`, or its words only when the board itself is pressed). */
export function LeatherBoard({ palette: p, action, children }: { palette: ReaderPalette; action?: ReactNode; children: ReactNode }) {
  const { size, onLayout } = useSize(), { foil } = gild(p);
  return <View style={{ alignItems: 'center' }}>
    <View onLayout={onLayout} style={[{ alignSelf: 'stretch', borderRadius: 8 }, readerElevation(2, p)]}>
      <Leather palette={p} style={{ borderRadius: 8 }} />
      {size && <Svg aria-hidden width={size.width} height={size.height} style={{ position: 'absolute', left: 0, top: 0 }}><Fillet w={size.width} h={size.height} radius={8} inset={7} color={foil} /></Svg>}
      <View style={{ alignItems: 'center', paddingTop: 24, paddingHorizontal: 24, paddingBottom: action ? 42 : 26 }}><OnLeather>{children}</OnLeather></View>
    </View>
    {action && <View style={{ marginTop: -26 }}>{action}</View>}
  </View>;
}
/** A clasp to press, for `LeatherBoard`. */
export function ClaspButton({ label, icon, compact, disabled = false, onPress, palette }: { label: string; icon?: ReaderIconName; /** No wider than its words, where it has others beside it. */ compact?: boolean; disabled?: boolean; onPress: () => void; palette: ReaderPalette }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={({ pressed }) => ({ opacity: disabled ? 0.6 : pressed ? 0.85 : 1 })}><ClaspLabel icon={icon} compact={compact} palette={palette}>{label}</ClaspLabel></Pressable>;
}
/** What a board of leather says: a title in gold and a line or two under it. */
export function BoardWords({ title, detail, palette: p }: { title: string; detail?: string; palette: ReaderPalette }) {
  const { foil, hideMuted } = gild(p);
  return <>
    <Text accessibilityRole="header" style={{ color: foil, fontSize: 24, lineHeight: 40, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{title}</Text>
    {!!detail && <Text accessibilityLiveRegion="polite" style={{ color: hideMuted, fontSize: 14, lineHeight: 23, textAlign: 'center' }}>{detail}</Text>}
  </>;
}
/** The words on a clasp. */
export function ClaspLabel({ children, icon, compact = false, palette: p }: { children: string; icon?: ReaderIconName; compact?: boolean; palette: ReaderPalette }) {
  return <View style={{ minWidth: compact ? 0 : 200, minHeight: 50, paddingHorizontal: compact ? 30 : 40, flexDirection: 'row', gap: 9, alignItems: 'center', justifyContent: 'center' }}>
    <Clasp enamel={gild(p).enamel} />
    {icon && <ReaderIcon name={icon} color="#FFFFFF" size={18} />}
    <Text style={{ color: '#FFFFFF', fontSize: 17, lineHeight: 26, fontWeight: '600' }}>{children}</Text>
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
/** Something to do that is not the main thing, on the leather: its icon over a word. */
export function LeatherTool({ icon, children, label, disabled = false, onPress, palette: p }: { icon: ReaderIconName; children: string; label?: string; disabled?: boolean; onPress: () => void; palette: ReaderPalette }) {
  const { foil, hide } = gild(p);
  return <Pressable accessibilityRole="button" accessibilityLabel={label ?? children} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => ({ minWidth: 58, minHeight: 54, alignItems: 'center', justifyContent: 'center', gap: 3, opacity: disabled ? 0.35 : pressed ? 0.6 : 1 })}>
    <ReaderIcon name={icon} color={foil} size={22} />
    <Text numberOfLines={1} style={{ color: hide, fontSize: 13.5, lineHeight: 20, fontWeight: '600', textAlign: 'center' }}>{children}</Text>
  </Pressable>;
}
/** More of the leather that heads a page, right under its bar and as wide as it, closed by a line of gold: what the page is set to. */
export function LeatherBand({ palette: p, style, children }: { palette: ReaderPalette; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  return <View>
    <Leather palette={p} />
    <View style={[{ width: '100%', maxWidth: readerLayout.maxWidth, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 14, paddingBottom: 16 }, style]}><OnLeather>{children}</OnLeather></View>
    <GoldEdge palette={p} />
  </View>;
}
export const OnLeather = ({ children }: { children: ReactNode }) => <GroundProvider value="leather">{children}</GroundProvider>;
export const OnWalnut = ({ children }: { children: ReactNode }) => <GroundProvider value="walnut">{children}</GroundProvider>;
/** The line of gold that closes a piece of leather. */
export const GoldEdge = ({ palette: p }: { palette: ReaderPalette }) => <View aria-hidden style={{ height: 5 }}><View style={{ height: 1.6, backgroundColor: withAlpha(gild(p).foil, 0.95) }} /><View style={{ height: 0.8, marginTop: 1.6, backgroundColor: withAlpha(gild(p).foil, 0.6) }} /></View>;
