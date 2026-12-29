import { memo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { star } from '@/components/craft/art';
import { BrushStroke } from '@/components/craft/marks';
import { page, PageBar, Row, RowGroup } from '@/components/craft/page';
import { OnSurface } from '@/components/craft/surface';
import { ArchPanel } from '@/components/craft/panels';
import { useGroundPalette } from '@/components/gilding/context';
import { DAY, DayArch } from '@/components/gilding/pieces';
import { Alert, Button } from '@/components/ui';
import { useEmbedded } from '@/components/embedded';
import { readerShape, withAlpha } from '@/features/quran-reader/design';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-chrome';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { gild } from '@/features/quran-reader/gilding';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { formatDate, formatList, t } from '@/i18n';
import { alertIcons, effectiveAlert, hijriLabel } from './format';
import { alertsSupported } from './notifications';
import { placeName } from './place';
import { AlertSheet, LocationSheet, useLocate } from './prayer-sheets';
import { usePrayers, useNow } from './provider';
import { RamadanRow } from '@/features/ramadan/ramadan-card';
import { qiblaBearing, windOf } from './qibla';
import type { PrayerLocation, PrayerState } from './settings';
import { sunPath } from './sheet';
import { clock, countdown, dayOf, dayTimes, PRAYERS, prayerWindow, shiftDay, type PrayerId } from './times';

type Sheet = 'location' | { alert: PrayerId };

/**
 * The prayer times at the chosen place: the next prayer with the time left, in the day's arch
 * (gilded as the day goes; in the other design, a window on the sun's road), then any day's six
 * times, week by week, each opening its alert, and the ways to the qibla and to the settings'
 * «الصلاة» tab, which holds the alerts, the athan and the calculation.
 */
export function PrayersScreen({ onScrolled }: { /** On the home screen: whether the arch has gone under the head it hangs from. */ onScrolled?: (scrolled: boolean) => void }) {
  const { palette: p } = useReadingPreferences();
  const { state, ready, error } = usePrayers();
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const embedded = useEmbedded();
  const Frame = embedded ? View : SafeAreaView;
  const placed = ready && !!state.location, choose = () => setSheet('location');
  const hero = !ready ? null : state.location ? <NextPrayer /> : <LocationSetup onChoose={choose} />;
  const body = <>
    {error && <Alert variant="destructive" palette={p}>{t('prayers.storageError')}</Alert>}
    {!p.gilding && hero}
    {placed && <DayTimes onAlert={(prayer) => setSheet({ alert: prayer })} />}
    {ready && <Links />}
  </>;
  const back = { label: t('common.backToReading'), text: t('common.mushaf'), onPress: () => router.dismissTo('/') };
  return <Frame style={{ flex: 1, backgroundColor: p.background }}>
    {!embedded && <PageBar title={t('prayers.title')} palette={p} flush back={back} actions={p.gilding && state.location ? <View style={{ maxWidth: '45%' }}><PlaceLink location={state.location} onPress={choose} palette={p} /></View> : undefined} />}
    {p.gilding ? <ScrollView showsVerticalScrollIndicator={false} scrollEventThrottle={16} onScroll={(event) => onScrolled?.(event.nativeEvent.contentOffset.y > 3)}>
      {hero}
      <View style={[page.content, { paddingTop: 0, gap: 20 }]}>{body}</View>
    </ScrollView> : <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[page.content, embedded && { paddingTop: 14 }]}>
      {placed && <PlaceButton onPress={choose} />}
      {body}
    </ScrollView>}
    {sheet === 'location' && <LocationSheet onClose={() => setSheet(null)} />}
    {typeof sheet === 'object' && sheet && <AlertSheet prayer={sheet.alert} onClose={() => setSheet(null)} />}
  </Frame>;
}

/** What opens from here: the qibla, Ramadan when it is near, and the prayers' settings. */
function Links() {
  const { palette: p } = useReadingPreferences();
  const { state } = usePrayers();
  const rows = <>
    {state.location && <Row palette={p} icon="compass" role="link" title={t('prayers.qibla.title')} detail={t('prayers.qibla.link', { wind: t(`prayers.qibla.winds.${windOf(qiblaBearing(state.location))}`) })} onPress={() => router.push('/qibla')} />}
    <RamadanRow />
    <Row palette={p} icon="settings" role="link" title={t('prayers.settingsLink.title')} detail={t('prayers.settingsLink.detail')}
      onPress={() => router.push({ pathname: '/settings', params: { tab: 'prayers' } })} />
  </>;
  return p.gilding ? <OnSurface><View>{rows}</View></OnSurface> : <RowGroup palette={p}>{rows}</RowGroup>;
}

