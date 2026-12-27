import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { groundPalette } from '@/components/gilding/context';
import { LeatherPanel } from '@/components/gilding/boards';
import { Clasp, ON_GOLD, Plate, useSize } from '@/components/gilding/metal';
import { Leaf, Picture, Relief, Stamp } from '@/components/gilding/pieces';
import { pictures } from '@/components/gilding/pictures';
import { ReaderIcon, type ReaderIconName } from '@/features/quran-reader/components/ui/reader-icon';
import { gild } from '@/features/quran-reader/gilding';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { PersonPhoto } from '@/features/account/avatar';
import { formatList, formatNumber, t } from '@/i18n';
import { FullWidth } from '@/features/plans/gilded-detail';
import type { Seat } from './ring';
import type { Grade } from './model';
import { legible } from './shared';
import { JUZS, type Khatma, type KhatmaPart } from './khatma';

/** The halaqat in the gilding design: the board the halaqa sits round, and what lies on leather in its pages. */

const ltr = { direction: 'ltr' } as const;
/** The board, in its own units: its width, the circle its seats are on, and how large a seat can be. */
const BOARD = { width: 350, orbit: 131.5, seat: 45 };

/**
 * One in the halaqa, as a star: gilded once heard, outlined in gold while here and waiting, struck
 * blind until they are marked, fainter when away. `number` is theirs in the halaqa.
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

/** What the middle of the board says: a number in gold, and what it counts. */
export function BoardCount({ value, caption, small = false }: { value: string; caption?: string; small?: boolean }) {
  const { palette } = useReadingPreferences(), p = groundPalette(palette, 'leather');
  return <>
    <Text maxFontSizeMultiplier={1.1} style={{ color: gild(palette).foil, fontSize: small ? 30 : 46, lineHeight: small ? 46 : 70, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{value}</Text>
    {!!caption && <Text maxFontSizeMultiplier={1.1} numberOfLines={2} style={{ color: p.foreground, fontSize: small ? 12.5 : 16, lineHeight: small ? 18 : 24, marginTop: small ? -6 : -4, textAlign: 'center' }}>{caption}</Text>}
  </>;
}

/** The head of a halaqa's page: its board lying on the page, the clasp at its foot (`action`), and under it what is said of it. */
export function HalaqaHead({ seats, center, kicker, title, detail, children, action, onPress, label, ringLabel, numbers }: {
  seats: readonly Seat[]; center?: ReactNode; kicker?: string; title?: string; detail?: ReactNode; children?: ReactNode; action?: string; onPress?: () => void; label?: string; ringLabel?: string; numbers?: readonly number[];
}) {
  const { palette: p } = useReadingPreferences(), width = Math.min(useWindowDimensions().width - 24, 376);
  const body = <>
    <SeatBoard clasp={!!action} width={width} seats={seats} label={ringLabel} numbers={numbers}>{center}</SeatBoard>
    {!!action && <View style={[s.clasp, { marginTop: -width * 0.115 }]}><Clasp enamel={gild(p).enamel} /><Text style={{ color: '#FFFFFF', fontSize: 19, lineHeight: 30, fontWeight: '600' }}>{action}</Text></View>}
    <View style={{ alignSelf: 'stretch', alignItems: 'center', gap: 2, marginTop: action ? 14 : 8 }}>
      {!!title && <Text accessibilityRole="header" numberOfLines={2} style={{ color: p.foreground, fontSize: 24, lineHeight: 40, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{title}</Text>}
      {!!kicker && <Text style={{ color: p.mutedForeground, fontSize: 15, lineHeight: 23, textAlign: 'center' }}>{kicker}</Text>}
      {typeof detail === 'string' ? <Text style={{ color: p.mutedForeground, fontSize: 15, lineHeight: 23, textAlign: 'center' }}>{detail}</Text> : detail}
      {children && <View style={{ marginTop: 12, alignItems: 'center', alignSelf: 'stretch', gap: 10 }}>{children}</View>}
    </View>
  </>;
  return onPress ? <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => ({ alignItems: 'center', opacity: pressed ? 0.94 : 1 })}>{body}</Pressable> : <View style={{ alignItems: 'center' }}>{body}</View>;
}

/** A band of leather across the page with its heading in gold, and what it holds. */
export function LeatherSection({ title, detail, children, gap = 4 }: { title: string; detail?: string; children: ReactNode; gap?: number }) {
  const { palette: p } = useReadingPreferences(), { foil, hideMuted } = gild(p);
  return <FullWidth><LeatherPanel palette={p} style={{ gap, paddingVertical: 18 }}>
    <View style={{ alignItems: 'center', marginBottom: 6 }}>
      <Text accessibilityRole="header" style={{ color: foil, fontSize: 21, lineHeight: 34, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{title}</Text>
      {!!detail && <Text style={{ color: hideMuted, fontSize: 14.5, lineHeight: 21, textAlign: 'center' }}>{detail}</Text>}
    </View>
    {children}
  </LeatherPanel></FullWidth>;
}

/** Someone in the halaqa on its leather: their star, their name and a line, and what closes it. */
export function PersonLine({ seat, number, name, detail, trailing, label, onPress }: { seat: Seat; number: number; name: string; detail: string; trailing?: ReactNode; label?: string; onPress: () => void }) {
  const { palette: p } = useReadingPreferences();
  return <Pressable accessibilityRole="button" accessibilityLabel={label ?? formatList([name, detail])} onPress={onPress} style={({ pressed }) => [s.person, { opacity: pressed ? 0.65 : 1 }]}>
    <SeatStar seat={seat} size={50} number={number} />
    <View style={{ flex: 1, minWidth: 0 }}>
      <Text numberOfLines={1} style={{ color: p.foreground, fontSize: 19, lineHeight: 31, fontFamily: 'ReaderNaskhBold' }}>{name}</Text>
      <Text numberOfLines={1} style={{ color: p.mutedForeground, fontSize: 14.5, lineHeight: 21 }}>{detail}</Text>
    </View>
    {trailing}
  </Pressable>;
}
/** A grade in the colour that reads on the leather. */
export function LeatherGrade({ grade }: { grade: Grade }) {
  const { palette: p } = useReadingPreferences();
  return <Text style={{ color: grade === 'repeat' ? legible(p.destructive, gild(p).leather.base) : grade === 'fair' ? p.mutedForeground : p.ornament, fontSize: 15, lineHeight: 22, fontWeight: '700' }}>{t(`halaqat.grades.${grade}`)}</Text>;
}
export function LeatherNote({ text }: { text: string }) {
  const { palette: p } = useReadingPreferences();
  return <Text style={{ color: p.mutedForeground, fontSize: 15, lineHeight: 24, textAlign: 'center' }}>{text}</Text>;
}
/** The way to bring someone in, at the foot of the leather. */
export function InviteLine({ title, detail, icon = 'user-plus', onPress }: { title: string; detail?: string; icon?: 'user-plus' | 'plus'; onPress: () => void }) {
  const { palette: p } = useReadingPreferences(), { foil, leather } = gild(p);
  return <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityHint={detail} onPress={onPress} style={({ pressed }) => [s.person, { opacity: pressed ? 0.65 : 1 }]}>
    <Stamp name="khatam" on={false} size={50} palette={p} base={leather.base}><ReaderIcon name={icon} color={foil} size={21} /></Stamp>
    <View style={{ flex: 1, minWidth: 0 }}>
      <Text style={{ color: foil, fontSize: 18, lineHeight: 30, fontFamily: 'ReaderNaskhBold' }}>{title}</Text>
      {!!detail && <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 20 }}>{detail}</Text>}
    </View>
  </Pressable>;
}

export interface PodiumPlace { key: string; name: string; label: string; photo?: string; cacheKey?: string; initial: string; rank: number; points: number; me?: boolean }
/** The first three on the leather, each in a ring of twelve with their place under it: the first in the middle, larger. */
export function RingPodium({ places }: { places: PodiumPlace[] }) {
  const { palette: p } = useReadingPreferences(), { size, onLayout } = useSize(), { leather } = gild(p);
  const column = size ? Math.min(124, (size.width - 12) / 3) : 0;
  return <View onLayout={onLayout} style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 6, minHeight: 190, paddingVertical: 6 }}>
    {column > 0 && [places[1], places[0], places[2]].map((x) => {
      const first = x === places[0], ring = Math.min(column, first ? 122 : 92), photo = ring * 0.6;
      return <View key={x.key} accessible accessibilityLabel={x.label} style={{ width: column, alignItems: 'center' }}>
        <Stamp name="ring" on size={ring} palette={p} base={leather.base}><PersonPhoto size={photo} photo={x.photo} cacheKey={x.cacheKey} initial={x.initial} palette={p} /></Stamp>
        <View style={{ marginTop: -ring * 0.2 }}><SeatStar seat="heard" size={first ? 42 : 36} number={x.rank} /></View>
        <Text numberOfLines={1} style={{ maxWidth: column, color: x.me ? p.ornament : p.foreground, fontSize: 15, lineHeight: 23, fontWeight: x.me ? '700' : '500', textAlign: 'center' }}>{x.name}</Text>
        <Text style={{ color: p.ornament, fontSize: first ? 24 : 20, lineHeight: first ? 36 : 31, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{formatNumber(x.points)}</Text>
      </View>;
    })}
  </View>;
}
/** The others under the podium, a line each. */
export function BoardLine({ place }: { place: PodiumPlace }) {
  const { palette: p } = useReadingPreferences();
  return <View accessible accessibilityLabel={place.label} style={[s.person, { minHeight: 56 }]}>
    <SeatStar seat={place.me ? 'heard' : place.rank === 1 && place.points > 0 ? 'heard' : 'present'} size={42} number={place.rank} />
    <PersonPhoto size={36} photo={place.photo} cacheKey={place.cacheKey} initial={place.initial} palette={p} />
    <Text numberOfLines={1} style={{ flex: 1, minWidth: 0, color: p.foreground, fontSize: 17, lineHeight: 26, fontWeight: place.me ? '700' : '500' }}>{place.name}</Text>
    <Text style={{ color: place.points ? p.ornament : p.mutedForeground, fontSize: 20, lineHeight: 31, fontFamily: 'ReaderNaskhBold' }}>{formatNumber(place.points)}</Text>
  </View>;
}

/** How someone came to the last sessions, a star each: gilded when present, a flower in its outline when late, blind when absent, a small flower when excused. */
export type Came = 'present' | 'late' | 'excused' | 'absent';
export function CameStar({ came, size }: { came: Came; size: number }) {
  const { palette: p } = useReadingPreferences(), base = gild(p).leather.base;
  if (came === 'excused') return <View style={{ width: size, height: size, padding: size * 0.36 }}><View style={{ flex: 1 }}><Picture source={pictures.flower} /></View></View>;
  return <Stamp name="star" on={came === 'present'} size={size} palette={p} base={base}>{came === 'late' && <>
    <Picture source={pictures.khatam.gold} style={{ margin: size * 0.045 }} /><View style={{ width: size * 0.36, height: size * 0.36 }}><Picture source={pictures.flower} /></View></>}</Stamp>;
}
export function CameStars({ sessions, counts, label }: { /** The oldest first. */ sessions: Came[]; counts: { came: Came; label: string; count: number }[]; label: string }) {
  const { palette: p } = useReadingPreferences(), { size, onLayout } = useSize();
  const star = size ? Math.min(46, Math.floor((size.width - 30) / 7)) : 0;
  return <View style={{ gap: 16 }}>
    <View accessible accessibilityLabel={label} onLayout={onLayout} style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 5, rowGap: 4, minHeight: 46 }}>
      {star > 0 && sessions.map((came, i) => <CameStar key={i} came={came} size={star} />)}
    </View>
    <View style={{ flexDirection: 'row' }}>{counts.map((x) => <View key={x.came} accessible accessibilityLabel={formatList([x.label, formatNumber(x.count)])} style={{ flex: 1, alignItems: 'center' }}>
      <CameStar came={x.came} size={26} />
      <Text style={{ color: x.count ? p.ornament : p.mutedForeground, fontSize: 20, lineHeight: 32, fontFamily: 'ReaderNaskhBold' }}>{formatNumber(x.count)}</Text>
      <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 20 }}>{x.label}</Text>
    </View>)}</View>
  </View>;
}

