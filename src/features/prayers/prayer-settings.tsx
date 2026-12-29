import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { page, PageBar, Row, RowGroup, Section, ValueRow } from '@/components/craft/page';
import { OnSurface, Setting } from '@/components/craft/surface';
import { Rosette } from '@/components/gilding/pieces';
import { Alert, Button, SwitchMark, Tabs } from '@/components/ui';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-chrome';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { formatList, t } from '@/i18n';
import { pinWidget, type WidgetKind, athanModule, athanPlaying, canScheduleExactAlarms, canUseFullScreenIntent, ignoresBatteryOptimizations, openBatteryOptimizationSettings, openExactAlarmSettings, openFullScreenIntentSettings, stopAthan } from './athan-native';
import { upcomingAthan } from './athan-screen';
import { alertIcons, effectiveAlert, hijriLabel, signedMinutes } from './format';
import { alertsSupported, athanSoundsSupported, fullAthanSupported, TEST_SECONDS, testPrayerAlert } from './notifications';
import { AdjustmentsSheet, AlertSheet, MethodSheet, TakbirSheet, VoiceSheet } from './prayer-sheets';
import { usePrayers } from './provider';
import { BEFORE_MINUTES, HIJRI_OFFSET_LIMIT, type AlertKind } from './settings';
import { dayOf, PRAYERS, type PrayerId } from './times';
import { timesNotificationSupported } from './times-notification';

type Sheet = 'method' | 'adjust' | 'voice' | 'takbir' | { alert: PrayerId };

/**
 * The prayer settings, on their own page and in the settings' «الصلاة» tab: the alerts (each
 * prayer's, their sounds, the reminder before, a test, and Android's conditions while one is not
 * met), the prayer times notification and the widgets, and how the times are calculated. Each
 * setting is a line with what it is set to in gold. The prayer times page itself keeps the place,
 * the next prayer and the times.
 */
export function PrayerSettings() {
  const { palette: p } = useReadingPreferences();
  const { ready } = usePrayers();
  const [sheet, setSheet] = useState<Sheet | null>(null);
  if (!ready) return null;
  const parts = <>
    <Alerts onVoice={() => setSheet('voice')} onTakbir={() => setSheet('takbir')} onAlert={(prayer) => setSheet({ alert: prayer })} />
    <Calculation onMethod={() => setSheet('method')} onAdjust={() => setSheet('adjust')} />
    {timesNotificationSupported && <OnPhone />}
  </>;
  return <View style={s.page}>
    {/* In the gilding design the lines lie on the page itself, as the prayer times do. */}
    {p.gilding ? <OnSurface>{parts}</OnSurface> : parts}
    {sheet === 'method' && <MethodSheet onClose={() => setSheet(null)} />}
    {sheet === 'adjust' && <AdjustmentsSheet onClose={() => setSheet(null)} />}
    {sheet === 'voice' && <VoiceSheet onClose={() => setSheet(null)} />}
    {sheet === 'takbir' && <TakbirSheet onClose={() => setSheet(null)} />}
    {typeof sheet === 'object' && sheet && <AlertSheet prayer={sheet.alert} onClose={() => setSheet(null)} />}
  </View>;
}

/** The same, on a page of their own, which the prayer times open. */
export function PrayerSettingsScreen() {
  const { palette: p } = useReadingPreferences();
  const back = () => { if (router.canGoBack()) router.back(); else router.replace('/prayers'); };
  return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar title={t('prayers.settingsLink.title')} palette={p} back={{ label: t('common.back'), onPress: back }} />
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={page.content}><PrayerSettings /></ScrollView>
  </SafeAreaView>;
}

/** A quiet sentence about what is beside it. */
function Note({ children }: { children: string }) {
  const { palette: p } = useReadingPreferences();
  return <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 20, }}>{children}</Text>;
}

/**
 * What the Android app keeps outside itself: the prayer times in the phone's notifications, and
 * the widgets for its home screen: the launcher is asked to add the one chosen; where it cannot
 * be asked, the way to add it by hand is told.
 */
