import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { groundPalette } from '@/components/gilding/context';
import { LeatherPanel } from '@/components/gilding/boards';
import { Medal } from '@/components/gilding/medallion';
import { Clasp, useSize } from '@/components/gilding/metal';
import { Picture, Stamp } from '@/components/gilding/pieces';
import { pictures } from '@/components/gilding/pictures';
import { TodayWay } from '@/features/quran-reader/components/home/goal-today';
import { SurahName } from '@/features/quran-reader/components/ui/surah-name';
import { readerLayout } from '@/features/quran-reader/design';
import { gild } from '@/features/quran-reader/gilding';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { formatList, t } from '@/i18n';
import { rangeLabel, type PlanIndex } from './engine';
import type { TrailState } from './goal-card';

export interface Fact { id: string; value: string; label: string }
/** What a goal's page shows round its medallion: the clasp at its foot, today's portion under it, and the goal's figures. */
export interface GoalFace { action?: { label: string; disabled?: boolean; onPress: () => void }; portion?: ReactNode; /** Over the figures, on their leather. */ band?: ReactNode; facts?: Fact[] }

/** A goal's medallion, with a part a juz' (or a day), and what is written in its window. */
export function GoalMedal({ shares, compact = false, children }: { shares: readonly number[]; compact?: boolean; children?: ReactNode }) {
  const { palette } = useReadingPreferences(), { width } = useWindowDimensions();
  return <Medal width={Math.min(width - 24, compact ? 290 : 376)} shares={shares} palette={palette}>{children}</Medal>;
}
/** In its window: the figure, and what it is of. */
export function MedalWords({ value, detail, compact = false }: { value: string; detail: string; compact?: boolean }) {
  const { palette } = useReadingPreferences(), p = groundPalette(palette, 'leather');
  return <>
    <Text maxFontSizeMultiplier={1.1} style={{ color: gild(palette).foil, fontSize: compact ? 34 : 44, lineHeight: compact ? 54 : 68, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{value}</Text>
    <Text maxFontSizeMultiplier={1.15} numberOfLines={2} style={{ color: p.foreground, fontSize: compact ? 14 : 16, lineHeight: compact ? 21 : 24, textAlign: 'center' }}>{detail}</Text>
  </>;
}

/** The head of a goal's page: its medallion lying on the page, the clasp that opens today's portion, that portion, and the goal's figures on a band of leather. */
export function GoalHead({ figure, action, portion, band, facts }: { figure: ReactNode } & GoalFace) {
  const { palette: p } = useReadingPreferences(), { width } = useWindowDimensions();
  return <View style={{ alignItems: 'center' }}>
    {figure}
    {action && <Pressable accessibilityRole="button" accessibilityLabel={action.label} accessibilityState={{ disabled: !!action.disabled }} disabled={action.disabled} onPress={action.onPress}
      style={({ pressed }) => [s.clasp, { marginTop: -Math.min(width - 24, 376) * 0.115, transform: [{ scale: pressed ? 0.985 : 1 }] }]}>
      <Clasp enamel={gild(p).enamel} />
      <Text style={{ color: '#FFFFFF', fontSize: 19, lineHeight: 30, fontWeight: '600', opacity: action.disabled ? 0.75 : 1 }}>{action.label}</Text>
    </Pressable>}
    {portion && <View style={{ alignSelf: 'stretch', marginTop: 18, gap: 12 }}>{portion}</View>}
    {(!!facts?.length || !!band) && <FullWidth style={{ marginTop: 22 }}><LeatherPanel palette={p} style={{ paddingVertical: 18, gap: 16 }}>{band}{!!facts?.length && <Facts facts={facts} />}</LeatherPanel></FullWidth>}
  </View>;
}

/** What spans the page from edge to edge, inside its gutters. */
export function FullWidth({ children, style }: { children: ReactNode; style?: object }) {
  const { width } = useWindowDimensions();
  return <View style={[{ alignSelf: 'stretch', marginHorizontal: -readerLayout.gutter - Math.max(0, (width - readerLayout.maxWidth) / 2) }, style]}>{children}</View>;
}

function Facts({ facts }: { facts: Fact[] }) {
  const { palette: p } = useReadingPreferences();
  return <View style={{ flexDirection: 'row', gap: 8 }}>{facts.map(({ id, value, label }) => <View key={id} accessible accessibilityLabel={`${label}: ${value}`} style={{ flex: 1, minWidth: 0, alignItems: 'center' }}>
    <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: p.ornament, fontSize: 20, lineHeight: 33, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{value}</Text>
    <Text numberOfLines={2} style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 20, textAlign: 'center' }}>{label}</Text>
  </View>)}</View>;
}

