import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { BrushStroke } from '@/components/craft/marks';
import { Row, RowGroup } from '@/components/craft/page';
import { OnSurface, Setting } from '@/components/craft/surface';
import { ClaspButton } from '@/components/gilding/boards';
import { Chip } from '@/components/ui';
import { PlanField, SwitchRow } from '@/features/plans/components';
import { localDate, minuteText, textMinute } from '@/features/plans/dates';
import { PlanDateField } from '@/features/plans/plan-date-field';
import { PrayerPlace, usePlaceError } from '@/features/plans/prayer-place';
import { WeekdayPicker } from '@/features/plans/recurring-components';
import { tryAlarmSound } from '@/features/prayers/athan-native';
import type { DayClock } from '@/features/prayers/day-clock';
import { useNow, usePrayers } from '@/features/prayers/provider';
import { PrayerSheet } from '@/features/prayers/sheet';
import { PRAYERS, type PrayerId } from '@/features/prayers/times';
import { ReaderIcon, Segments } from '@/features/quran-reader/components/ui/reader-chrome';
import { gild } from '@/features/quran-reader/gilding';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { formatList, t } from '@/i18n';
import { ALARM_SOUNDS, NAME_LIMIT, nextRing, OFFSET_LIMIT, OFFSET_STEP, setNow, SNOOZES, type Alarm, type AlarmSound, type AlarmTime } from './alarms';
import { daysLabel, durationLabel, prayerLabel, timeLabel, untilLabel } from './labels';
import { soundKey } from './phone';
import { useAlarms } from './provider';

const TRY_MS = 6000;
type PrayerTime = Extract<AlarmTime, { kind: 'prayer' }>;
/** Kept beside the one in use, so that going from a prayer to an hour and back loses nothing. */
const PRAYER: PrayerTime = { kind: 'prayer', prayer: 'fajr', offset: -30 };

/** Setting an alarm: on the sheet's leather the time it will ring at, as the choices below change it, and the clasp that sets it. */
export function AlarmForm({ alarm, known, onSet, onClose }: { alarm: Alarm; known: boolean; onSet: () => void; onClose: () => void }) {
  const { palette: p } = useReadingPreferences(), { foil, hide, hideMuted } = gild(p);
  const { clock, set, remove } = useAlarms(), { state: { takbir } } = usePrayers();
  const now = useNow(10_000);
  const [draft, setDraft] = useState(alarm);
  const [prayer, setPrayer] = useState<PrayerTime>(alarm.time.kind === 'prayer' ? alarm.time : PRAYER), [minute, setMinute] = useState(alarm.time.kind === 'clock' ? alarm.time.minute : 8 * 60);
  const change = (next: Partial<Alarm>) => setDraft((old) => ({ ...old, ...next }));
  const withPrayer = draft.time.kind === 'prayer', placeError = usePlaceError(withPrayer);
  const choosePrayer = (next: PrayerTime) => { setPrayer(next); change({ time: next }); };
  const chooseMinute = (next: number) => { setMinute(next); change({ time: { kind: 'clock', minute: next } }); };
  // As it will be once set: one that rings once has its day.
  const coming = setNow(draft, now, clock), at = nextRing(coming, now, clock), time = timeLabel(coming, now, clock);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const hush = () => { clearTimeout(timer.current); tryAlarmSound(); };
  useEffect(() => () => { clearTimeout(timer.current); tryAlarmSound(); }, []);
  const chooseSound = (sound: AlarmSound) => { change({ sound }); hush(); tryAlarmSound(soundKey(sound, takbir)); timer.current = setTimeout(() => tryAlarmSound(), TRY_MS); };
  const save = () => { hush(); set({ ...draft, name: draft.name.trim().slice(0, NAME_LIMIT) }); onSet(); onClose(); };
  const said = [prayerLabel(draft.time), daysLabel(coming)].filter(Boolean).join(' · ');
  return <PrayerSheet tall title={t(known ? 'alarms.form.editTitle' : 'alarms.form.newTitle')} onClose={onClose}
    board={<View accessible accessibilityLiveRegion="polite" style={{ alignItems: 'center' }}>
      <Text style={{ color: foil, fontSize: 54, lineHeight: 62, fontFamily: 'UiNumericSemiBold', fontVariant: ['tabular-nums'], writingDirection: 'ltr' }}>{time || '––:––'}</Text>
      <Text numberOfLines={2} style={{ color: hide, fontSize: 16, lineHeight: 25, textAlign: 'center' }}>{said}</Text>
      {at && <Text style={{ color: hideMuted, fontSize: 14.5, lineHeight: 22 }}>{untilLabel(now, at)}</Text>}
    </View>}
    action={<ClaspButton icon="alarm" label={t('alarms.form.save')} disabled={!!placeError || !at} onPress={save} palette={p} />}>
    <OnSurface><View style={{ gap: 22, paddingTop: 4 }}>
      <Segments palette={p} value={draft.time.kind} onChange={(kind) => change({ time: kind === 'prayer' ? prayer : { kind: 'clock', minute } })} options={[{ value: 'prayer', label: t('alarms.form.withPrayer') }, { value: 'clock', label: t('alarms.form.atHour') }]} />
      {draft.time.kind === 'prayer' ? <WithPrayer time={draft.time} clock={clock} day={localDate(at ?? now)} onChange={choosePrayer} placed={!placeError} />
        : <PlanDateField label={t('alarms.form.hour')} mode="time" value={minuteText(minute)} onChange={(text) => chooseMinute(textMinute(text))} />}
      <View style={{ gap: 10 }}>
        <Text style={{ color: p.foreground, fontSize: 16, lineHeight: 24, fontWeight: '600' }}>{t('alarms.form.days')}</Text>
        <WeekdayPicker days={draft.weekdays} onChange={(weekdays) => change({ weekdays })} emptyLabel={t('alarms.form.once')} quickOptions={[{ label: t('common.weekdays.everyDay'), value: [0, 1, 2, 3, 4, 5, 6] }, { label: t('alarms.workdays'), value: [1, 2, 3, 4, 5] }, { label: t('alarms.once'), value: [] }]} />
      </View>
      <PlanField label={t('alarms.form.name')} value={draft.name} onChange={(name) => change({ name })} placeholder={t('alarms.defaultName')} />
      <Setting title={t('alarms.form.sound')} detail={t('alarms.form.soundNote')} under palette={p}>
        <Segments palette={p} value={draft.sound} onChange={chooseSound} options={ALARM_SOUNDS.map((value) => ({ value, label: t(`alarms.form.sounds.${value}`) }))} />
      </Setting>
      <Setting title={t('alarms.form.snooze')} under palette={p}>
        <View accessibilityRole="radiogroup" accessibilityLabel={t('alarms.form.snooze')} style={s.chips}>{SNOOZES.map((count) => <Chip key={count} palette={p} accessibilityRole="radio" label={durationLabel(count)} selected={draft.snooze === count} onPress={() => change({ snooze: count })} />)}</View>
      </Setting>
      <RowGroup palette={p}>
        <SwitchRow icon="smartphone" label={t('alarms.form.vibrate')} checked={draft.vibrate} onChange={(vibrate) => change({ vibrate })} />
        {known && <Row icon="trash" palette={p} tone={p.destructive} chevron={false} title={t('alarms.form.remove')} onPress={() => { hush(); remove(alarm.id); onClose(); }} />}
      </RowGroup>
    </View></OnSurface>
  </PrayerSheet>;
}