function OnPhone() {
  const { palette: p } = useReadingPreferences();
  const [manual, setManual] = useState(false);
  const add = (kind: WidgetKind) => setManual(!pinWidget(kind));
  return <>
    <Section title={t('prayers.timesNotification.title')} palette={p}><TimesNotification /></Section>
    <Section title={t('prayers.widget.title')} palette={p}>
      <RowGroup palette={p}>
        <Row palette={p} title={t('prayers.widget.add')} detail={t('prayers.widget.detail')} onPress={() => add('prayer')} trailing={<Add />} />
        <Row palette={p} title={t('prayers.widget.small')} detail={t('prayers.widget.smallDetail')} onPress={() => add('prayer-small')} trailing={<Add />} />
        <Row palette={p} title={t('prayers.widget.wird')} detail={t('prayers.widget.wirdDetail')} onPress={() => add('wird')} trailing={<Add />} />
      </RowGroup>
      {manual && <Alert palette={p}>{t('prayers.widget.manual')}</Alert>}
    </Section>
  </>;
}
function Add() {
  const { palette: p } = useReadingPreferences();
  return <ReaderIcon name="plus" color={p.ornament} size={20} />;
}

/** The prayer times kept in the phone's notifications. */
function TimesNotification() {
  const { palette: p } = useReadingPreferences();
  // `revision` changes on each return to the app, as from the exact alarms setting.
  const { state, revision, setTimesNotification } = usePrayers();
  const [refused, setRefused] = useState(false);
  const exact = revision >= 0 && canScheduleExactAlarms();
  const on = state.timesNotification;
  return <>
    <RowGroup palette={p}>
      <Row palette={p} role="switch" selected={on} title={t('prayers.timesNotification.label')} detail={t('prayers.timesNotification.detail')}
        trailing={<SwitchMark checked={on} palette={p} />} onPress={() => { setRefused(false); void setTimesNotification(!on).then((done) => setRefused(!done)); }} />
    </RowGroup>
    {refused && <Alert variant="destructive" palette={p}>{t('prayers.alerts.permissionDenied')}</Alert>}
    {!refused && on && !exact && <Alert palette={p} icon="alarm"
      action={<Button size="sm" variant="outline" palette={p} onPress={() => { openExactAlarmSettings(); }}>{t('prayers.reliability.exactAction')}</Button>}>{t('prayers.timesNotification.exact')}</Alert>}
  </>;
}

/** How much of a prayer's rosette is gilded: the fuller its alert, the more of it. */
const FULLNESS = { off: 0, notify: 0.3, takbir: 0.6, full: 1 } as const;

function Alerts({ onVoice, onTakbir, onAlert }: { onVoice: () => void; onTakbir: () => void; onAlert: (prayer: PrayerId) => void }) {
  const { palette: p } = useReadingPreferences();
  const { state, alertIssue, setEnabled, update } = usePrayers();
  const kinds = PRAYERS.map((prayer) => effectiveAlert(state.alerts[prayer]));
  const before = state.before;
  // The length chosen last, given back when the reminder is turned on again.
  const [length, setLength] = useState(before || 10);
  const enabled = state.enabled;
  if (!alertsSupported) return <Alert palette={p} icon="bell-off">{t('prayers.alerts.phoneOnly')}</Alert>;
  return <>
    <View style={{ gap: 10 }}>
      <RowGroup palette={p}>
        <Pressable accessibilityRole="switch" accessibilityState={{ checked: enabled }} aria-checked={enabled} accessibilityLabel={t('prayers.alerts.enable')} onPress={() => void setEnabled(!enabled)}
          style={({ pressed }) => [s.master, { opacity: pressed ? 0.6 : 1 }]}>
          <Text style={{ flex: 1, minWidth: 0, color: p.foreground, fontSize: 20, lineHeight: 34, fontFamily: 'ReaderNaskhBold' }}>{t('prayers.alerts.enable')}</Text>
          <SwitchMark checked={enabled} palette={p} />
        </Pressable>
      </RowGroup>
      {enabled && !state.location && <Alert palette={p}>{t('prayers.alerts.noLocation')}</Alert>}
      {alertIssue && <Alert variant="destructive" palette={p}>{alertIssue === 'permission' ? t('prayers.alerts.permissionDenied') : alertIssue === 'sync' ? t('prayers.alerts.syncFailed') : t('prayers.alerts.unavailable')}</Alert>}
      {enabled && athanModule && <Reliability usesFull={kinds.includes('full')} />}
      {enabled && <RowGroup palette={p}>{PRAYERS.map((prayer, i) => <AlertRow key={prayer} prayer={prayer} kind={kinds[i]} onPress={() => onAlert(prayer)} />)}</RowGroup>}
    </View>
    {enabled && <Section title={t('prayers.alerts.sounds')} palette={p}>
      <RowGroup palette={p}>
        {athanSoundsSupported && <ValueRow palette={p} title={t('prayers.alerts.takbirSound')} value={t(`prayers.takbirs.${state.takbir}.name`)} onPress={onTakbir} />}
        {fullAthanSupported && <ValueRow palette={p} title={t('prayers.alerts.voice')} value={t(`prayers.voices.${state.voice}.name`)} onPress={onVoice} />}
        {fullAthanSupported && <ValueRow palette={p} title={t('prayers.screen.title')} value={t(`prayers.screen.backgrounds.${state.screen.background}`)} onPress={() => router.push('/athan-screen')} />}
        <Row palette={p} role="switch" selected={before > 0} title={t('prayers.alerts.before')}
          trailing={<SwitchMark checked={before > 0} palette={p} />} onPress={() => update({ before: before > 0 ? 0 : length })} />
        {before > 0 && <Tabs palette={p} role="radio" label={t('prayers.alerts.beforeLength')} value={String(before)}
          onChange={(value) => { setLength(Number(value)); update({ before: Number(value) }); }}
          options={BEFORE_MINUTES.map((minutes) => ({ value: String(minutes), label: t('prayers.alerts.beforeChip', { count: minutes }) }))} />}
      </RowGroup>
    </Section>}
    {enabled && <AlertTest usesFull={kinds.includes('full')} />}
  </>;
}

