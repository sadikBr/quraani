import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { BrushStroke } from '@/components/craft/marks';
import { page, PageBar, Row } from '@/components/craft/page';
import { OnSurface } from '@/components/craft/surface';
import { useGroundPalette } from '@/components/gilding/context';
import { DAY, DayArch } from '@/components/gilding/pieces';
import { Alert, Button } from '@/components/ui';
import { useEmbedded } from '@/components/embedded';
import { withAlpha } from '@/features/quran-reader/design';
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
import { AlarmsLink } from '@/features/alarms/alarms-screen';
import { FastingLink } from '@/features/fasting/fasting-rows';
import { RamadanRow } from '@/features/ramadan/ramadan-card';
import { qiblaBearing, windOf } from './qibla';
import type { PrayerLocation } from './settings';
import { clock, countdown, dayOf, dayTimes, PRAYERS, prayerWindow, shiftDay, type PrayerId } from './times';

type Sheet = 'location' | { alert: PrayerId };

/**
 * The prayer times at the chosen place: the next prayer with the time left, in the day's arch
 * (gilded as the day goes), then any day's six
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
    
    {placed && <DayTimes onAlert={(prayer) => setSheet({ alert: prayer })} />}
    {ready && <Links />}
  </>;
  const back = { label: t('common.backToReading'), text: t('common.mushaf'), onPress: () => router.dismissTo('/') };
  return <Frame style={{ flex: 1, backgroundColor: p.background }}>
    {!embedded && <PageBar title={t('prayers.title')} palette={p} flush back={back} actions={state.location ? <View style={{ maxWidth: '45%' }}><PlaceLink location={state.location} onPress={choose} palette={p} /></View> : undefined} />}
    <ScrollView showsVerticalScrollIndicator={false} scrollEventThrottle={16} onScroll={(event) => onScrolled?.(event.nativeEvent.contentOffset.y > 3)}>
      {hero}
      <View style={[page.content, { paddingTop: 0, gap: 20 }]}>{body}</View>
    </ScrollView>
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
    <FastingLink />
    <AlarmsLink />
    <Row palette={p} icon="settings" role="link" title={t('prayers.settingsLink.title')} detail={t('prayers.settingsLink.detail')}
      onPress={() => router.push('/prayer-settings')} />
  </>;
  return <OnSurface><View>{rows}</View></OnSurface>;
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




/** The next prayer, its time and the time left, to the second. After Isha, the next day's Fajr. */
function useNextPrayer() {
  const { state } = usePrayers();
  const now = useNow(1000);
  if (!state.location) return null;
  const { current, next } = prayerWindow(state.location, now, state);
  return next && { now, current, next, name: t(`prayers.names.${next.prayer}`), time: clock(next.at), left: countdown(now, next.at) };
}

function NextPrayer() {
  return <NextInArch />;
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


/** Before a place is chosen: the window's sky with the sun's path waiting, and the two ways to set the place. */
function LocationSetup({ onChoose }: { onChoose: () => void }) {
  const { palette: p } = useReadingPreferences();
  const locate = useLocate();
  const arch = useArchWidth();
  const actions = <>
    <Text style={{ alignSelf: 'center', color: p.mutedForeground, fontSize: 14, lineHeight: 22, textAlign: 'center', maxWidth: 300 }}>{t('prayers.location.emptyText')}</Text>
    <View style={s.setupActions}>
      <Button palette={p} icon="locate" block disabled={locate.busy} onPress={() => void locate.run()}>{locate.busy ? t('prayers.location.locating') : t('prayers.location.useMine')}</Button>
      <Button palette={p} variant="outline" icon="search" block onPress={onChoose}>{t('prayers.location.chooseCity')}</Button>
    </View>
    {!!locate.message && <Alert variant="destructive" palette={p}>{locate.message}</Alert>}
  </>;
  return <View>
    <View style={{ alignSelf: 'center' }}><DayArch width={arch} passed={0} share={0} palette={p}>
      <ReaderIcon name="map-pin" color={gild(p).foil} size={34} />
      <Text accessibilityRole="header" style={{ color: gild(p).hide, fontSize: 25, lineHeight: 42, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{t('prayers.location.emptyTitle')}</Text>
    </DayArch></View>
    <View style={[page.content, { paddingVertical: 8, gap: 8 }]}>{actions}</View>
  </View>;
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
  next: { alignItems: 'center', marginTop: -2 },
  left: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', gap: 6, marginTop: -6 },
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
