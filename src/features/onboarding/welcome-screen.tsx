import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { PageStatusBar } from '@/components/gilding/page-status-bar';
import { ArabicText as Text } from '@/components/arabic-text';
import { Beads } from '@/components/craft/marks';
import { Row, RowGroup, page } from '@/components/craft/page';
import { Alert, Button } from '@/components/ui';
import { backupSupported } from '@/features/backup/folder';
import { requestAdhkarReminders, remindersSupported } from '@/features/adhkar/notifications';
import type { ReminderKind } from '@/features/adhkar/progress';
import { useAdhkar } from '@/features/adhkar/provider';
import { crashReportsSupported } from '@/features/crash/reporter';
import { SwitchRow } from '@/features/plans/components';
import { alertsSupported } from '@/features/prayers/notifications';
import { placeName } from '@/features/prayers/place';
import { LocationSheet, useLocate } from '@/features/prayers/prayer-sheets';
import { usePrayers } from '@/features/prayers/provider';
import { RiwayahBook } from '@/features/quran-reader/components/reading/gilded-settings';
import { useChoiceWidth } from '@/features/quran-reader/components/reading/settings-screen';
import type { ReaderIconName } from '@/features/quran-reader/components/ui/reader-icon';
import { QuranniLogo } from '@/features/quran-reader/components/ui/quranni-logo';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { t } from '@/i18n';
import { finishOnboarding } from './store';

const STEPS = ['riwayah', 'place', 'reminders', 'goal'] as const;
type Step = typeof STEPS[number];
const GOALS: readonly { type: 'khatma' | 'wird' | 'memorization' | 'revision'; icon: ReaderIconName }[] = [
  { type: 'khatma', icon: 'book' }, { type: 'wird', icon: 'calendar' }, { type: 'memorization', icon: 'practice' }, { type: 'revision', icon: 'loop' },
];

/**
 * The first run, in four short steps: the riwayah, the place for the prayer times, what to be
 * reminded of, and a first goal. Each choice is saved as it is made; any step can be passed over.
 */
export function WelcomeScreen() {
  const { palette: p } = useReadingPreferences();
  const [step, setStep] = useState(0);
  const id: Step = STEPS[step];
  const last = step === STEPS.length - 1;
  const finish = (goal?: string) => {
    finishOnboarding();
    router.replace(goal ? '/home' : '/');
    if (goal) router.push({ pathname: '/plans/new', params: { type: goal } });
  };
  return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <PageStatusBar />
    <View style={s.bar}>
      <View accessible accessibilityLabel={t('welcome.step', { n: step + 1, total: STEPS.length })} style={{ flex: 1 }}>
        <Beads count={STEPS.length} done={step + 1} palette={p} size={9} tone={p.ornament} />
      </View>
      <Button variant="ghost" size="sm" palette={p} onPress={() => finish()}>{t('welcome.skip')}</Button>
    </View>
    <ScrollView key={id} showsVerticalScrollIndicator={false} contentContainerStyle={[page.content, s.content]}>
      {id === 'riwayah' && <RiwayahStep />}
      {id === 'place' && <PlaceStep />}
      {id === 'reminders' && <RemindersStep />}
      {id === 'goal' && <GoalStep onChoose={finish} />}
    </ScrollView>
    <View style={[s.foot, { borderColor: p.border }]}>
      {step > 0 && <Button variant="outline" size="lg" palette={p} onPress={() => setStep(step - 1)}>{t('welcome.back')}</Button>}
      <Button size="lg" palette={p} style={{ flex: 1 }} variant={last ? 'secondary' : 'default'} onPress={() => last ? finish() : setStep(step + 1)}>{last ? t('welcome.finish') : t('welcome.next')}</Button>
    </View>
  </SafeAreaView>;
}

function Heading({ step, children }: { step: Step; children?: ReactNode }) {
  const { palette: p } = useReadingPreferences();
  return <View style={{ alignItems: 'center', gap: 4 }}>
    {children}
    <Text accessibilityRole="header" style={{ color: p.foreground, fontSize: 28, lineHeight: 46, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{t(`welcome.${step}.title`)}</Text>
    <Text style={{ color: p.mutedForeground, fontSize: 15, lineHeight: 25, textAlign: 'center', maxWidth: 360 }}>{t(`welcome.${step}.detail`)}</Text>
  </View>;
}

function RiwayahStep() {
  const { palette: p, preferences: { riwayah }, update } = useReadingPreferences();
  const { height } = useWindowDimensions();
  const width = Math.min(useChoiceWidth(), Math.round(height * 0.24));
  return <>
    <Heading step="riwayah"><QuranniLogo color={p.ornament} size={64} /></Heading>
    <View accessibilityRole="radiogroup" accessibilityLabel={t('settings.riwayah.title')} style={s.pair}>
      {(['warsh', 'hafs'] as const).map((choice) => <RiwayahBook key={choice} id={choice} width={width} selected={riwayah === choice} palette={p} onPress={() => update({ riwayah: choice })} />)}
    </View>
    <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 20, textAlign: 'center' }}>{t('welcome.riwayah.note')}</Text>
    {backupSupported && <Button variant="ghost" icon="restore" palette={p} onPress={() => router.push('/backup')} style={{ alignSelf: 'center' }}>{t('welcome.riwayah.restore')}</Button>}
  </>;
}

