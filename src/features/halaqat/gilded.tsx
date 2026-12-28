import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { Clasp, useSize } from '@/components/gilding/metal';
import { Picture, Stamp } from '@/components/gilding/pieces';
import { pictures } from '@/components/gilding/pictures';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-icon';
import { gild } from '@/features/quran-reader/gilding';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { PersonPhoto } from '@/features/account/avatar';
import { formatList, formatNumber, t } from '@/i18n';
import { SeatBoard, SeatStar, type Seat } from '@/components/gilding/seats';
import { BoardCount, LeatherButton, LeatherNote, LeatherSection, LineCount } from '@/components/gilding/leather';
import type { Grade } from './model';
import { legible } from '@/features/quran-reader/colors';
import { JUZS, type Khatma, type KhatmaPart } from './khatma';

export { BoardCount, LeatherButton, LeatherNote, LeatherSection, LineCount, SeatBoard, SeatStar };
/** The halaqat in the gilding design: the board the halaqa sits round, and what lies on leather in its pages. */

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
/** What the seats of a session say: a star of each kind, how many sit so, and what it means. */
export function SeatKeys({ items }: { items: { seat: Seat; label: string; count: number }[] }) {
  const { palette: p } = useReadingPreferences();
  return <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 6 }}>{items.map((x) => <View key={x.seat} accessible accessibilityLabel={formatList([x.label, formatNumber(x.count)])} style={{ flex: 1, minWidth: 0, alignItems: 'center' }}>
    <SeatStar seat={x.seat} size={30} />
    <Text style={{ color: x.count ? p.ornament : p.mutedForeground, fontSize: 21, lineHeight: 33, fontFamily: 'ReaderNaskhBold' }}>{formatNumber(x.count)}</Text>
    <Text style={{ color: p.mutedForeground, fontSize: 13.5, lineHeight: 19, textAlign: 'center' }}>{x.label}</Text>
  </View>)}</View>;
}

const s = StyleSheet.create({
  clasp: { height: 56, minWidth: 214, paddingHorizontal: 44, alignItems: 'center', justifyContent: 'center' },
  person: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 66, paddingVertical: 4 },
});
