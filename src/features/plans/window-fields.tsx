import { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { Setting } from '@/components/craft/surface';
import { IconSeal } from '@/components/gilding/sheet';
import { Line, WordButton } from '@/components/gilding/lines';
import { Chip, CheckMark } from '@/components/ui';
import { withAlpha } from '@/features/quran-reader/design';
import { ReaderIcon, type ReaderIconName } from '@/features/quran-reader/components/ui/reader-icon';
import { formatList, t } from '@/i18n';
import { useDayClock, type DayClock } from '../prayers/day-clock';
import { placeName } from '../prayers/place';
import { LocationSheet } from '../prayers/prayer-sheets';
import { usePrayers } from '../prayers/provider';
import { PrayerSheet, SunMark } from '../prayers/sheet';
import { dayTimes, PRAYERS, type PrayerId } from '../prayers/times';
import { Segments } from '../quran-reader/components/ui/reader-chrome';
import { useReadingPreferences } from '../quran-reader/state/reading-preferences-provider';
import { addDays, DAY_MINUTES, minuteText, textMinute } from './dates';
import { PlanDateField } from './plan-date-field';
import { followsPrayers, inWindow, windowCrosses, windowSpan } from './reading-window';
import { calendarWeekday } from './recurring';
import type { ReadingWindow } from './types';

/** An end of a window: a minute of the day, or a prayer. */
type End = number | PrayerId;
type Side = 'from' | 'to';
/** About when a prayer comes, while no place says when. */
const ABOUT: Record<PrayerId, number> = { fajr: 330, sunrise: 420, dhuhr: 780, asr: 960, maghrib: 1110, isha: 1200 };
const prayerIcons: Record<PrayerId, ReaderIconName> = { fajr: 'moon-star', sunrise: 'sunrise', dhuhr: 'sun', asr: 'sun', maghrib: 'sunset', isha: 'moon' };
/** The night belongs to the day after it: a window that opens with it opens on the eve. */
const opensNight = (window: ReadingWindow) => window.fromPrayer === 'maghrib' || window.fromPrayer === 'isha';
/** From maghrib to maghrib: the day itself, as it is counted, its night first. */
const isMaghribDay = (window: ReadingWindow | undefined) => window?.fromPrayer === 'maghrib' && window.toPrayer === 'maghrib';

function makeWindow(from: End, to: End, eve: boolean, day: string, clock: DayClock): ReadingWindow {
  const minute = (end: End) => typeof end === 'number' ? end : (clock(end, day) ?? ABOUT[end]) % DAY_MINUTES;
  const window: ReadingWindow = { from: minute(from), to: minute(to), ...(typeof from === 'string' ? { fromPrayer: from } : {}), ...(typeof to === 'string' ? { toPrayer: to } : {}), ...(eve ? { eve } : {}) };
  // From a prayer to itself is a day, never nothing.
  return followsPrayers(window) && window.from === window.to ? { ...window, to: (window.to + DAY_MINUTES - 1) % DAY_MINUTES } : window;
}
const endOf = (window: ReadingWindow, side: Side): End => (side === 'from' ? window.fromPrayer : window.toPrayer) ?? window[side];
/** The hours first offered: three, from the goal's usual time. */
const firstWindow = (hour: number): ReadingWindow => ({ from: hour * 60, to: (hour * 60 + 180) % DAY_MINUTES });
/** A reminder's time kept in the window: at its start, when it falls outside. */
export const timeInWindow = (window: ReadingWindow | undefined, time: string, day: string) => !window || window.from === window.to || inWindow(window, textMinute(time), day) ? time : minuteText(window.from);
/** What keeps a window from being saved, in words. */
export function useWindowError(window: ReadingWindow | undefined) {
  const { state } = usePrayers();
  return window && window.from === window.to ? t('recurring.window.same') : followsPrayers(window) && !state.location ? t('recurring.window.needsPlace') : '';
}

/**
 * When a recurring reading is open: all day, from maghrib to maghrib, or from any hour or prayer to
 * any other. Its two ends stand on a line, each under its star, and a tap on one chooses it.
 * `day`: the next day it is read on, whose times are shown; `days`: the weekdays chosen.
 */
export function WindowFields({ window, usualHour, day, days, onChange }: { window: ReadingWindow | undefined; usualHour: number; day: string; days: number[]; onChange: (window: ReadingWindow | undefined) => void }) {
  const { palette: p } = useReadingPreferences();
  const clock = useDayClock();
  const maghrib = isMaghribDay(window);
  const choices = [
    { label: t('recurring.window.wholeDay'), on: !window, value: () => undefined },
    { label: t('recurring.window.maghrib'), on: maghrib, value: () => makeWindow('maghrib', 'maghrib', true, day, clock) },
    { label: t('recurring.window.other'), on: !!window && !maghrib, value: () => firstWindow(usualHour) },
  ];
  return <Setting title={t('recurring.window.title')} under palette={p}>
    <View accessibilityRole="radiogroup" accessibilityLabel={t('recurring.window.title')} style={s.chips}>{choices.map(({ label, on, value }) =>
      <Chip key={label} palette={p} label={label} selected={on} accessibilityRole="radio" onPress={() => { if (!on) onChange(value()); }} />)}</View>
    {window && <Ends window={window} day={day} days={days} clock={clock} onChange={onChange} />}
  </Setting>;
}

function Ends({ window, day, days, clock, onChange }: { window: ReadingWindow; day: string; days: number[]; clock: DayClock; onChange: (window: ReadingWindow) => void }) {
  const { palette: p } = useReadingPreferences();
  const { state } = usePrayers();
  const [choosing, setChoosing] = useState<Side | 'place'>();
  const maghrib = isMaghribDay(window), same = window.from === window.to, span = windowSpan(window, day, clock), crosses = !same && windowCrosses(window, day, clock);
  const placed = !!state.location, prayers = followsPrayers(window);
  const weekday = (date: string) => t(`common.weekdays.long.${calendarWeekday(date) as 0}`);
  /** The day an end falls on, when the window touches two: by its name for a reading of one weekday. */
  const dayName = (minute: number) => {
    const away = Math.floor(minute / DAY_MINUTES);
    if (!crosses) return '';
    if (days.length === 1) return weekday(addDays(day, away));
    if (days.length === 7) return away > Math.floor(span.start / DAY_MINUTES) ? t('recurring.window.dayAfter') : '';
    return t(`recurring.window.${away < 0 ? 'dayBefore' : away ? 'dayAfter' : 'sameDay'}`);
  };
  const choose = (side: Side, end: End) => {
    const next = makeWindow(side === 'from' ? end : endOf(window, 'from'), side === 'to' ? end : endOf(window, 'to'), false, day, clock);
    const eve = isMaghribDay(next) || (opensNight(next) === opensNight(window) ? window.eve : opensNight(next));
    onChange(eve ? { ...next, eve } : next);
  };
  const end = (side: Side) => {
    const value = endOf(window, side), minute = side === 'from' ? span.start : span.end, time = minuteText(((minute % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES);
    const name = typeof value === 'string' ? t(`prayers.names.${value}`) : minuteText(value), under = [dayName(minute), ...(typeof value === 'string' && placed ? [time] : [])].filter(Boolean).join(' · ');
    return <Pressable accessibilityRole="button" accessibilityLabel={formatList([t(`recurring.window.${side}`), name, ...(under ? [under] : [])])} onPress={() => setChoosing(side)} style={({ pressed }) => [s.end, { opacity: pressed ? 0.6 : 1 }]}>
      <IconSeal icon={typeof value === 'string' ? prayerIcons[value] : 'clock'} on size={50} palette={p} />
      <View style={s.side}><Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 21 }}>{t(`recurring.window.${side}`)}</Text><ReaderIcon name="chevron-down" color={p.mutedForeground} size={14} /></View>
      <Text style={{ color: p.foreground, fontSize: 23, lineHeight: 36, fontFamily: typeof value === 'string' ? 'ReaderNaskhBold' : 'UiNumericSemiBold' }}>{name}</Text>
      {!!under && <Text style={{ color: p.ornament, fontSize: 14.5, lineHeight: 22, fontWeight: '600', textAlign: 'center' }}>{under}</Text>}
    </Pressable>;
  };
  return <View style={{ gap: 14 }}>
    <View style={s.ends}>{end('from')}<View style={[s.line, { backgroundColor: withAlpha(p.ornament, 0.55) }]} />{end('to')}</View>
    {crosses && !maghrib && days.length < 7 && <Segments palette={p} value={span.start < 0 ? 'eve' : 'day'} onChange={(value) => { const { eve: _, ...rest } = window; onChange(value === 'eve' ? { ...rest, eve: true } : rest); }}
      options={(['eve', 'day'] as const).map((value) => ({ value, label: days.length === 1 ? t('recurring.window.opens', { day: weekday(value === 'eve' ? addDays(day, -1) : day) }) : t(value === 'eve' ? 'recurring.window.opensBefore' : 'recurring.window.opensSame') }))} />}
    <View accessibilityLiveRegion="polite" style={{ alignItems: 'center' }}>
      <Text style={{ color: same ? p.destructive : p.mutedForeground, fontSize: 14, lineHeight: 22, textAlign: 'center' }}>{same ? t('recurring.window.same') : !prayers ? t('recurring.window.note') : state.location ? t('recurring.window.followsPrayers', { place: placeName(state.location) }) : t('recurring.window.needsPlace')}</Text>
      {prayers && !placed && <WordButton icon="map-pin" palette={p} onPress={() => setChoosing('place')}>{t('recurring.window.choosePlace')}</WordButton>}
    </View>
    {choosing === 'place' && <LocationSheet onClose={() => setChoosing(undefined)} />}
    {(choosing === 'from' || choosing === 'to') && <EndSheet side={choosing} value={endOf(window, choosing)} minute={window[choosing]} day={day} onChoose={(value) => choose(choosing, value)} onClose={() => setChoosing(undefined)} />}
  </View>;
}

/** Where a window begins or ends: at a prayer, each with its time and where the sun stands at it, or at an hour. */
function EndSheet({ side, value, minute, day, onChoose, onClose }: { side: Side; value: End; minute: number; day: string; onChoose: (value: End) => void; onClose: () => void }) {
  const { palette: p } = useReadingPreferences();
  const { state } = usePrayers();
  const clock = useDayClock(), times = state.location && dayTimes(state.location, day, state);
  const take = (next: End) => { onChoose(next); onClose(); };
  return <PrayerSheet title={t(`recurring.window.${side}Sheet`)} onClose={onClose}>
    <View accessibilityRole="radiogroup" accessibilityLabel={t(`recurring.window.${side}Sheet`)}>
      {PRAYERS.map((prayer) => {
        const on = value === prayer, name = t(`prayers.names.${prayer}`), at = clock(prayer, day), time = at === undefined ? '' : minuteText(at % DAY_MINUTES);
        return <Line key={prayer} role="radio" checked={on} chevron={false} palette={p} title={name} tone={on ? p.ornament : undefined} label={time ? formatList([name, time]) : name} onPress={() => take(prayer)}
          leading={<CheckMark checked={on} palette={p} radio />}
          end={times && <View style={s.time}><SunMark times={times} prayer={prayer} palette={p} tone={on ? p.ornament : undefined} /><Text style={{ minWidth: 48, color: on ? p.ornament : p.mutedForeground, fontSize: 16, lineHeight: 24, fontFamily: 'UiNumericSemiBold', textAlign: 'center' }}>{time}</Text></View>} />;
      })}
      <Line role="radio" checked={typeof value === 'number'} chevron={false} last palette={p} title={t('recurring.window.atTime')} tone={typeof value === 'number' ? p.ornament : undefined} onPress={() => onChoose(minute)}
        leading={<CheckMark checked={typeof value === 'number'} palette={p} radio />} />
    </View>
    {typeof value === 'number' && <PlanDateField label={t('recurring.window.time')} mode="time" value={minuteText(value)}
      onChange={(text) => { if (Platform.OS === 'android') take(textMinute(text)); else onChoose(textMinute(text)); }} />}
  </PrayerSheet>;
}

/** When a goal's reminder comes: with the opening of its window, or at an hour; without a window, at an hour. */
export function ReminderTime({ window, atStart, time, onAtStart, onTime }: { window: ReadingWindow | undefined; atStart: boolean; time: string; onAtStart: (atStart: boolean) => void; onTime: (time: string) => void }) {
  const { palette: p } = useReadingPreferences();
  return <View style={{ gap: 14 }}>
    {window && <Segments palette={p} value={atStart ? 'start' : 'time'} onChange={(value) => onAtStart(value === 'start')} options={[{ value: 'start', label: t('recurring.window.reminderAtStart') }, { value: 'time', label: t('recurring.window.reminderAtTime') }]} />}
    {!(window && atStart) && <PlanDateField label={t('goals.reminder.time')} mode="time" value={time} onChange={onTime} />}
  </View>;
}

const s = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  ends: { flexDirection: 'row', alignItems: 'flex-start', marginTop: 10 },
  end: { flex: 1, minWidth: 0, alignItems: 'center' },
  side: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 },
  line: { width: '24%', height: 1.5, borderRadius: 1, marginTop: 24 },
  time: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