/** Today's portion (or the next): the way from its first surah to its last; within one surah, its name and the ayahs. */
export function Portion({ index, start, end, from = start, title, detail, palette: p }: { index: PlanIndex; start: number; end: number; /** Where it is read from now: what comes before it in the portion is read. */ from?: number; title: string; detail: string; palette: ReaderPalette }) {
  const at = (i: number) => ({ surah: index.ayahs[i].surahNumber, name: index.surahNames[index.ayahs[i].surahNumber], ayah: index.ayahs[i].ayahNumber });
  const first = at(start), last = at(end - 1);
  if (first.surah !== last.surah) return <View style={{ alignItems: 'center' }}><TodayWay way={{ from: first, to: last, read: (from - start) / Math.max(1, end - start) }} title={title} detail={detail} palette={p} /></View>;
  return <View style={{ alignItems: 'center' }}>
    <Text style={{ color: p.mutedForeground, fontSize: 15, lineHeight: 22 }}>{title}</Text>
    <SurahName number={first.surah} name={first.name} size={46} color={p.ornament} align="center" />
    <Text style={{ color: p.foreground, fontSize: 19, lineHeight: 32, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{first.ayah === last.ayah ? t('home.reading.ayah', { ayah: first.ayah }) : t('home.now.within', { first: first.ayah, last: last.ayah })}</Text>
    <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 21 }}>{formatList([detail, rangeLabel(index, start, end)].filter((x, i, all) => all.indexOf(x) === i))}</Text>
  </View>;
}

/** Days on the leather in rows of a week, the newest row last, a star each: gilded when read, its outline alone while today's waits, struck blind when missed; a small flower where the reading does not fall. `days` are whole weeks; those outside the goal are null. */
export function DayStars({ days, today, label, foot }: { days: ({ date: string; trail: TrailState } | null)[]; today: string; label: string; foot?: ReactNode }) {
  const { palette: p } = useReadingPreferences(), { size, onLayout } = useSize();
  const gap = 5, star = size ? Math.min(44, Math.floor((size.width - gap * 6) / 7)) : 0, base = gild(p).leather.base, last = days.slice(-7);
  const letter = (i: number) => { const day = last[i]?.date; return day ? new Date(`${day}T12:00:00Z`).getUTCDay() as 0 | 1 | 2 | 3 | 4 | 5 | 6 : undefined; };
  return <View style={{ gap: 8 }}>
    <View accessible accessibilityLabel={label} onLayout={onLayout} style={{ gap: 3, alignItems: 'center' }}>
      {star > 0 && <View style={{ flexDirection: 'row', gap }}>{last.map((day, i) => { const on = day?.date === today, name = letter(i);
        return <Text key={i} style={{ width: star, color: on ? p.foreground : p.mutedForeground, fontSize: 12.5, lineHeight: 17, fontWeight: on ? '700' : '400', textAlign: 'center' }}>{name === undefined ? '' : t(`common.weekdays.letter.${name}`)}</Text>; })}</View>}
      {star > 0 && Array.from({ length: days.length / 7 }, (_, week) => <View key={week} style={{ flexDirection: 'row', gap }}>
        {days.slice(week * 7, week * 7 + 7).map((day, i) => !day ? <View key={i} style={{ width: star, height: star }} /> : day.trail === 'off'
          ? <View key={i} style={{ width: star, height: star, padding: star * 0.38, opacity: 0.7 }}><View style={{ flex: 1 }}><Picture source={pictures.flower} /></View></View>
          : <Stamp key={i} name="star" on={day.trail === 'done'} size={star} palette={p} base={base}>{(day.trail === 'today' || day.trail === 'partial') && <Picture source={pictures.khatam.gold} style={{ margin: star * 0.045 }} />}</Stamp>)}
      </View>)}
    </View>
    {foot}
  </View>;
}
/** The surahs of a recurring reading in its medallion's window: in calligraphy, or past two, written plainly. */
export function MedalSurahs({ index, surahs, detail }: { index?: PlanIndex; surahs: number[]; detail: string }) {
  const { palette } = useReadingPreferences(), p = groundPalette(palette, 'leather'), { foil } = gild(palette);
  return <>
    {index && (surahs.length > 2 ? <Text numberOfLines={4} style={{ color: foil, fontSize: 19, lineHeight: 32, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{formatList(surahs.map((n) => index.surahNames[n]))}</Text>
      : surahs.map((n) => <SurahName key={n} number={n} name={index.surahNames[n]} size={surahs.length > 1 ? 34 : 42} color={foil} align="center" />))}
    <Text maxFontSizeMultiplier={1.15} numberOfLines={2} style={{ color: p.foreground, fontSize: 15, lineHeight: 23, textAlign: 'center' }}>{detail}</Text>
  </>;
}

const s = StyleSheet.create({ clasp: { height: 56, minWidth: 214, paddingHorizontal: 44, alignItems: 'center', justifyContent: 'center' } });