/** A prayer and its alert, which it opens: its rosette is gilded as far as the alert is full, none for no alert, the whole of it for the whole athan. */
function AlertRow({ prayer, kind, onPress }: { prayer: PrayerId; kind: AlertKind; onPress: () => void }) {
  const { palette: p } = useReadingPreferences();
  const name = t(`prayers.names.${prayer}`), alert = t(`prayers.alerts.kinds.${kind}`), off = kind === 'off';
  return <Pressable accessibilityRole="button" accessibilityLabel={t('prayers.today.alertLabel', { prayer: name, alert })} onPress={onPress} style={({ pressed }) => [s.alert, { opacity: pressed ? 0.6 : 1 }]}>
    {p.gilding ? <Rosette value={FULLNESS[kind]} size={40} palette={p} /> : <ReaderIcon name={alertIcons[kind]} color={off ? p.mutedForeground : p.ornament} size={22} />}
    <Text numberOfLines={1} style={{ flex: 1, minWidth: 0, color: p.foreground, fontSize: 20, lineHeight: 32, fontFamily: 'ReaderNaskhBold' }}>{name}</Text>
    <Text numberOfLines={1} style={{ color: off ? p.mutedForeground : p.ornament, fontSize: 16, lineHeight: 24, fontWeight: '600' }}>{alert}</Text>
    <ReaderIcon name="chevron" color={p.mutedForeground} size={16} />
  </Pressable>;
}

/**
 * Sends an alert in a few seconds, the way it comes at prayer time (for the next prayer), so the
 * takbir, the whole athan and its screen over the lock screen can be checked without waiting.
 */
function AlertTest({ usesFull }: { usesFull: boolean }) {
  const { palette: p } = useReadingPreferences();
  const { state } = usePrayers();
  const [status, setStatus] = useState<'sent' | 'failed' | null>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!fullAthanSupported) return;
    const timer = setInterval(() => setPlaying(athanPlaying()), 1000);
    return () => clearInterval(timer);
  }, []);
  const send = async (kind: 'notify' | 'takbir' | 'full') => {
    setStatus(null);
    const { prayer, time } = upcomingAthan(state);
    try {
      await testPrayerAlert(state, kind, prayer, time);
      setStatus('sent');
    } catch {
      setStatus('failed');
    }
  };
  return <Section title={t('prayers.test.heading')} palette={p}>
    <Note>{t(fullAthanSupported ? 'prayers.test.detailScreen' : 'prayers.test.detail', { seconds: TEST_SECONDS })}</Note>
    <View style={s.testButtons}>
      {athanSoundsSupported
        ? <Button variant="outline" palette={p} icon="bell-ring" onPress={() => void send('takbir')}>{t('prayers.test.takbir')}</Button>
        : <Button variant="outline" palette={p} icon="bell" onPress={() => void send('notify')}>{t('prayers.test.notify')}</Button>}
      {fullAthanSupported && (playing
        ? <Button palette={p} icon="stop" onPress={() => { stopAthan(); setPlaying(false); }}>{t('prayers.test.stop')}</Button>
        : <Button variant="outline" palette={p} icon="volume" onPress={() => void send('full')}>{t('prayers.test.full')}</Button>)}
    </View>
    {status === 'sent' && <View accessibilityLiveRegion="polite" style={s.ok}>
      <ReaderIcon name="done" color={p.success} size={16} />
      <Text style={{ flex: 1, color: p.foreground, fontSize: 13, lineHeight: 20 }}>{t('prayers.test.sent', { seconds: TEST_SECONDS })}</Text>
    </View>}
    {status === 'failed' && <Alert variant="destructive" palette={p}>{t('prayers.test.failed')}</Alert>}
    {usesFull && <Note>{t('prayers.reliability.silent')}</Note>}
  </Section>;
}