/** In the head of the page: the place in gold, which opens the choice of another. */
export function PlaceLink({ location, onPress, palette }: { location: PrayerLocation; onPress: () => void; palette: ReaderPalette }) {
  const p = useGroundPalette(palette);
  const place = placeName(location);
  return <Pressable accessibilityRole="button" accessibilityLabel={t('prayers.location.changeLabel', { place })} onPress={onPress} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
    style={({ pressed }) => [s.placeLink, { opacity: pressed ? 0.6 : 1 }]}>
    <ReaderIcon name="map-pin" color={p.ornament} size={16} />
    <Text numberOfLines={1} style={{ flexShrink: 1, color: p.ornament, fontSize: 15, lineHeight: 21 }}>{place}</Text>
    <ReaderIcon name="chevron" color={p.ornament} size={13} />
  </Pressable>;
}

/** The place, at the head of the page in the other design: its name, and the way to change it. */
function PlaceButton({ onPress }: { onPress: () => void }) {
  const { palette: p } = useReadingPreferences();
  const { state } = usePrayers();
  const place = state.location ? placeName(state.location) : '';
  return <Pressable accessibilityRole="button" accessibilityLabel={t('prayers.location.changeLabel', { place })} onPress={onPress} hitSlop={4}
    style={({ pressed }) => [s.place, { opacity: pressed ? 0.7 : 1 }]}>
    <ReaderIcon name="map-pin" color={p.ornament} size={17} />
    <Text numberOfLines={1} style={{ flexShrink: 1, color: p.foreground, fontSize: 16, fontWeight: '600' }}>{place}</Text>
    <View style={[s.change, { borderColor: withAlpha(p.ornament, 0.55) }]}>
      <Text style={{ color: p.foreground, fontSize: 12, fontWeight: '500' }}>{t('prayers.location.change')}</Text>
    </View>
  </Pressable>;
}

/** The arch's rise, and where the sky's path sits in it. */
const RISE = 64;
const SKY = { top: 18, arc: 62, side: 8 };
const SKY_HEIGHT = SKY.top + SKY.arc + 30;
/** Stars in the arch at night, clear of the sun's path: where (a share of the width, a height in the sky) and how large. */
const STARS = [[0.5, 46, 3.4], [0.41, 31, 2.3], [0.6, 34, 2.8], [0.54, 64, 2], [0.45, 60, 2.2], [0.23, 26, 2.6], [0.78, 20, 2.2], [0.69, 4, 1.8]] as const;

/**
 * The sky in the arched window: the day's path, the daylight under its arc, a mark at each time
 * (the next one ringed, those passed filled), and the sun where it is now; stars when it is night.
 * Redrawn each minute, not each second with the countdown.
 */
