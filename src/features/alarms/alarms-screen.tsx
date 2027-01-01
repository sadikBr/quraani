import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { page, PageBar, Row, Section } from '@/components/craft/page';
import { ClaspButton } from '@/components/gilding/boards';
import { Line, Under, WordButton } from '@/components/gilding/lines';
import { DAY, DayArch } from '@/components/gilding/pieces';
import { IconSeal, sheetLine } from '@/components/gilding/sheet';
import { Alert, Button, SwitchMark } from '@/components/ui';
import { alarmRinging, alarmVolume, canUseFullScreenIntent, ignoresBatteryOptimizations, openBatteryOptimizationSettings, openFullScreenIntentSettings, openSoundSettings, stopAlarm } from '@/features/prayers/athan-native';
import { PrayerPlace } from '@/features/plans/prayer-place';
import { requestNotifications } from '@/features/prayers/notifications';
import { useNow, usePrayers } from '@/features/prayers/provider';
import { clock as clockText } from '@/features/prayers/times';
import { gild } from '@/features/quran-reader/gilding';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { formatList, t } from '@/i18n';
import { AlarmForm } from './alarm-form';
import { firstRing, isSet, nextRing, type Alarm } from './alarms';
import { newAlarm } from './form-state';
import { alarmName, daysLabel, prayerLabel, timeLabel, untilLabel } from './labels';
import { alarmsSupported, testAlarm } from './phone';
import { useAlarms } from './provider';

/**
 * «المنبّه»: the alarm that rings first, in the arch of the day, and hanging from it the clasp that
 * sets another; then the alarms as open lines, each with its time and its switch, which open to be
 * changed; and what this phone needs for them to ring, with a way to try one.
 */
export function AlarmsScreen() {
  const { palette: p } = useReadingPreferences();
  const { alarms, ready, error, clock, turn } = useAlarms();
  const now = useNow(5000);
  const [form, setForm] = useState<Alarm | null>(null), [refused, setRefused] = useState(false);
  const sorted = alarms.map((alarm) => ({ alarm, on: isSet(alarm, now, clock), time: timeLabel(alarm, now, clock) })).sort((a, b) => a.time.localeCompare(b.time));
  const lost = sorted.some(({ alarm, on }) => on && alarm.time.kind === 'prayer' && !nextRing(alarm, now, clock));
  // Without notifications an alarm has no screen: asked for when one is turned on.
  const allow = () => { setRefused(false); void requestNotifications().then((allowed) => setRefused(!allowed)); };
  const toggle = (alarm: Alarm, on: boolean) => { turn(alarm, on); if (on) allow(); };
  return <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar flush title={t('alarms.title')} back={{ label: t('common.back'), onPress: () => router.canGoBack() ? router.back() : router.replace('/prayers') }} palette={p} />
    {ready && (!alarmsSupported ? <View style={page.content}><Alert palette={p} icon="alarm">{t('alarms.phoneOnly')}</Alert></View> : <ScrollView showsVerticalScrollIndicator={false}>
      <NextAlarm now={now} onAdd={() => setForm(newAlarm('prayer'))} />
      <View style={[page.content, { paddingTop: 18, gap: 30 }]}>
        <Ringing />
        {error && <Alert variant="destructive" palette={p}>{t('alarms.storageError')}</Alert>}
        {refused && <Alert variant="destructive" palette={p}>{t('alarms.sure.permission')}</Alert>}
        {lost && <PrayerPlace />}
        {sorted.length ? <Section title={t('alarms.list')} palette={p} style={{ gap: 0 }}>
          {sorted.map(({ alarm, on, time }, i) => <AlarmLine key={alarm.id} alarm={alarm} on={on} time={time} last={i === sorted.length - 1} onOpen={() => setForm(alarm)} onToggle={(next) => toggle(alarm, next)} palette={p} />)}
        </Section> : <Section title={t('alarms.ideas.title')} palette={p} style={{ gap: 0 }}>
          <Line leading={<IconSeal icon="moon-star" palette={p} />} title={t('alarms.ideas.fajr.name')} detail={t('alarms.ideas.fajr.detail')} lines={3} onPress={() => setForm({ ...newAlarm('prayer'), name: t('alarms.ideas.fajr.name') })} palette={p} />
          <Line leading={<IconSeal icon="sun" palette={p} />} title={t('alarms.ideas.work.name')} detail={t('alarms.ideas.work.detail')} lines={3} last onPress={() => setForm({ ...newAlarm('clock'), name: t('alarms.ideas.work.name') })} palette={p} />
        </Section>}
        {sorted.length > 0 && <Sure alarm={firstRing(alarms, now, clock)?.alarm ?? alarms[0]} />}
      </View>
    </ScrollView>)}
    {form && <AlarmForm alarm={form} known={alarms.some((x) => x.id === form.id)} onSet={allow} onClose={() => setForm(null)} />}
  </SafeAreaView>;
}

