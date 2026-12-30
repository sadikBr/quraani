import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text as NativeText, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { ArabicText as Text } from '@/components/arabic-text';
import { GOAL, GoalBoard, Relief, Rosette } from '@/components/gilding/pieces';
import { pictures } from '@/components/gilding/pictures';
import { useBoardWidth } from '@/features/practice/pieces';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-icon';
import { withAlpha } from '@/features/quran-reader/design';
import { gild } from '@/features/quran-reader/gilding';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { formatNumber } from '@/i18n';
import { absent, entryOf, heard, type Halaqa, type HalaqaSession } from './model';

/**
 * The halaqa's own figure: those in it as rosettes set round a circle, as a halaqa sits round its
 * supervisor. Each says how its participant stands: heard (gilded), here and waiting to be heard
 * (ringed with gold), not yet marked (pressed blind), or away (faint). On a member's phone their own
 * is the gilded one; a seat kept for whoever joins next is open, a cross in it.
 */
export type Seat = 'heard' | 'present' | 'waiting' | 'away' | 'me' | 'open';

/** The seats of a session (or of a day without one): each active participant's state. */
export function seatsOf(halaqa: Halaqa, session: HalaqaSession | undefined, students = halaqa.students.filter((s) => !s.leftOn)): Seat[] {
  return students.map((s) => {
    const entry = entryOf(session, s.id);
    return heard(entry) ? 'heard' : absent(entry) ? 'away' : entry ? 'present' : 'waiting';
  });
}

/** The circle of a halaqa no one has joined yet. */
export const EMPTY_CIRCLE: Seat[] = Array.from({ length: 12 }, () => 'waiting');

/** One seat, struck in `base`, the colour it lies on. */
export function SeatMark({ seat, size, base, gold, palette: p }: { seat: Seat; size: number; base: string; gold: string; palette: ReaderPalette }) {
  if (seat === 'open') return <View style={[s.open, { width: size, height: size, borderRadius: size / 2, borderColor: gold }]}><ReaderIcon name="plus" color={gold} size={Math.round(size * 0.62)} /></View>;
  const lit = seat === 'heard' || seat === 'me';
  return <View style={{ width: size, height: size, opacity: seat === 'away' ? 0.38 : 1 }}>
    <Rosette value={lit ? 1 : 0} size={size} palette={p} base={base} />
    {(seat === 'present' || seat === 'me') && <View style={{ position: 'absolute', left: -1.5, right: -1.5, top: -1.5, bottom: -1.5, borderRadius: size, borderWidth: 1.8, borderColor: gold }} />}
  </View>;
}

/**
 * The board a halaqa's pages open with, hanging from their head: its circle of seats, from the top
 * toward the right, round what `children` say, and the leather gilded from the right as far as
 * `value` (how many have been heard).
 */
export function HalaqaBoard({ seats, value = 0, label, onPress, children, palette: p }: { seats: Seat[]; value?: number; label?: string; onPress?: () => void; children: ReactNode; palette: ReaderPalette }) {
  const width = useBoardWidth(), k = width / GOAL.width, { leather, foil } = gild(p), n = Math.max(1, seats.length);
  const size = Math.min(23, (2 * Math.PI * GOAL.juzs / n) * 0.84) * k;
  const board = <>
    <GoalBoard kind="halaqa" width={width} value={value} juzs={[]} palette={p}>{children}</GoalBoard>
    <View pointerEvents="none" aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[StyleSheet.absoluteFill, { direction: 'ltr' }]}>
      {seats.map((seat, i) => {
        // No seat stands at the foot of the circle, where the clasp hangs.
        const a = (2 * Math.PI * (i + (n % 2 ? 0 : 0.5))) / n;
        return <View key={i} style={{ position: 'absolute', left: (GOAL.x + GOAL.juzs * Math.sin(a)) * k - size / 2, top: (GOAL.y - GOAL.juzs * Math.cos(a)) * k - size / 2 }}><SeatMark seat={seat} size={size} base={leather.base} gold={foil} palette={p} /></View>;
      })}
    </View>
  </>;
  const style = { width, alignSelf: 'center' } as const;
  return onPress ? <Pressable accessibilityRole="link" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [style, { opacity: pressed ? 0.9 : 1 }]}>{board}</Pressable>
    : <View accessible={!!label} accessibilityLabel={label} style={style}>{board}</View>;
}
/** What the middle of the board says: a line in Naskh, a number in gold, and a word under it. */
export function BoardCount({ title, value, caption, palette: p }: { title?: string; value: number; caption: string; palette: ReaderPalette }) {
  const k = useBoardWidth() / GOAL.width, { foil, hide, hideMuted } = gild(p);
  return <>
    {!!title && <Text numberOfLines={2} style={{ maxWidth: 138 * k, color: hide, fontSize: title.length > 18 ? 16.5 : 19, lineHeight: title.length > 18 ? 25 : 30, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{title}</Text>}
    <NativeText accessible={false} style={{ color: foil, fontSize: 58 * k, lineHeight: 58 * k, fontFamily: 'MarkaziSemiBold', textAlign: 'center' }}>{formatNumber(value)}</NativeText>
    <Text numberOfLines={1} style={{ color: hideMuted, fontSize: 15.5, lineHeight: 23, textAlign: 'center' }}>{caption}</Text>
  </>;
}

/** A halaqa, or a day of it, small beside its name: a round of leather and its seats as pins of gold round it. */
export function HalaqaRound({ seats, size = 54, value, palette: p }: { seats: Seat[]; size?: number; value?: number; palette: ReaderPalette }) {
  const { leather, foil } = gild(p), c = size / 2, orbit = size * 0.375, n = Math.max(1, seats.length), r = Math.max(1.2, Math.min(3.1, (Math.PI * orbit / n) * 0.62));
  return <View aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: size, height: size, borderRadius: c, backgroundColor: leather.base, alignItems: 'center', justifyContent: 'center' }}>
    <View style={StyleSheet.absoluteFill}><Relief pair={pictures.disc} material={leather} /></View>
    <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
      <Circle cx={c} cy={c} r={c - 1.4} fill="none" stroke={foil} strokeWidth={1.4} />
      {seats.map((seat, i) => {
        const a = (2 * Math.PI * i) / n, lit = seat === 'heard' || seat === 'me';
        return <Circle key={i} cx={c + orbit * Math.sin(a)} cy={c - orbit * Math.cos(a)} r={r} fill={lit ? foil : 'none'} stroke={withAlpha(foil, seat === 'away' ? 0.35 : 0.9)} strokeWidth={lit ? 0 : 0.9} />;
      })}
    </Svg>
    {value !== undefined && <NativeText accessible={false} style={{ color: foil, fontSize: size * 0.38, lineHeight: size * 0.46, fontFamily: 'MarkaziSemiBold', textAlign: 'center' }}>{formatNumber(value)}</NativeText>}
  </View>;
}

const s = StyleSheet.create({ open: { borderWidth: 1.4, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' } });
