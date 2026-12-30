import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { ArabicText as Text } from '@/components/arabic-text';
import { Stone, useSize, useSvgId } from '@/components/gilding/metal';
import { useMetal } from '@/components/gilding/context';
import { formatNumber } from '@/i18n';
import { mixColor } from '../../colors';
import { METALS, type Metal } from '../../gilding';
import type { ReaderPalette } from '../../theme';
import { RailControl } from './rail-control';

const STONE = 30, TRACK = 18, RIM = 1.6;
/** A colour as a stone, with the light on it and its own shade. */
export const stoneOf = (color: string) => ({ base: color, dark: mixColor(color, '#000000', 0.7), light: '#FFFFFF' });

/** A rail a colour is picked along: the colours it goes through, from the right, in a setting of metal, and on it a stone in the one picked. */
export function ColourRail({ label, value, steps, colours, color, onChange, palette: p }: { label: string; value: number; steps: number; /** Each colour along it, with where it is (0 to 1). */ colours: readonly (readonly [number, string])[]; color: string; onChange: (value: number) => void; palette: ReaderPalette }) {
  const { size, onLayout } = useSize(), width = size?.width ?? 0, metal = useMetal();
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
    <Text aria-hidden accessibilityElementsHidden importantForAccessibility="no" style={{ width: 44, color: p.mutedForeground, fontSize: 14, lineHeight: 22, fontWeight: '600' }}>{label}</Text>
    <View onLayout={onLayout} style={{ flex: 1, height: 44, justifyContent: 'center' }}>
      {width > 0 && <View pointerEvents="none" aria-hidden style={[StyleSheet.absoluteFill, { direction: 'ltr' }]}>
        <View style={{ position: 'absolute', left: 0, top: (44 - TRACK) / 2 }}><Track width={width} colours={colours.map(([at, k]) => `${at}:${k}`).join()} metal={metal} /></View>
        <Stone size={STONE} enamel={stoneOf(color)} style={{ position: 'absolute', top: (44 - STONE) / 2, right: value * (width - STONE) }} />
      </View>}
      <RailControl value={value} steps={steps} label={label} valueText={formatNumber(value, { style: 'percent' })} onChange={onChange} />
    </View>
  </View>;
}
const Track = memo(function Track({ width: w, colours, metal }: { width: number; colours: string; metal: Metal }) {
  const id = useSvgId(), h = TRACK, inside = { x: RIM, y: RIM, width: w - RIM * 2, height: h - RIM * 2, rx: h / 2 - RIM };
  // The stone's middle stops short of the rail's ends: so do its colours.
  const at = (share: number) => (STONE / 2 + share * (w - STONE)) / w;
  return <Svg width={w} height={h + 2} aria-hidden>
    <Defs>
      <LinearGradient id={`${id}m`} x1="0" y1="0" x2="0" y2="1">{METALS[metal].rim.map(([o, k]) => <Stop key={o} offset={o} stopColor={k} />)}</LinearGradient>
      <LinearGradient id={`${id}c`} x1="1" y1="0" x2="0" y2="0">{colours.split(',').map((x) => { const [share, k] = x.split(':'); return <Stop key={share} offset={at(Number(share))} stopColor={k} />; })}</LinearGradient>
      <LinearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#000000" stopOpacity={0.3} /><Stop offset="0.35" stopColor="#000000" stopOpacity={0} /><Stop offset="1" stopColor="#FFFFFF" stopOpacity={0.12} /></LinearGradient>
    </Defs>
    <Rect x={0.5} y={1.6} width={w - 1} height={h} rx={h / 2} fill="#000000" fillOpacity={0.18} />
    <Rect x={0} y={0} width={w} height={h} rx={h / 2} fill={`url(#${id}m)`} />
    <Rect {...inside} fill={`url(#${id}c)`} /><Rect {...inside} fill={`url(#${id}s)`} />
  </Svg>;
});