/** The thirty juz' on the leather, a star each with who has it: gilded when read, outlined when taken, struck blind while free. */
export function JuzStars({ khatma, disabled, canOpen, onPress, describe }: { khatma: Khatma; disabled: boolean; canOpen: (part: KhatmaPart | undefined) => boolean; onPress: (juz: number) => void; /** Whose it is, in words. */ describe: (part: KhatmaPart | undefined) => string }) {
  const { palette: p } = useReadingPreferences(), { size, onLayout } = useSize(), { foil } = gild(p);
  const columns = size && size.width > 560 ? 6 : 4, cell = size ? Math.floor(size.width / columns) : 0;
  return <View onLayout={onLayout} style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', rowGap: 10, minHeight: 400 }}>
    {cell > 0 && Array.from({ length: JUZS }, (_, i) => {
      const juz = i + 1, part = khatma.parts.find((x) => x.juz === juz), able = !disabled && canOpen(part), words = describe(part);
      const name = !part ? t('halaqat.khatma.state.free') : part.mine ? words : part.name || t('halaqat.khatma.former');
      return <Pressable key={juz} accessibilityRole="button" accessibilityLabel={formatList([t('halaqat.khatma.juz', { juz }), words])} accessibilityState={{ disabled: !able }} disabled={!able} onPress={() => onPress(juz)}
        style={({ pressed }) => ({ width: cell, alignItems: 'center', paddingHorizontal: 3, opacity: pressed ? 0.6 : 1 })}>
        <SeatStar seat={part?.done ? 'heard' : part ? 'present' : 'waiting'} size={56} number={juz} />
        <Text numberOfLines={1} style={{ color: part?.mine ? foil : part ? p.foreground : p.mutedForeground, fontSize: 13.5, lineHeight: 20, fontWeight: part?.mine ? '700' : '400', textAlign: 'center' }}>{name}</Text>
      </Pressable>;
    })}
  </View>;
}