const DAY_MS = 24 * 60 * 60_000;
/** The alarm that rings first; the arch fills with gold as its time draws near, over the day before it. */
function NextAlarm({ now, onAdd }: { now: Date; onAdd: () => void }) {
  const { palette: p } = useReadingPreferences(), { foil, hide, hideMuted } = gild(p);
  const { alarms, clock } = useAlarms();
  const width = Math.min(useWindowDimensions().width, 460), k = width / DAY.width;
  const next = firstRing(alarms, now, clock), near = next ? Math.max(0, 1 - (next.at.getTime() - now.getTime()) / DAY_MS) * 6 : 0;
  const words = next ? [alarmName(next.alarm), untilLabel(now, next.at)] : [t('alarms.next.noneDetail')];
  return <View style={{ alignItems: 'center' }}>
    <View accessible accessibilityRole="header" accessibilityLabel={formatList([t(next ? 'alarms.next.label' : 'alarms.next.none'), ...(next ? [clockText(next.at)] : []), ...words])}>
      <DayArch width={width} passed={Math.floor(near)} share={near % 1} palette={p}>
        {next ? <>
          <Text style={{ color: hideMuted, fontSize: 14.5, lineHeight: 22 }}>{t('alarms.next.label')}</Text>
          <Text numberOfLines={1} style={[s.time, { color: foil, fontSize: 50 * k, lineHeight: 60 * k }]}>{clockText(next.at)}</Text>
          <Text numberOfLines={1} style={{ maxWidth: '92%', color: hide, fontSize: 20, lineHeight: 34, fontFamily: 'ReaderNaskhBold' }}>{words[0]}</Text>
          <Text numberOfLines={1} style={{ color: hideMuted, fontSize: 15, lineHeight: 23 }}>{words[1]}</Text>
        </> : <>
          <Text style={{ color: foil, fontSize: 26, lineHeight: 44, fontFamily: 'ReaderNaskhBold' }}>{t('alarms.next.none')}</Text>
          {alarms.length > 0 && <Text style={{ maxWidth: 210, color: hideMuted, fontSize: 15, lineHeight: 23, textAlign: 'center' }}>{words[0]}</Text>}
        </>}
      </DayArch>
    </View>
    <View style={{ marginTop: -24 }}><ClaspButton icon="plus" label={t('alarms.add')} onPress={onAdd} palette={p} /></View>
  </View>;
}

/** An alarm on the list: its time, what it is, and its switch. The rest of the line opens it. */
function AlarmLine({ alarm, on, time, last, onOpen, onToggle, palette: p }: { alarm: Alarm; on: boolean; time: string; last: boolean; onOpen: () => void; onToggle: (on: boolean) => void; palette: ReaderPalette }) {
  const name = alarm.name.trim(), detail = [prayerLabel(alarm.time), daysLabel(alarm)].filter(Boolean), title = name || detail[0], under = (name ? detail : detail.slice(1)).join(' · ');
  return <View style={[s.line, { borderColor: sheetLine(p), borderBottomWidth: last ? 0 : 1 }]}>
    <Pressable accessibilityRole="button" accessibilityLabel={formatList([time, title, under].filter(Boolean))} accessibilityHint={t('alarms.form.editTitle')} onPress={onOpen} style={({ pressed }) => [s.open, { opacity: pressed ? 0.6 : on ? 1 : 0.55 }]}>
      <Text style={[s.time, { minWidth: 92, color: on ? p.ornament : p.mutedForeground, fontSize: 31, lineHeight: 42 }]}>{time || '––:––'}</Text>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={{ color: p.foreground, fontSize: 18, lineHeight: 30, fontFamily: 'ReaderNaskhBold' }}>{title}</Text>
        {!!under && <Text numberOfLines={2} style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 21 }}>{under}</Text>}
      </View>
    </Pressable>
    <Pressable accessibilityRole="switch" accessibilityLabel={title} accessibilityState={{ checked: on }} aria-checked={on} onPress={() => onToggle(!on)} hitSlop={10}><SwitchMark checked={on} palette={p} /></Pressable>
  </View>;
}