const readChecks = () => ({ exact: canScheduleExactAlarms(), battery: ignoresBatteryOptimizations(), screen: canUseFullScreenIntent() });

/** Android's conditions for alerts on time, each while it is not met: exact alarms, the athan's screen, no battery restriction. */
function Reliability({ usesFull }: { usesFull: boolean }) {
  const { palette: p } = useReadingPreferences();
  const [checks, setChecks] = useState(readChecks);
  // The permissions change in the system settings.
  useEffect(() => {
    const timer = setInterval(() => setChecks((c) => {
      const n = readChecks();
      return n.exact === c.exact && n.battery === c.battery && n.screen === c.screen ? c : n;
    }), 1500);
    return () => clearInterval(timer);
  }, []);
  const screen = checks.screen || !usesFull;
  if (checks.exact && checks.battery && screen) return null;
  return <View style={{ gap: 10 }}>
    {!checks.exact && <Alert palette={p} icon="alarm" action={<Button size="sm" variant="outline" palette={p} onPress={() => { openExactAlarmSettings(); }}>{t('prayers.reliability.exactAction')}</Button>}>{t('prayers.reliability.exact')}</Alert>}
    {!screen && <Alert palette={p} icon="volume" action={<Button size="sm" variant="outline" palette={p} onPress={() => { openFullScreenIntentSettings(); }}>{t('prayers.reliability.screenAction')}</Button>}>{t('prayers.reliability.screen')}</Alert>}
    {!checks.battery && <Alert palette={p} icon="battery" action={<Button size="sm" variant="outline" palette={p} onPress={() => { openBatteryOptimizationSettings(); }}>{t('prayers.reliability.batteryAction')}</Button>}>{t('prayers.reliability.battery')}</Alert>}
  </View>;
}

function Calculation({ onMethod, onAdjust }: { onMethod: () => void; onAdjust: () => void }) {
  const { palette: p } = useReadingPreferences();
  const { state, update } = usePrayers();
  const adjusted = PRAYERS.filter((prayer) => state.adjustments[prayer]);
  const today = dayOf(new Date());
  return <Section title={t('prayers.calculation.title')} palette={p}>
    <RowGroup palette={p}>
      <ValueRow palette={p} title={t('prayers.calculation.method')} value={t(`prayers.methods.${state.method}.name`)} onPress={onMethod} />
      <ValueRow palette={p} title={t('prayers.calculation.adjustments')} onPress={onAdjust}
        value={adjusted.length ? formatList(adjusted.map((prayer) => t('prayers.calculation.adjustmentItem', { prayer: t(`prayers.names.${prayer}`), minutes: signedMinutes(state.adjustments[prayer]) }))) : t('prayers.calculation.adjustmentsNone')} />
      <Setting title={t('prayers.calculation.madhab')} detail={t(`prayers.calculation.madhabDetail.${state.madhab}`)} palette={p}>
        <Tabs palette={p} role="radio" label={t('prayers.calculation.madhab')} value={state.madhab} onChange={(madhab) => update({ madhab })}
          options={(['shafi', 'hanafi'] as const).map((value) => ({ value, label: t(`prayers.calculation.madhabs.${value}`) }))} />
      </Setting>
      <Row palette={p} title={t('prayers.calculation.hijri')} detail={hijriLabel(today, state.hijriOffset)}
        trailing={<View style={s.steps}>
          <Button size="sm" variant="outline" palette={p} icon="minus" label={t('prayers.calculation.hijriEarlier')} disabled={state.hijriOffset <= -HIJRI_OFFSET_LIMIT}
            onPress={() => update({ hijriOffset: state.hijriOffset - 1 })} />
          <Button size="sm" variant="outline" palette={p} icon="plus" label={t('prayers.calculation.hijriLater')} disabled={state.hijriOffset >= HIJRI_OFFSET_LIMIT}
            onPress={() => update({ hijriOffset: state.hijriOffset + 1 })} />
        </View>} />
    </RowGroup>
    <Note>{t('prayers.calculation.hijriDetail')}</Note>
  </Section>;
}

const s = StyleSheet.create({
  page: { gap: 26, paddingTop: 4 },
  master: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 56 },
  alert: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 58 },
  steps: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  testButtons: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  ok: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
