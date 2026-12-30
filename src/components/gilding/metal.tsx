import { useId, useState, type ReactNode } from 'react';
import { StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { mixColor } from '@/features/quran-reader/colors';
import { METALS, type Material } from '@/features/quran-reader/gilding';
import { useMetal } from './context';

/**
 * What is pressed or chosen in the gilding design, drawn at any size: the enamel clasp of a
 * binding, a round stone, a plate of gold leaf. Light falls from the upper left on all of them,
 * as in the pictures of the pieces.
 */

/** Ink on gold leaf, and on the other metals. */
export const ON_GOLD = '#2B1A08';

export const useSvgId = () => useId().replace(/[^\w-]/g, '');
const stops = (list: readonly (readonly [string, string])[]) => list.map(([offset, color]) => <Stop key={offset} offset={offset} stopColor={color} />);
/** The metal as light runs over a rounded edge, from the top. */
export const RimGradient = ({ id }: { id: string }) => <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">{stops(METALS[useMetal()].rim)}</LinearGradient>;

export function useSize() {
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    if (!size || Math.abs(size.width - width) > 0.5 || Math.abs(size.height - height) > 0.5) setSize({ width, height });
  };
  return { size, onLayout };
}

/** The outline of the clasp: a band whose ends narrow to a point in a soft double curve. */
export function claspPath(w: number, h: number, inset = 0, tip = claspTip(w, h)) {
  const x0 = inset * 1.7, x1 = w - inset * 1.7, y0 = inset, y1 = h - inset, m = h / 2, e = tip, s = (m - y0) * 0.42;
  return `M ${x0} ${m} C ${x0 + e * 0.42} ${m - s * 0.35} ${x0 + e * 0.52} ${y0} ${x0 + e} ${y0} H ${x1 - e} C ${x1 - e * 0.52} ${y0} ${x1 - e * 0.42} ${m - s * 0.35} ${x1} ${m} C ${x1 - e * 0.42} ${m + s * 0.35} ${x1 - e * 0.52} ${y1} ${x1 - e} ${y1} H ${x0 + e} C ${x0 + e * 0.52} ${y1} ${x0 + e * 0.42} ${m + s * 0.35} ${x0} ${m} Z`;
}
export const claspTip = (w: number, h: number) => Math.min(h * 0.62, w * 0.17);

/** The enamel clasp behind a button's words: translucent, ground flat, in a gold setting. */
export function Clasp({ enamel, style }: { enamel: Material; style?: StyleProp<ViewStyle> }) {
  const id = useSvgId(), metal = useMetal();
  const { size, onLayout } = useSize();
  const rim = size && size.height > 44 ? 2.6 : 2;
  return <View pointerEvents="none" aria-hidden onLayout={onLayout} style={[StyleSheet.absoluteFill, style]}>
    {!size ? <View style={[StyleSheet.absoluteFill, { marginHorizontal: 14, borderRadius: 10, backgroundColor: enamel.base }]} /> : <Svg width={size.width} height={size.height + 6} style={{ position: 'absolute', left: 0, top: 0 }}>
      <Defs>
        <RimGradient id={`rim${id}`} />
        <LinearGradient id={`glass${id}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={mixColor(enamel.base, enamel.light, 0.2)} /><Stop offset="0.45" stopColor={enamel.base} /><Stop offset="1" stopColor={mixColor(enamel.base, enamel.dark, 0.36)} />
        </LinearGradient>
      </Defs>
      {[4.5, 3, 1.6].map((y, i) => <Path key={y} d={claspPath(size.width, size.height)} transform={`translate(0 ${y})`} fill="#000000" fillOpacity={0.1 + i * 0.05} />)}
      <Path d={claspPath(size.width, size.height)} fill={`url(#rim${id})`} />
      <Path d={claspPath(size.width, size.height, rim)} fill={mixColor(enamel.base, enamel.dark, 0.72)} />
      <Path d={claspPath(size.width, size.height, rim + 0.9)} fill={`url(#glass${id})`} />
      <Path d={claspPath(size.width, size.height, rim * 0.42)} fill="none" stroke={METALS[metal].glint} strokeOpacity={0.5} strokeWidth={0.6} />
    </Svg>}
  </View>;
}

/** A round stone of enamel in a gold setting, for a button that is only an icon. */
export function Stone({ size, enamel, children, style }: { size: number; enamel: Material; children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  const id = useSvgId(), c = size / 2, rim = size > 50 ? 2.8 : 2.2;
  return <View style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }, style]}>
    <Svg width={size} height={size + 5} style={{ position: 'absolute', left: 0, top: 0 }} aria-hidden>
      <Defs>
        <RimGradient id={`rim${id}`} />
        <RadialGradient id={`glass${id}`} cx="0.38" cy="0.3" r="0.85">
          <Stop offset="0" stopColor={mixColor(enamel.base, enamel.light, 0.26)} /><Stop offset="0.5" stopColor={enamel.base} /><Stop offset="1" stopColor={mixColor(enamel.base, enamel.dark, 0.45)} />
        </RadialGradient>
      </Defs>
      {[4, 2.5, 1.2].map((y, i) => <Circle key={y} cx={c} cy={c + y} r={c - 1} fill="#000000" fillOpacity={0.1 + i * 0.05} />)}
      <Circle cx={c} cy={c} r={c - 0.5} fill={`url(#rim${id})`} />
      <Circle cx={c} cy={c} r={c - rim} fill={mixColor(enamel.base, enamel.dark, 0.72)} />
      <Circle cx={c} cy={c} r={c - rim - 0.9} fill={`url(#glass${id})`} />
    </Svg>
    {children}
  </View>;
}

