import { memo, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';
import { ArabicText as Text } from '@/components/arabic-text';
import { LeatherPanel } from '@/components/gilding/boards';
import { Clasp, Stone, useSize, useSvgId } from '@/components/gilding/metal';
import { ReaderIcon, type ReaderIconName } from '@/features/quran-reader/components/ui/reader-chrome';
import { mixColor } from '@/features/quran-reader/colors';
import { gild } from '@/features/quran-reader/gilding';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import type { ReaderPalette } from '@/features/quran-reader/theme';

/** The misbaha on its board: the widest it is laid, and what hangs under its string. */
const WIDEST = 330, TASSEL = 50;

/**
 * The adhkar of this part of the day in the gilding design: a misbaha laid on the leather that
 * goes on from the page's head, a bead a dhikr, each turned to gold as it is said; inside it the
 * collection's name and the clasp that opens it.
 */
export function AdhkarBoard({ icon, title, detail, action, count, done, complete, completed, label, onPress }: {
  icon: ReaderIconName; title: string; detail: string; action: string; count: number; done: number; complete: boolean; completed: string; label: string; onPress: () => void;
}) {
  const { palette } = useReadingPreferences();
  return <LeatherPanel palette={palette} flush style={{ paddingTop: 22, paddingBottom: 16 }}>
    <Pressable accessibilityRole="link" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}>
      <BoardFace {...{ icon, title, detail, action, count, done, complete, completed }} />
    </Pressable>
  </LeatherPanel>;
}