/** Which prayer, each with its time on `day`, and how long before or after it. */
function WithPrayer({ time, clock, day, placed, onChange }: { time: PrayerTime; clock: DayClock; day: string; placed: boolean; onChange: (time: PrayerTime) => void }) {
  const { palette: p } = useReadingPreferences();
  // The side stays chosen when the length comes down to nothing.
  const [side, setSide] = useState<'before' | 'after'>(time.offset > 0 ? 'after' : 'before');
  const length = Math.abs(time.offset), sign = side === 'before' ? -1 : 1;
  const set = (minutes: number, to = sign) => onChange({ ...time, offset: to * Math.max(0, Math.min(OFFSET_LIMIT, minutes)) || 0 });
  const step = (more: boolean) => { const off = more ? length >= OFFSET_LIMIT : length <= 0; return <Pressable accessibilityRole="button" accessibilityLabel={t(more ? 'alarms.form.later' : 'alarms.form.earlier')} accessibilityState={{ disabled: off }} disabled={off} onPress={() => set(more ? length + OFFSET_STEP : length - OFFSET_STEP)} hitSlop={6}
    style={({ pressed }) => [s.step, { borderColor: p.ornament, opacity: off ? 0.35 : pressed ? 0.6 : 1 }]}><ReaderIcon name={more ? 'plus' : 'minus'} color={p.ornament} size={20} /></Pressable>; };
  const prayerChoice = (prayer: PrayerId) => {
    const on = prayer === time.prayer, at = clock(prayer, day), name = t(`prayers.names.${prayer}`), text = at === undefined ? '' : minuteText(at % 1440);
    return <Pressable key={prayer} accessibilityRole="radio" accessibilityLabel={text ? formatList([name, text]) : name} accessibilityState={{ checked: on }} aria-checked={on} onPress={() => onChange({ ...time, prayer })} style={({ pressed }) => [s.prayer, { opacity: pressed ? 0.6 : 1 }]}>
      <Text numberOfLines={1} style={{ color: on ? p.ornament : p.mutedForeground, fontSize: 18, lineHeight: 31, fontFamily: 'ReaderNaskhBold' }}>{name}</Text>
      {!!text && <Text style={{ color: on ? p.foreground : p.mutedForeground, fontSize: 14, lineHeight: 21, fontFamily: 'UiNumericSemiBold' }}>{text}</Text>}
      <BrushStroke on={on} width={34} color={p.ornament} />
    </Pressable>;
  };
  return <View style={{ gap: 18 }}>
    <View accessibilityRole="radiogroup" accessibilityLabel={t('alarms.form.prayer')} style={{ flexDirection: 'row' }}>{PRAYERS.map(prayerChoice)}</View>
    <Segments palette={p} value={side} onChange={(next) => { setSide(next); set(length, next === 'before' ? -1 : 1); }} options={[{ value: 'before', label: t('alarms.form.sideBefore') }, { value: 'after', label: t('alarms.form.sideAfter') }]} />
    <View style={s.steps}>
      {step(true)}
      <Text accessibilityLiveRegion="polite" style={{ flex: 1, color: p.foreground, fontSize: 24, lineHeight: 38, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{length ? durationLabel(length) : t(time.prayer === 'sunrise' ? 'alarms.form.exactlySunrise' : 'alarms.form.exactly')}</Text>
      {step(false)}
    </View>
    {!placed && <PrayerPlace />}
  </View>;
}

const s = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  prayer: { flex: 1, minWidth: 0, alignItems: 'center', minHeight: 62 },
  steps: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 },
  step: { width: 46, height: 46, borderRadius: 23, borderWidth: 1.2, alignItems: 'center', justifyContent: 'center' },
});
