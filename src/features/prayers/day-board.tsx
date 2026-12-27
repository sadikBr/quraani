import { memo, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import { ArabicText as Text } from '@/components/arabic-text';
import { star } from '@/components/craft/art';
import { LeatherPanel } from '@/components/gilding/boards';
import { useSize, useSvgId } from '@/components/gilding/metal';
import { Picture } from '@/components/gilding/pieces';
import { pictures } from '@/components/gilding/pictures';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-chrome';
import { withAlpha } from '@/features/quran-reader/design';
import { gild } from '@/features/quran-reader/gilding';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { formatDate, formatList, t } from '@/i18n';
import { hijriLabel } from './format';
import { placeName } from './place';
import { usePrayers, useNow } from './provider';
import type { PrayerState } from './settings';
import { sunPath } from './sheet';
import { clock, countdown, dayOf, dayTimes, PRAYERS, prayerWindow, type PrayerId } from './times';

/** The sun's road over the board: its height, what is under it for the night, and the widest it is drawn. */
const ROAD = { top: 34, arc: 168, side: 6 }, NIGHT = 66, WIDEST = 460;
/** The night's stars, outside the road: where (a share of the width, a height) and how large. */
const STARS = [[0.07, 42, 4.4], [0.17, 82, 2.8], [0.05, 124, 2.6], [0.24, 26, 3], [0.93, 46, 3.6], [0.83, 76, 3], [0.95, 120, 2.8], [0.76, 24, 2.6], [0.12, 154, 2.2], [0.88, 150, 2.4]] as const;

/**
 * The day at the head of the prayers page in the gilding design: the sun's road in gold over a
 * board of leather, its six times as beads on it (dots where the day has yet to go), the flower
 * where the sun is; and under its arch the next prayer, its time, and what is left until it.
 */
export function DayBoard({ onPlace }: { onPlace: () => void }) {
  const { palette } = useReadingPreferences();
  return <LeatherPanel palette={palette} flush style={s.board}><DayFace onPlace={onPlace} /></LeatherPanel>;
}

function DayFace({ onPlace }: { onPlace: () => void }) {
  const { palette: p } = useReadingPreferences(), { foil } = gild(p);
  const { state } = usePrayers();
  const now = useNow(1000);
  const { size, onLayout } = useSize();
  if (!state.location) return null;
  const { next } = prayerWindow(state.location, now, state);
  if (!next) return null;
  const today = next.day === dayOf(now), width = size ? Math.min(WIDEST, Math.round(size.width)) : 0;
  const name = t(`prayers.names.${next.prayer}`), time = clock(next.at), left = countdown(now, next.at);
  const date = formatDate(next.day, { weekday: 'long', day: 'numeric', month: 'long' }), place = placeName(state.location);
  return <>
    <Pressable accessibilityRole="button" accessibilityLabel={t('prayers.location.changeLabel', { place })} onPress={onPlace} hitSlop={4} style={({ pressed }) => [s.place, { opacity: pressed ? 0.65 : 1 }]}>
      <ReaderIcon name="map-pin" color={foil} size={17} />
      <Text numberOfLines={1} style={{ flexShrink: 1, color: p.foreground, fontSize: 17, lineHeight: 26, fontWeight: '600' }}>{place}</Text>
      <ReaderIcon name="chevron-down" color={foil} size={16} />
    </Pressable>
    <View onLayout={onLayout} style={{ alignSelf: 'stretch', alignItems: 'center', height: ROAD.top + ROAD.arc + NIGHT }}>
      {width > 0 && <Road state={state} day={next.day} minute={Math.floor(now.getTime() / 60_000) * 60_000} today={today} next={next.prayer} width={width} palette={p} />}
      <View accessible accessibilityLabel={t('prayers.next.spoken', { prayer: name, time, countdown: left })} style={s.under}>
        <Line size={14} color={p.mutedForeground}>{next.prayer === 'sunrise' ? t('prayers.next.sunriseLabel') : t('prayers.next.label')}</Line>
        <Text maxFontSizeMultiplier={1.15} numberOfLines={1} style={{ color: p.foreground, fontSize: 36, lineHeight: 58, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{name}</Text>
        <Text maxFontSizeMultiplier={1.15} style={{ color: foil, fontSize: 30, lineHeight: 36, fontWeight: '700', textAlign: 'center' }}>{time}</Text>
      </View>
      <View aria-hidden style={s.left}>
        <Line size={15} color={p.mutedForeground}>{t('prayers.next.in')}</Line>
        <Text maxFontSizeMultiplier={1.15} style={{ color: p.foreground, fontSize: 21, lineHeight: 30, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{left}</Text>
      </View>
    </View>
    <Line size={14.5} color={p.mutedForeground}>{formatList([today ? date : t('prayers.home.tomorrow', { date }), hijriLabel(next.day, state.hijriOffset)])}</Line>
  </>;
}

const Line = ({ size, color, children }: { size: number; color: string; children: ReactNode }) => <Text maxFontSizeMultiplier={1.3} style={{ color, fontSize: size, lineHeight: size * 1.5, textAlign: 'center' }}>{children}</Text>;

/** Redrawn each minute, not each second with the countdown. */
const Road = memo(function Road({ state, day, minute: now, today, next, width, palette: p }: { state: PrayerState; day: string; minute: number; today: boolean; next: PrayerId; width: number; palette: ReaderPalette }) {
  const id = useSvgId(), { foil, leather } = gild(p);
  const times = state.location ? dayTimes(state.location, day, state) : null, sun = times && sunPath(times, { width, ...ROAD });
  if (!sun) return null;
  const height = ROAD.top + ROAD.arc + NIGHT, night = now < sun.sunrise || now > sun.sunset;
  const reached = today ? Math.min(Math.max(now, sun.start), sun.end) : sun.start, up = today && !night;
  const beads = PRAYERS.filter((prayer) => Number.isFinite(sun.at(prayer))), size = 40;
  return <View pointerEvents="none" aria-hidden style={{ position: 'absolute', top: 0, width, height, direction: 'ltr' }}>
    <Svg width={width} height={height}>
      <Defs><RadialGradient id={`glow${id}`}><Stop offset="0" stopColor={foil} stopOpacity={0.5} /><Stop offset="1" stopColor={foil} stopOpacity={0} /></RadialGradient></Defs>
      {night && STARS.map(([share, top, r], i) => <Path key={i} d={star(width * share, top, 4, r, r * 0.36)} fill={foil} fillOpacity={0.85} />)}
      {reached < sun.end && <Path d={sun.line(reached, sun.end, 120)} stroke={foil} strokeOpacity={0.75} strokeWidth={2.4} strokeDasharray="0.1 7.5" strokeLinecap="round" fill="none" />}
      {reached > sun.start && <Path d={sun.line(sun.start, reached, 120)} stroke={foil} strokeWidth={2.6} strokeLinecap="round" fill="none" />}
      {beads.map((prayer) => {
        const x = sun.x(sun.at(prayer)), y = sun.y(sun.at(prayer)), done = today && sun.at(prayer) <= now, awaited = prayer === next;
        return <Circle key={prayer} cx={x} cy={y} r={awaited ? 7 : 5} fill={done ? foil : leather.base} stroke={foil} strokeWidth={awaited ? 2.6 : 1.8} />;
      })}
      {up && <Circle cx={sun.x(now)} cy={sun.y(now)} r={34} fill={`url(#glow${id})`} />}
      {today && !up && now > sun.start && now < sun.end && <Circle cx={sun.x(now)} cy={sun.y(now)} r={4} fill={withAlpha(foil, 0.9)} />}
    </Svg>
    {up && <View style={{ position: 'absolute', left: sun.x(now) - size / 2, top: sun.y(now) - size / 2, width: size, height: size }}><Picture source={pictures.flower} /></View>}
  </View>;
});

const s = StyleSheet.create({
  board: { alignItems: 'center', paddingTop: 4, paddingBottom: 18, paddingHorizontal: 14 },
  place: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 42, maxWidth: '100%', paddingHorizontal: 10 },
  under: { position: 'absolute', top: 0, height: ROAD.top + ROAD.arc, justifyContent: 'flex-end', alignItems: 'center', left: 60, right: 60 },
  left: { position: 'absolute', top: ROAD.top + ROAD.arc + 18, flexDirection: 'row', alignItems: 'baseline', gap: 7 },
});