const Sky = memo(function Sky({ state, day, minute, today, next, width, p }: {
  state: PrayerState; day: string; minute: number; today: boolean; next: PrayerId; width: number; p: ReaderPalette;
}) {
  const times = state.location ? dayTimes(state.location, day, state) : null;
  const sun = times && sunPath(times, { width, ...SKY });
  if (!times || !sun) return <View style={{ height: SKY_HEIGHT }} />;
  const now = minute;
  const night = now < sun.sunrise || now > sun.sunset;
  const daylight = `${sun.line(sun.sunrise, sun.sunset)} L${sun.x(sun.sunset).toFixed(1)} ${sun.horizon} L${sun.x(sun.sunrise).toFixed(1)} ${sun.horizon} Z`;
  const passed = today && now > sun.start ? Math.min(now, sun.end) : null;
  const here = today && now > sun.start && now < sun.end ? { cx: sun.x(now), cy: sun.y(now), up: sun.y(now) <= sun.horizon } : null;
  return <Svg width={width} height={SKY_HEIGHT} aria-hidden>
    <Defs>
      <LinearGradient id="daylight" x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor={p.primary} stopOpacity={night ? 0.07 : 0.18} />
        <Stop offset="1" stopColor={p.primary} stopOpacity={0} />
      </LinearGradient>
    </Defs>
    {night && STARS.map(([share, top, size], i) => <Path key={i} d={star(width * share, top, 4, size, size * 0.38)} fill={withAlpha(p.ornament, 0.7)} />)}
    <Path d={daylight} fill="url(#daylight)" />
    <Line x1={2} y1={sun.horizon} x2={width - 2} y2={sun.horizon} stroke={p.border} strokeWidth={1} />
    <Path d={sun.line(sun.start, sun.end, 64)} stroke={p.border} strokeWidth={1.5} fill="none" />
    {passed && <Path d={sun.line(sun.start, passed, 64)} stroke={p.primary} strokeWidth={2.5} strokeLinecap="round" fill="none" />}
    {PRAYERS.filter((prayer) => Number.isFinite(sun.at(prayer))).map((prayer) => {
      const time = sun.at(prayer), done = today && time <= now, isNext = prayer === next;
      return <Circle key={prayer} cx={sun.x(time)} cy={sun.y(time)} r={isNext ? 5.5 : 3.8}
        fill={done ? p.primary : p.card} stroke={done || isNext ? p.primary : p.mutedForeground} strokeWidth={isNext ? 2.2 : 1.5} />;
    })}
    {/* Drawn in the SVG, whose coordinates the app's right-to-left layout does not mirror. */}
    {here?.up && <Circle cx={here.cx} cy={here.cy} r={17} fill={p.ornament} opacity={0.2} />}
    {here && (here.up
      ? <Circle cx={here.cx} cy={here.cy} r={8} fill={p.ornament} stroke={p.card} strokeWidth={2} />
      : <Circle cx={here.cx} cy={here.cy} r={5.5} fill={p.card} stroke={p.ornament} strokeWidth={2} />)}
  </Svg>;
});

/** The next prayer, its time and the time left, to the second. After Isha, the next day's Fajr. */
function useNextPrayer() {
  const { state } = usePrayers();
  const now = useNow(1000);
  if (!state.location) return null;
  const { current, next } = prayerWindow(state.location, now, state);
  return next && { now, current, next, name: t(`prayers.names.${next.prayer}`), time: clock(next.at), left: countdown(now, next.at) };
}

function NextPrayer() {
  const { palette: p } = useReadingPreferences();
  return p.gilding ? <NextInArch /> : <DayWindow />;
}

/** The width of the day's arch: the page's, as the mushaf's cover on «اليوم». */
const useArchWidth = () => Math.min(useWindowDimensions().width, 460);