/** A long groove with round ends in a gold setting, its floor in the shadow of its upper edge. */
export function Channel({ width: w, height: h, rim, ground }: { width: number; height: number; rim: number; ground: Material }) {
  const id = useSvgId(), floor = (inset: number) => ({ x: inset, y: inset, width: w - inset * 2, height: h - inset * 2, rx: h / 2 - inset });
  return <Svg width={w} height={h + 2} aria-hidden>
    <Defs>
      <RimGradient id={`rim${id}`} />
      <LinearGradient id={`floor${id}`} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor={mixColor(ground.base, '#000000', 0.62)} /><Stop offset="0.45" stopColor={mixColor(ground.base, '#000000', 0.36)} /><Stop offset="1" stopColor={mixColor(ground.base, '#000000', 0.2)} />
      </LinearGradient>
    </Defs>
    <Rect x={0.5} y={1.6} width={w - 1} height={h} rx={h / 2} fill="#000000" fillOpacity={0.18} />
    <Rect {...floor(0)} fill={`url(#rim${id})`} />
    <Rect {...floor(rim)} fill={mixColor(ground.base, '#000000', 0.75)} />
    <Rect {...floor(rim + 0.7)} fill={`url(#floor${id})`} />
  </Svg>;
}

/** A rod of polished gold with round ends, the light along its upper side. */
export function GoldBar({ width: w, height: h }: { width: number; height: number }) {
  const id = useSvgId(), metal = useMetal(), { dome, rim, glint } = METALS[metal], r = h / 2;
  return <Svg width={w} height={h} aria-hidden>
    <Defs>
      <LinearGradient id={`rod${id}`} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor={rim[1][1]} /><Stop offset="0.3" stopColor={dome[0][1]} /><Stop offset="0.52" stopColor={dome[1][1]} /><Stop offset="1" stopColor={rim[2][1]} />
      </LinearGradient>
    </Defs>
    <Rect x={0} y={0} width={w} height={h} rx={r} fill={`url(#rod${id})`} />
    {w > h * 1.6 && <Rect x={r} y={h * 0.2} width={w - h} height={h * 0.13} rx={h * 0.065} fill={glint} fillOpacity={0.85} />}
  </Svg>;
}

/** A plate of gold leaf behind what is chosen, an incised line just inside its edge. */
export function Plate({ radius = 7, line = true, style }: { radius?: number; line?: boolean; style?: StyleProp<ViewStyle> }) {
  const id = useSvgId(), metal = useMetal();
  const { size, onLayout } = useSize();
  return <View pointerEvents="none" aria-hidden onLayout={onLayout} style={[StyleSheet.absoluteFill, style]}>
    {!size ? <View style={[StyleSheet.absoluteFill, { borderRadius: radius, backgroundColor: METALS[metal].flat }]} /> : <Svg width={size.width} height={size.height + 3} style={{ position: 'absolute', left: 0, top: 0 }}>
      <Defs>
        <RimGradient id={`rim${id}`} />
        <LinearGradient id={`leaf${id}`} x1="0" y1="0" x2="0.35" y2="1">{stops(METALS[metal].plate)}</LinearGradient>
      </Defs>
      <Rect x={0.5} y={2.2} width={size.width - 1} height={size.height - 1} rx={radius} fill="#000000" fillOpacity={0.28} />
      <Rect x={0.5} y={0.5} width={size.width - 1} height={size.height - 1} rx={radius} fill={`url(#rim${id})`} />
      <Rect x={1.6} y={1.6} width={size.width - 3.2} height={size.height - 3.2} rx={Math.max(0, radius - 1.2)} fill={`url(#leaf${id})`} />
      {line && size.height > 26 && <Rect x={4} y={4} width={size.width - 8} height={size.height - 8} rx={Math.max(0, radius - 3)} fill="none" stroke={METALS[metal].line} strokeOpacity={0.55} strokeWidth={0.8} />}
    </Svg>}
  </View>;
}

/** A gilded knob, as the head of a pin. */
export function Knob({ size }: { size: number }) {
  const id = useSvgId(), metal = useMetal(), c = size / 2;
  return <Svg width={size} height={size} aria-hidden>
    <Defs><RimGradient id={`rim${id}`} /><RadialGradient id={`dome${id}`} cx="0.36" cy="0.28" r="0.8">{stops(METALS[metal].dome)}</RadialGradient></Defs>
    <Circle cx={c} cy={c} r={c - 0.5} fill={`url(#rim${id})`} />
    <Circle cx={c} cy={c} r={c - 1.8} fill={`url(#dome${id})`} />
    <Circle cx={c} cy={c} r={c * 0.55} fill="none" stroke={METALS[metal].line} strokeOpacity={0.5} strokeWidth={0.8} />
  </Svg>;
}

/** A fine double line of gold inside the edge of a binding's board. */
export function Fillet({ w, h, radius = 6, inset = 5, color, soft = false }: { w: number; h: number; radius?: number; inset?: number; color: string; soft?: boolean }) {
  return <G fill="none" stroke={color} strokeOpacity={soft ? 0.5 : 0.95}>
    <Rect x={inset} y={inset} width={w - inset * 2} height={h - inset * 2} rx={Math.max(1, radius - inset * 0.5)} strokeWidth={1.3} />
    <Rect x={inset + 3.4} y={inset + 3.4} width={w - inset * 2 - 6.8} height={h - inset * 2 - 6.8} rx={Math.max(1, radius - inset * 0.8)} strokeWidth={0.6} />
  </G>;
}