/** While an alarm rings: the way to stop it from the app. */
function Ringing() {
  const { palette: p } = useReadingPreferences();
  const [ringing, setRinging] = useState(alarmRinging);
  useEffect(() => {
    const timer = setInterval(() => setRinging(alarmRinging()), 1000);
    return () => clearInterval(timer);
  }, []);
  if (!ringing) return null;
  return <View accessibilityLiveRegion="assertive" style={{ alignItems: 'center', gap: 10 }}>
    <Text accessibilityRole="header" style={{ color: p.foreground, fontSize: 24, lineHeight: 40, fontFamily: 'ReaderNaskhBold' }}>{t('alarms.ringing.title')}</Text>
    <ClaspButton icon="bell-off" label={t('alarms.ringing.stop')} onPress={() => { stopAlarm(); setRinging(false); }} palette={p} />
  </View>;
}

const LOW = 0.4;
const readChecks = () => ({ screen: canUseFullScreenIntent(), battery: ignoresBatteryOptimizations(), loud: alarmVolume() >= LOW });
/** What this phone needs for an alarm to wake its owner, each while it is missing, and a way to try it. */
function Sure({ alarm }: { alarm: Alarm }) {
  const { palette: p } = useReadingPreferences();
  const { clock } = useAlarms(), { state: { takbir }, revision } = usePrayers();
  const [checks, setChecks] = useState(readChecks), [tried, setTried] = useState<'' | 'sent' | 'failed'>('');
  // They change in the phone's settings, and the volume at any time.
  useEffect(() => {
    const look = () => setChecks((c) => { const n = readChecks(); return n.screen === c.screen && n.battery === c.battery && n.loud === c.loud ? c : n; });
    look();
    const timer = setInterval(look, 1500);
    return () => clearInterval(timer);
  }, [revision]);
  const attempt = async () => {
    if (!await requestNotifications()) { setTried('failed'); return; }
    try { testAlarm(alarm, new Date(), clock, takbir); setTried('sent'); } catch { setTried('failed'); }
  };
  const fix = (icon: 'battery' | 'volume' | 'bell', message: string, action: string, onPress: () => void) => <Alert palette={p} icon={icon} action={<Button size="sm" variant="outline" palette={p} onPress={onPress}>{action}</Button>}>{message}</Alert>;
  return <Section title={t('alarms.sure.title')} palette={p} style={{ gap: 12 }}>
    {!checks.loud && fix('volume', t('alarms.sure.volume'), t('alarms.sure.volumeAction'), () => { openSoundSettings(); })}
    {!checks.screen && fix('bell', t('alarms.sure.screen'), t('prayers.reliability.screenAction'), () => { openFullScreenIntentSettings(); })}
    {!checks.battery && fix('battery', t('alarms.sure.battery'), t('prayers.reliability.batteryAction'), () => { openBatteryOptimizationSettings(); })}
    <WordButton icon="bell-ring" palette={p} onPress={() => void attempt()}>{t('alarms.sure.test')}</WordButton>
    <View accessibilityLiveRegion="polite">{tried === 'failed' ? <Alert variant="destructive" palette={p}>{t('alarms.sure.permission')}</Alert> : <Under palette={p}>{t(tried ? 'alarms.sure.tested' : 'alarms.sure.advice')}</Under>}</View>
  </Section>;
}

/** The line on «الصلاة» that opens the alarms, with the one that rings next. */
export function AlarmsLink() {
  const { palette: p } = useReadingPreferences();
  const { alarms, ready, clock } = useAlarms();
  const now = useNow(30_000), next = ready ? firstRing(alarms, now, clock) : undefined;
  if (!alarmsSupported) return null;
  return <Row icon="alarm" role="link" title={t('alarms.title')} detail={next ? t('alarms.link.next', { time: clockText(next.at), when: untilLabel(now, next.at) }) : t('alarms.link.none')} palette={p} onPress={() => router.push('/alarms')} />;
}

const s = StyleSheet.create({
  time: { fontFamily: 'UiNumericSemiBold', fontVariant: ['tabular-nums'], textAlign: 'center', writingDirection: 'ltr' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 84 },
  open: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12 },
});