/** The next prayer in the day's arch, gilded as far as the day has gone: the whole of it from Isha on, bare again after midnight. */
function NextInArch() {
  const { palette: p } = useReadingPreferences();
  const width = useArchWidth();
  const next = useNextPrayer();
  if (!next) return null;
  const { now, current, next: coming, name, time, left } = next;
  const { foil, hide, hideMuted } = gild(p), today = dayOf(now), k = width / DAY.width;
  // What has come of today: nothing until Fajr, everything once Isha has.
  const passed = coming.day !== today ? PRAYERS.length : PRAYERS.indexOf(coming.prayer);
  const share = current ? (now.getTime() - current.at.getTime()) / Math.max(1, coming.at.getTime() - current.at.getTime()) : 0;
  return <View accessible accessibilityLabel={t('prayers.next.spoken', { prayer: name, time, countdown: left })} style={{ alignSelf: 'center' }}>
    <DayArch width={width} passed={passed} share={Math.floor(share * 3) / 3} palette={p}>
      <Text style={{ color: hideMuted, fontSize: 14.5, lineHeight: 22 }}>{coming.prayer === 'sunrise' ? t('prayers.next.sunriseLabel') : t('prayers.next.label')}</Text>
      <Text numberOfLines={1} style={[s.gilded, { color: foil, fontSize: 40 * k, lineHeight: 62 * k, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }]}>{name}</Text>
      <Text style={{ color: hide, fontSize: 27, lineHeight: 34, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{time}</Text>
      <View style={[s.left, { marginTop: 2 }]}>
        <Text style={{ color: hideMuted, fontSize: 15, lineHeight: 24 }}>{t('prayers.next.in')}</Text>
        <Text style={{ color: hide, fontSize: 17, lineHeight: 24, fontVariant: ['tabular-nums'] }}>{left}</Text>
      </View>
    </DayArch>
  </View>;
}

/**
 * The window: the sky with the sun's path in the arch, then the next prayer and its time, the time
 * left to the second. After Isha, the next day's.
 */
function DayWindow() {
  const { palette: p } = useReadingPreferences();
  const { state } = usePrayers();
  const [width, setWidth] = useState(0);
  const coming = useNextPrayer();
  if (!coming) return null;
  const { now, next, name, time, left } = coming;
  const today = next.day === dayOf(now);
  return <ArchPanel palette={p} rise={RISE} contentStyle={s.window}>
    <View onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}>
      <Sky state={state} day={next.day} minute={Math.floor(now.getTime() / 60_000) * 60_000} today={today} next={next.prayer} width={width} p={p} />
    </View>
    <View accessible accessibilityLabel={t('prayers.next.spoken', { prayer: name, time, countdown: left })} style={s.next}>
      <Text style={{ color: p.mutedForeground, fontSize: 13, textAlign: 'center' }}>{next.prayer === 'sunrise' ? t('prayers.next.sunriseLabel') : t('prayers.next.label')}</Text>
      <View style={s.nextName}>
        <Text numberOfLines={1} style={{ flexShrink: 1, color: p.foreground, fontSize: 34, lineHeight: 56, fontFamily: 'ReaderNaskhBold' }}>{name}</Text>
        <Text style={{ color: p.foreground, fontSize: 34, lineHeight: 56, fontFamily: 'ReaderNaskhBold' }}>{time}</Text>
      </View>
      <View style={s.left}>
        <Text style={{ color: p.mutedForeground, fontSize: 14 }}>{t('prayers.next.in')}</Text>
        <Text style={{ color: p.primary, fontSize: 22, lineHeight: 30, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{left}</Text>
      </View>
    </View>
  </ArchPanel>;
}

/** Before a place is chosen: the window's sky with the sun's path waiting, and the two ways to set the place. */
function LocationSetup({ onChoose }: { onChoose: () => void }) {
  const { palette: p } = useReadingPreferences();
  const locate = useLocate();
  const arch = useArchWidth();
  const [width, setWidth] = useState(0);
  const actions = <>
    <Text style={{ alignSelf: 'center', color: p.mutedForeground, fontSize: 14, lineHeight: 22, textAlign: 'center', maxWidth: 300 }}>{t('prayers.location.emptyText')}</Text>
    <View style={s.setupActions}>
      <Button palette={p} icon="locate" block disabled={locate.busy} onPress={() => void locate.run()}>{locate.busy ? t('prayers.location.locating') : t('prayers.location.useMine')}</Button>
      <Button palette={p} variant="outline" icon="search" block onPress={onChoose}>{t('prayers.location.chooseCity')}</Button>
    </View>
    {!!locate.message && <Alert variant="destructive" palette={p}>{locate.message}</Alert>}
  </>;
  if (p.gilding) return <View>
    <View style={{ alignSelf: 'center' }}><DayArch width={arch} passed={0} share={0} palette={p}>
      <ReaderIcon name="map-pin" color={gild(p).foil} size={34} />
      <Text accessibilityRole="header" style={{ color: gild(p).hide, fontSize: 25, lineHeight: 42, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{t('prayers.location.emptyTitle')}</Text>
    </DayArch></View>
    <View style={[page.content, { paddingVertical: 8, gap: 8 }]}>{actions}</View>
  </View>;
  return <ArchPanel palette={p} rise={RISE} contentStyle={s.setup}>
    <View onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))} style={{ alignSelf: 'stretch', height: 96 }}>
      {width > 0 && <Svg width={width} height={96} aria-hidden>
        <Line x1={2} y1={84} x2={width - 2} y2={84} stroke={p.border} strokeWidth={1} />
        <Path d={`M ${width * 0.08} 92 C ${width * 0.2} 88 ${width * 0.24} 18 ${width / 2} 18 C ${width * 0.76} 18 ${width * 0.8} 88 ${width * 0.92} 92`}
          stroke={withAlpha(p.ornament, 0.7)} strokeWidth={1.5} strokeDasharray="1 6" strokeLinecap="round" fill="none" />
      </Svg>}
      {/* Where the sun would stand at noon; centred, so the same from either side. */}
      {width > 0 && <View style={[s.pin, { left: width / 2 - 24, backgroundColor: p.card, borderColor: withAlpha(p.ornament, 0.7) }]}>
        <ReaderIcon name="map-pin" color={p.ornament} size={22} />
      </View>}
    </View>
    <Text accessibilityRole="header" style={{ color: p.foreground, fontSize: 22, lineHeight: 36, fontFamily: 'ReaderNaskhBold', textAlign: 'center', marginTop: 4 }}>{t('prayers.location.emptyTitle')}</Text>
    {actions}
  </ArchPanel>;
}

/**
 * Weeks start on Monday, as Morocco's calendars do (the app's dates are formatted for ar-MA).
 * Days are 'YYYY-MM-DD'; their weekday does not depend on the time zone.
 */
const FIRST_WEEKDAY = 1;
/** How many weeks back and ahead the times can be browsed. */
const WEEK_LIMIT = 52;
const weekday = (day: string) => new Date(`${day}T12:00:00Z`).getUTCDay();
const WEEKDAYS = ['d0', 'd1', 'd2', 'd3', 'd4', 'd5', 'd6'] as const;
const weekStart = (day: string) => shiftDay(day, -((weekday(day) - FIRST_WEEKDAY + 7) % 7));
const weeksBetween = (from: string, to: string) => Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / (7 * 86_400_000));
const yearOf = (day: string) => day.slice(0, 4);

/** The times of any day: its date in both calendars, the week it is in to choose another from, then its six times. */
function DayTimes({ onAlert }: { onAlert: (prayer: PrayerId) => void }) {
  const { palette: p } = useReadingPreferences();
  const { state } = usePrayers();
  const now = useNow(30_000);
  // Without a choice, the day shown is today, also past midnight.
  const [chosen, setChosen] = useState<string | null>(null);
  if (!state.location) return null;
  const today = dayOf(now);
  const day = chosen ?? today;
  const start = weekStart(day);
  const days = Array.from({ length: 7 }, (_, i) => shiftDay(start, i));
  const offset = weeksBetween(weekStart(today), start);
  const isToday = day === today;
  const choose = (next: string) => setChosen(next === today ? null : next);
  const times = dayTimes(state.location, day, state);
  const { current, next } = prayerWindow(state.location, now, state);
  return <View style={{ gap: 10 }}>
    <View style={s.dayHeading}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text accessibilityRole="header" accessibilityLiveRegion="polite" numberOfLines={2} style={{ color: p.foreground, fontSize: 20, lineHeight: 34, fontFamily: 'ReaderNaskhBold' }}>
          {formatDate(day, { weekday: 'long', day: 'numeric', month: 'long', ...(yearOf(day) === yearOf(today) ? {} : { year: 'numeric' }) })}
        </Text>
        <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 21 }}>{hijriLabel(day, state.hijriOffset)}</Text>
      </View>
      {!isToday && <Button size="sm" variant="outline" palette={p} icon="undo" label={t('prayers.week.backToToday')} onPress={() => setChosen(null)}>{t('prayers.week.today')}</Button>}
    </View>
    <View style={s.week}>
      <WeekArrow icon="chevron-right" label={t('prayers.week.previous')} disabled={offset <= -WEEK_LIMIT} onPress={() => choose(shiftDay(day, -7))} />
      <View accessibilityRole="tablist" style={s.days}>
        {days.map((d) => {
          const selected = d === day, isTodayPill = d === today;
          const label = formatDate(d, { weekday: 'long', day: 'numeric', month: 'long' });
          return <Pressable key={d} accessibilityRole="tab" accessibilityState={{ selected }} aria-selected={selected}
            accessibilityLabel={isTodayPill ? t('prayers.week.todayLabel', { date: label }) : label} onPress={() => choose(d)}
            style={({ pressed }) => [s.day, { opacity: pressed && !selected ? 0.6 : 1 }]}>
            <Text numberOfLines={1} style={{ color: isTodayPill ? p.ornament : p.mutedForeground, fontSize: 12, lineHeight: 18, fontWeight: isTodayPill ? '700' : '500' }}>{t(`prayers.week.days.${WEEKDAYS[weekday(d)]}`)}</Text>
            <Text style={{ color: selected ? p.foreground : p.mutedForeground, fontSize: 18, lineHeight: 26, fontWeight: selected ? '700' : '500' }}>{String(Number(d.slice(8)))}</Text>
            <BrushStroke on={selected} width={26} color={p.ornament} />
          </Pressable>;
        })}
      </View>
      <WeekArrow icon="chevron" label={t('prayers.week.next')} disabled={offset >= WEEK_LIMIT} onPress={() => choose(shiftDay(day, 7))} />
    </View>
    <View>
      {PRAYERS.map((prayer) => {
        const at = times[prayer], valid = Number.isFinite(at.getTime());
        const isCurrent = isToday && current?.day === today && current.prayer === prayer;
        return <TimeRow key={prayer} prayer={prayer} time={valid ? clock(at) : '—'} current={isCurrent} next={next?.day === day && next.prayer === prayer}
          past={isToday && !isCurrent && valid && at.getTime() <= now.getTime()} onAlert={() => onAlert(prayer)} />;
      })}
    </View>
  </View>;
}