function BoardFace({ icon, title, detail, action, count, done, complete, completed }: { icon: ReaderIconName; title: string; detail: string; action: string; count: number; done: number; complete: boolean; completed: string }) {
  const { palette: p } = useReadingPreferences(), { foil, enamel } = gild(p);
  const { size, onLayout } = useSize();
  const width = size ? Math.min(WIDEST, Math.round(size.width)) : 0;
  return <View onLayout={onLayout} style={{ alignItems: 'center', minHeight: 200 }}>
    {width > 0 && <View style={{ width, height: width + TASSEL, alignItems: 'center' }}>
      <Misbaha width={width} count={count} done={done} palette={p} />
      <View style={{ height: width, width: width * 0.68, alignItems: 'center', justifyContent: 'center' }}>
        <ReaderIcon name={icon} color={foil} size={34} />
        <Text maxFontSizeMultiplier={1.15} numberOfLines={2} style={{ color: p.foreground, fontSize: width < 300 ? 22 : 25, lineHeight: width < 300 ? 38 : 42, marginTop: 4, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{title}</Text>
        <Text maxFontSizeMultiplier={1.15} numberOfLines={2} style={{ color: p.mutedForeground, fontSize: 14.5, lineHeight: 22, textAlign: 'center' }}>{detail}</Text>
        {complete ? <View style={s.complete}>
          <ReaderIcon name="check" color={foil} size={20} />
          <Text style={{ color: foil, fontSize: 16, lineHeight: 25, fontWeight: '600' }}>{completed}</Text>
        </View> : <View style={s.clasp}>
          <Clasp enamel={enamel} />
          <Text style={{ color: '#FFFFFF', fontSize: 17, lineHeight: 27, fontWeight: '600' }}>{action}</Text>
        </View>}
      </View>
    </View>}
  </View>;
}

/** The colours of a bead: gold when it has been said, else the enamel. */
function BeadColors({ id, palette: p }: { id: string; palette: ReaderPalette }) {
  const { enamel } = gild(p);
  return <Defs>
    <RadialGradient id={`gold${id}`} cx="0.36" cy="0.28" r="0.8"><Stop offset="0" stopColor="#FFF6D8" /><Stop offset="0.35" stopColor="#F2CD70" /><Stop offset="1" stopColor="#A8762B" /></RadialGradient>
    <RadialGradient id={`glass${id}`} cx="0.36" cy="0.28" r="0.85"><Stop offset="0" stopColor={mixColor(enamel.base, enamel.light, 0.6)} /><Stop offset="0.4" stopColor={mixColor(enamel.base, enamel.light, 0.12)} /><Stop offset="1" stopColor={mixColor(enamel.base, enamel.dark, 0.62)} /></RadialGradient>
    <LinearGradient id={`silk${id}`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#F6DC96" /><Stop offset="1" stopColor="#B4822F" /></LinearGradient>
  </Defs>;
}
const Bead = ({ id, x, y, r, on, rim }: { id: string; x: number; y: number; r: number; on: boolean; rim: string }) => <G>
  <Circle cx={x} cy={y + r * 0.22} r={r} fill="#000000" fillOpacity={0.3} />
  <Circle cx={x} cy={y} r={r} fill={`url(#${on ? 'gold' : 'glass'}${id})`} stroke={rim} strokeWidth={on ? 0.8 : 1.2} strokeOpacity={on ? 0.9 : 0.6} />
</G>;

/** The beads in a ring, from the tassel up the right and round, a grain of gold between each two. */
const Misbaha = memo(function Misbaha({ width, count, done, palette: p }: { width: number; count: number; done: number; palette: ReaderPalette }) {
  const id = useSvgId(), { foil } = gild(p);
  const r = Math.max(5, Math.min(14, (Math.PI * width) / (count + 1.6) * 0.33)), c = width / 2, R = c - r - 3, foot = c + R;
  // Room at the foot for the long bead the tassel hangs from.
  const gap = Math.max(0.2, (r + 15) / R), step = (2 * Math.PI - gap * 2) / Math.max(1, count - 1);
  const at = (a: number) => ({ x: c + R * Math.sin(a), y: c + R * Math.cos(a) });
  return <View pointerEvents="none" aria-hidden style={{ position: 'absolute', top: 0, left: 0, width, height: width + TASSEL, direction: 'ltr' }}>
    <Svg width={width} height={width + TASSEL}>
      <BeadColors id={id} palette={p} />
      <Circle cx={c} cy={c} r={R} fill="none" stroke={foil} strokeWidth={1.6} strokeOpacity={0.85} />
      {Array.from({ length: count - 1 }, (_, i) => { const { x, y } = at(gap + step * (i + 0.5)); return <Circle key={i} cx={x} cy={y} r={Math.min(2.6, r * 0.24)} fill={foil} />; })}
      {Array.from({ length: count }, (_, i) => <Bead key={i} id={id} {...at(count === 1 ? Math.PI : gap + step * i)} r={r} on={i < done} rim={foil} />)}
      <G transform={`translate(${c} ${foot})`}>
        {[-7, -4.2, -1.4, 1.4, 4.2, 7].map((x) => <Path key={x} d={`M ${x * 0.35} 22 Q ${x * 0.9} 30 ${x} ${TASSEL - 8 - Math.abs(x) * 0.35}`} stroke={`url(#silk${id})`} strokeWidth={1.9} strokeLinecap="round" fill="none" />)}
        <Path d="M 0 -9 C 7 -7 7.5 5 4.4 14 H -4.4 C -7.5 5 -7 -7 0 -9 Z" fill={`url(#gold${id})`} stroke={foil} strokeWidth={0.8} />
        <Circle cx={0} cy={18.5} r={4.6} fill={`url(#gold${id})`} />
      </G>
    </Svg>
  </View>;
});

/** Collections two by two, each a stone with its mark, its name, and how it stands today. */
export function CollectionTiles({ children }: { children: ReactNode }) {
  return <View style={s.tiles}>{children}</View>;
}
export function CollectionTile({ icon, title, status, tone, label, onPress, palette: p }: { icon: ReaderIconName; title: string; status: string; /** Not begun today, begun, or finished. */ tone: 'idle' | 'begun' | 'complete'; label: string; onPress: () => void; palette: ReaderPalette }) {
  return <Pressable accessibilityRole="link" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [s.tile, { opacity: pressed ? 0.65 : 1 }]}>
    <Stone size={58} enamel={gild(p).enamel}><ReaderIcon name={icon} color="#FFFFFF" size={25} /></Stone>
    <Text numberOfLines={2} style={{ color: p.foreground, fontSize: 18, lineHeight: 30, marginTop: 7, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{title}</Text>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      {tone === 'complete' && <ReaderIcon name="check" color={p.ornament} size={15} />}
      <Text numberOfLines={1} style={{ color: tone === 'idle' ? p.mutedForeground : p.ornament, fontSize: 14, lineHeight: 21, fontWeight: tone === 'idle' ? '400' : '600', textAlign: 'center' }}>{status}</Text>
    </View>
  </Pressable>;
}

/** The free misbaha: its string hung across a band of leather, a round of thirty-three, gilded as far as this round has come. */
export function MisbahaBand({ title, detail, count, label, onPress }: { title: string; detail: string; count: number; label: string; onPress: () => void }) {
  const { palette } = useReadingPreferences();
  return <LeatherPanel palette={palette} style={{ paddingTop: 12, paddingBottom: 18 }}>
    <Pressable accessibilityRole="link" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}><MisbahaFace title={title} detail={detail} count={count} /></Pressable>
  </LeatherPanel>;
}
const ROUND = 33;
function MisbahaFace({ title, detail, count }: { title: string; detail: string; count: number }) {
  const { palette: p } = useReadingPreferences(), { foil } = gild(p);
  const { size, onLayout } = useSize();
  const width = size ? size.width + 36 : 0;
  return <View onLayout={onLayout} style={{ alignItems: 'center' }}>
    <View style={{ height: 62, alignSelf: 'stretch' }}>{width > 0 && <Garland width={width} done={count ? (count - 1) % ROUND + 1 : 0} palette={p} />}</View>
    <Text style={{ color: p.foreground, fontSize: 21, lineHeight: 35, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{title}</Text>
    <Text style={{ color: count ? foil : p.mutedForeground, fontSize: 14.5, lineHeight: 22, textAlign: 'center' }}>{detail}</Text>
  </View>;
}
const Garland = memo(function Garland({ width, done, palette: p }: { width: number; done: number; palette: ReaderPalette }) {
  const id = useSvgId(), { foil } = gild(p);
  const sag = 34, top = 6, at = (u: number) => ({ x: width * (1 - u), y: top + sag * 4 * u * (1 - u) });
  const r = Math.min(6.4, width / ROUND * 0.4);
  return <View pointerEvents="none" aria-hidden style={{ position: 'absolute', left: -18, top: 0, width, height: 62, direction: 'ltr' }}>
    <Svg width={width} height={62}>
      <BeadColors id={id} palette={p} />
      <Path d={`M ${width} ${top} Q ${width / 2} ${top + sag * 2} 0 ${top}`} stroke={foil} strokeOpacity={0.85} strokeWidth={1.4} fill="none" />
      {Array.from({ length: ROUND }, (_, i) => <Bead key={i} id={id} {...at((i + 0.5) / ROUND)} r={r} on={i < done} rim={foil} />)}
    </Svg>
  </View>;
});

const s = StyleSheet.create({
  clasp: { height: 48, minWidth: 158, paddingHorizontal: 34, marginTop: 12, alignItems: 'center', justifyContent: 'center' },
  complete: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 48, marginTop: 8 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 10, paddingVertical: 8 },
  tile: { width: '50%', alignItems: 'center', paddingHorizontal: 6, paddingVertical: 10 },
});
