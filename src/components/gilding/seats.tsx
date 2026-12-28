import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-icon';
import { gild } from '@/features/quran-reader/gilding';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { formatNumber } from '@/i18n';
import { groundPalette } from './context';
import { ON_GOLD } from './metal';
import { Leaf, Picture, Relief, Stamp } from './pieces';
import { pictures } from './pictures';

/** How a seat round the board stands: `heard` gilded, `present` outlined, `waiting` struck blind, `away` fainter still, `me` one's own, `open` kept for whoever comes. */
export type Seat = 'heard' | 'present' | 'waiting' | 'away' | 'me' | 'open';

const ltr = { direction: 'ltr' } as const;
/** The board, in its own units: its width, the circle its seats are on, and how large a seat can be. */
const BOARD = { width: 350, orbit: 131.5, seat: 45 };

/**
 * One in the halaqa, as a star: gilded once heard, outlined in gold while here and waiting, struck
 * blind until they are marked, fainter when away. `number` is theirs in the halaqa. A session's
 * places sit so too: gilded when right, outlined after a hesitation, blind when missed.
 */
export function SeatStar({ seat, size, number }: { seat: Seat; size: number; number?: number }) {
  const { palette } = useReadingPreferences(), p = groundPalette(palette, 'leather'), { foil, leather } = gild(palette);
  const gold = seat === 'heard' || seat === 'me', shown = number !== undefined && size > 27;
  return <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center', opacity: seat === 'away' ? 0.6 : 1 }}>
    {gold ? <View style={StyleSheet.absoluteFill}><Picture source={pictures.goldStar} /></View>
      : <Stamp name="khatam" size={size} on={seat === 'present'} palette={p} base={leather.base} style={StyleSheet.absoluteFill} />}
    {seat === 'open' ? <ReaderIcon name="plus" color={foil} size={size * 0.42} />
      : shown && <Text maxFontSizeMultiplier={1} style={{ color: gold ? ON_GOLD : seat === 'present' ? foil : p.mutedForeground, fontSize: size * 0.34, lineHeight: size * 0.5, fontWeight: '700', textAlign: 'center' }}>{formatNumber(number)}</Text>}
  </View>;
}

/**
 * Where each of `n` sits round the board, as angles from its top toward the right. Where a clasp
 * closes the foot of the board, they sit round the rest of it, so it covers no one.
 */
function seatAngles(n: number, clasp: boolean) {
  if (!clasp) return Array.from({ length: n }, (_, i) => (2 * Math.PI * i) / n);
  const gap = Math.PI * 0.42, step = (2 * Math.PI - gap) / n, first = Math.floor(n / 2);
  // The places from one side of the clasp round to the other; the first is the one at the top.
  return Array.from({ length: n }, (_, i) => -Math.PI + gap / 2 + step * (((first + i) % n) + 0.5));
}

/** The halaqa round its board of leather, from the top toward the right: a star for each in it, and in the middle what `children` say. */
export function SeatBoard({ width, seats, children, label, numbers, struck = false, clasp = false }: { /** A clasp closes its foot. */ clasp?: boolean; /** Struck into the leather it is on, not a board lying on the page. */ struck?: boolean; width: number; seats: readonly Seat[]; children?: ReactNode; label?: string; /** What each seat carries, where it has the room: its number in the halaqa, or its place among them. */ numbers?: readonly number[] }) {
  const { palette: p } = useReadingPreferences(), { leather } = gild(p), k = width / BOARD.width, n = Math.max(1, seats.length), angles = seatAngles(n, clasp);
  const size = Math.min(BOARD.seat, 2 * BOARD.orbit * Math.sin(Math.PI / Math.max(2, clasp ? n * 1.27 : n)) * 0.98) * k;
  return <View accessible={!!label} accessibilityRole={label ? 'image' : undefined} accessibilityLabel={label} style={{ width, height: width, alignItems: 'center', justifyContent: 'center' }}>
    <View pointerEvents="none" aria-hidden importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={[StyleSheet.absoluteFill, ltr]}>
      {!struck && <><Picture source={pictures.seats.skin} tint={leather.base} /><Relief pair={pictures.seats} material={leather} /></>}
      <Picture source={pictures.seats.gold} />
      {seats.map((seat, i) => {
        const angle = angles[i], x = width / 2 + BOARD.orbit * k * Math.sin(angle), y = width / 2 - BOARD.orbit * k * Math.cos(angle);
        return <Leaf key={i} order={Math.min(i, 14)} style={{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size }}><SeatStar seat={seat} size={size} number={numbers?.[i]} /></Leaf>;
      })}
    </View>
    <View style={{ width: width * 0.5, alignItems: 'center' }}>{children}</View>
  </View>;
}