/** One of the day's times: its name, the time, and its alert, which it opens. Gold for the one to come, dimmed once another has followed it. */
function TimeRow({ prayer, time, current, next, past, onAlert }: { prayer: PrayerId; time: string; current: boolean; next: boolean; past: boolean; onAlert: () => void }) {
  const { palette: p } = useReadingPreferences();
  const { state } = usePrayers();
  // With alerts off, each bell still shows its setting, dimmed.
  const kind = effectiveAlert(state.alerts[prayer]), on = state.enabled && kind !== 'off';
  const alert = state.enabled ? t(`prayers.alerts.kinds.${kind}`) : t('prayers.today.alertsOff'), name = t(`prayers.names.${prayer}`);
  const spoken = t('prayers.today.row', { prayer: name, time, alert });
  const ink = next ? p.ornament : past ? p.mutedForeground : p.foreground;
  return <Pressable accessibilityRole={alertsSupported ? 'button' : undefined} disabled={!alertsSupported} onPress={onAlert}
    accessibilityLabel={current ? formatList([spoken, t('prayers.today.current')]) : spoken} accessibilityHint={alertsSupported ? t('prayers.today.alertLabel', { prayer: name, alert }) : undefined}
    style={({ pressed }) => [s.time, { opacity: pressed ? 0.6 : 1 }]}>
    <Text numberOfLines={1} style={{ flex: 1, minWidth: 0, color: ink, fontSize: 20, lineHeight: 32, fontFamily: 'ReaderNaskhBold' }}>{name}</Text>
    <Text numberOfLines={1} style={{ color: ink, fontSize: 21, lineHeight: 30, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{time}</Text>
    {alertsSupported && <ReaderIcon name={alertIcons[kind]} color={on ? p.ornament : withAlpha(p.mutedForeground, 0.7)} size={19} />}
  </Pressable>;
}

function WeekArrow({ icon, label, disabled, onPress }: { icon: 'chevron' | 'chevron-right'; label: string; disabled: boolean; onPress: () => void }) {
  const { palette: p } = useReadingPreferences();
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} hitSlop={6} onPress={onPress}
    style={({ pressed }) => [s.arrow, { opacity: disabled ? 0.3 : pressed ? 0.6 : 1 }]}>
    <ReaderIcon name={icon} color={p.mutedForeground} size={18} />
  </Pressable>;
}

const s = StyleSheet.create({
  place: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40, alignSelf: 'flex-start' },
  change: { paddingHorizontal: 10, paddingVertical: 2, borderRadius: readerShape.pill, borderWidth: 1 },
  window: { paddingTop: 16, paddingHorizontal: 14, paddingBottom: 18 },
  next: { alignItems: 'center', marginTop: -2 },
  nextName: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', gap: 14 },
  left: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', gap: 6, marginTop: -6 },
  setup: { alignItems: 'center', gap: 8, paddingTop: 32, paddingBottom: 22 },
  pin: { position: 'absolute', top: 18 - 24, width: 48, height: 48, borderRadius: 24, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  setupActions: { alignSelf: 'stretch', gap: 8, marginTop: 10 },
  dayHeading: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  week: { flexDirection: 'row', alignItems: 'center', marginHorizontal: -6 },
  arrow: { width: 30, height: 48, alignItems: 'center', justifyContent: 'center' },
  days: { flex: 1, flexDirection: 'row' },
  day: { flex: 1, minWidth: 0, alignItems: 'center', paddingTop: 4 },
  time: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 50 },
  placeLink: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', maxWidth: '100%', gap: 5 },
  gilded: { textShadowColor: '#00000088', textShadowOffset: { width: 0, height: 1.5 }, textShadowRadius: 2 },
});