/** A halaqa on the leather of the list: its board struck into it, those heard today gilded; beside it its name, a line about it, and when it meets. */
export function HalaqaLine({ name, detail, status, live, seats, center, label, onPress }: { name: string; detail: string; status: string; /** It meets today. */ live: boolean; seats: readonly Seat[]; center: ReactNode; label: string; onPress: () => void }) {
  const { palette: p } = useReadingPreferences(), { foil } = gild(p), narrow = useWindowDimensions().width < 350;
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', minHeight: 140, paddingVertical: 8, gap: narrow ? 12 : 16, opacity: pressed ? 0.7 : 1 })}>
    <SeatBoard struck width={narrow ? 104 : 126} seats={seats.map((seat) => seat === 'waiting' ? 'present' : seat)}>{center}</SeatBoard>
    <View style={{ flex: 1, minWidth: 0 }}>
      <Text numberOfLines={2} style={{ color: p.foreground, fontSize: 22, lineHeight: 36, fontFamily: 'ReaderNaskhBold' }}>{name}</Text>
      <Text numberOfLines={2} style={{ color: p.mutedForeground, fontSize: 14.5, lineHeight: 22 }}>{detail}</Text>
      <Text numberOfLines={2} style={{ color: live ? foil : p.mutedForeground, fontSize: 14.5, lineHeight: 22, marginTop: 2, fontWeight: live ? '600' : '400' }}>{status}</Text>
    </View>
    <ReaderIcon name="chevron" color={foil} size={18} />
  </Pressable>;
}
/** The number in the middle of a small board. */
export function LineCount({ value }: { value: string }) {
  const { palette: p } = useReadingPreferences();
  return <Text maxFontSizeMultiplier={1.1} numberOfLines={1} style={{ color: gild(p).foil, fontSize: 22, lineHeight: 34, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{value}</Text>;
}

/** What the seats of a session say: a star of each kind, how many sit so, and what it means. */
export function SeatKeys({ items }: { items: { seat: Seat; label: string; count: number }[] }) {
  const { palette: p } = useReadingPreferences();
  return <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 6 }}>{items.map((x) => <View key={x.seat} accessible accessibilityLabel={formatList([x.label, formatNumber(x.count)])} style={{ flex: 1, minWidth: 0, alignItems: 'center' }}>
    <SeatStar seat={x.seat} size={30} />
    <Text style={{ color: x.count ? p.ornament : p.mutedForeground, fontSize: 21, lineHeight: 33, fontFamily: 'ReaderNaskhBold' }}>{formatNumber(x.count)}</Text>
    <Text style={{ color: p.mutedForeground, fontSize: 13.5, lineHeight: 19, textAlign: 'center' }}>{x.label}</Text>
  </View>)}</View>;
}

/** A small button of words on the leather: a plate of gold (`main`), or gold words alone. */
export function LeatherButton({ text, icon, main = false, label, hint, onPress }: { text: string; icon?: ReaderIconName; main?: boolean; label?: string; hint?: string; onPress: () => void }) {
  const { palette: p } = useReadingPreferences(), ink = main ? ON_GOLD : gild(p).foil;
  return <Pressable accessibilityRole="button" accessibilityLabel={label ?? text} accessibilityHint={hint} onPress={onPress} hitSlop={6} style={({ pressed }) => [s.small, !main && { paddingHorizontal: 6 }, { opacity: pressed ? 0.7 : 1 }]}>
    {main && <Plate />}
    {icon && <ReaderIcon name={icon} color={ink} size={16} />}
    <Text style={{ color: ink, fontSize: 15, lineHeight: 23, fontWeight: '700' }}>{text}</Text>
  </Pressable>;
}

const s = StyleSheet.create({
  small: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 38, paddingHorizontal: 14 },
  clasp: { height: 56, minWidth: 214, paddingHorizontal: 44, alignItems: 'center', justifyContent: 'center' },
  person: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 66, paddingVertical: 4 },
});