function PlaceStep() {
  const { palette: p } = useReadingPreferences();
  const { state } = usePrayers();
  const locating = useLocate();
  const [choosing, setChoosing] = useState(false);
  const { location } = state;
  return <>
    <Heading step="place" />
    <RowGroup palette={p}>
      {location && <Row key="chosen" icon="done" palette={p} title={placeName(location)} />}
      <Row key="locate" icon="locate" palette={p} disabled={locating.busy} title={locating.busy ? t('prayers.location.locating') : t('welcome.place.locate')} chevron={false} onPress={() => void locating.run()} />
      <Row key="city" icon="map-pin" palette={p} title={location ? t('welcome.place.change') : t('welcome.place.city')} onPress={() => setChoosing(true)} />
    </RowGroup>
    {!!locating.message && <Alert variant="destructive" palette={p}>{locating.message}</Alert>}
    {choosing && <LocationSheet onClose={() => setChoosing(false)} />}
  </>;
}

const clock = ({ hour, minute }: { hour: number; minute: number }) => `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
function RemindersStep() {
  const { palette: p } = useReadingPreferences();
  const { state: prayers, setEnabled } = usePrayers();
  const { state: adhkar, setReminder } = useAdhkar();
  const [denied, setDenied] = useState(false);
  const setAdhkar = async (kind: ReminderKind, enabled: boolean) => {
    setDenied(false);
    if (enabled) { try { await requestAdhkarReminders(); } catch { setDenied(true); return; } }
    setReminder(kind, { ...adhkar.reminders[kind], enabled });
  };
  return <>
    <Heading step="reminders" />
    <RowGroup palette={p}>
      <SwitchRow key="prayers" icon="mosque" label={t('welcome.reminders.prayers')} disabled={!prayers.location || !alertsSupported} checked={prayers.enabled && !!prayers.location}
        detail={!prayers.location ? t('welcome.reminders.prayersNoPlace') : t('welcome.reminders.prayersDetail')}
        onChange={(on) => { setDenied(false); void setEnabled(on).then((allowed) => { if (!allowed) setDenied(true); }); }} />
      {(['morning', 'evening'] as const).map((kind) => <SwitchRow key={kind} icon={kind === 'morning' ? 'sunrise' : 'sunset'} label={t(`welcome.reminders.${kind}`)} disabled={!remindersSupported}
        detail={t('welcome.reminders.at', { time: clock(adhkar.reminders[kind]) })} checked={adhkar.reminders[kind].enabled} onChange={(on) => void setAdhkar(kind, on)} />)}
    </RowGroup>
    {denied && <Alert variant="destructive" palette={p}>{t('welcome.reminders.denied')}</Alert>}
  </>;
}

function GoalStep({ onChoose }: { onChoose: (goal: string) => void }) {
  const { palette: p } = useReadingPreferences();
  return <>
    <Heading step="goal" />
    <RowGroup palette={p}>
      {GOALS.map(({ type, icon }) => <Row key={type} icon={icon} palette={p} title={t(`welcome.goal.${type}`)} onPress={() => onChoose(type)} />)}
    </RowGroup>
    {crashReportsSupported && <Text style={{ color: p.mutedForeground, fontSize: 12, lineHeight: 20, textAlign: 'center' }}>{t('welcome.goal.crash')}</Text>}
  </>;
}

const s = StyleSheet.create({
  bar: { width: '100%', maxWidth: page.content.maxWidth, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, minHeight: 56 },
  content: { flexGrow: 1, justifyContent: 'center', gap: 28, paddingTop: 12, paddingBottom: 24 },
  pair: { flexDirection: 'row', justifyContent: 'center', gap: 12 },
  foot: { width: '100%', maxWidth: page.content.maxWidth, alignSelf: 'center', flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingVertical: 12 },
});
