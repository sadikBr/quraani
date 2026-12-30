import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { page } from '@/components/craft/page';
import { LeatherHead, OnLeather } from '@/components/gilding/boards';
import { useGroundPalette } from '@/components/gilding/context';
import { Line, Under, WordButton } from '@/components/gilding/lines';
import { Stone } from '@/components/gilding/metal';
import { DayArch, SHAMSA, Shamsa, Volume } from '@/components/gilding/pieces';
import { IconSeal, SheetFoot } from '@/components/gilding/sheet';
import { Alert, Button, SwitchMark } from '@/components/ui';
import { backupSupported } from '@/features/backup/folder';
import { requestAdhkarReminders, remindersSupported } from '@/features/adhkar/notifications';
import type { ReminderKind } from '@/features/adhkar/progress';
import { useAdhkar } from '@/features/adhkar/provider';
import { crashReportsSupported } from '@/features/crash/reporter';
import { alertsSupported } from '@/features/prayers/notifications';
import { placeName } from '@/features/prayers/place';
import { LocationSheet, useLocate } from '@/features/prayers/prayer-sheets';
import { usePrayers } from '@/features/prayers/provider';
import { RiwayahBook } from '@/features/quran-reader/components/reading/gilded-settings';
import { useChoiceWidth } from '@/features/quran-reader/components/reading/settings-screen';
import type { ReaderIconName } from '@/features/quran-reader/components/ui/reader-icon';
import { QuranniLogo } from '@/features/quran-reader/components/ui/quranni-logo';
import { withAlpha } from '@/features/quran-reader/design';
import { darkHead, gild } from '@/features/quran-reader/gilding';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { t } from '@/i18n';
import { finishOnboarding } from './store';

const STEPS = ['riwayah', 'place', 'reminders', 'goal'] as const;
type Step = typeof STEPS[number];
const GOALS = ['khatma', 'wird', 'memorization', 'revision'] as const;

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
    <OnLeather><Head step={step} onBack={() => setStep(step - 1)} onSkip={() => finish()} /></OnLeather>
    <ScrollView key={id} style={{ flex: 1 }} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
      {id === 'riwayah' && <RiwayahStep />}
      {id === 'place' && <PlaceStep />}
      {id === 'reminders' && <RemindersStep />}
      {id === 'goal' && <GoalStep onChoose={finish} />}
    </ScrollView>
    <SheetFoot palette={p} label={last ? t('welcome.finish') : t('welcome.next')} icon={last ? 'book' : undefined} onPress={() => last ? finish() : setStep(step + 1)} />
  </SafeAreaView>;
}

/** The bar: the way back, the four steps as stones on a thread, each set once it is reached, and the way past them all. */
function Head({ step, onBack, onSkip }: { step: number; onBack: () => void; onSkip: () => void }) {
  const { palette, dark } = useReadingPreferences(), p = useGroundPalette(palette), { foil, enamel } = gild(palette);
  return <View style={s.bar}>
    <StatusBar style={darkHead(palette, dark) ? 'light' : 'dark'} />
    <LeatherHead palette={palette} />
    <View style={s.side}>{step > 0 && <Button variant="ghost" icon="back" label={t('welcome.back')} palette={p} onPress={onBack} style={{ marginStart: -10 }} />}</View>
    <View accessible accessibilityLabel={t('welcome.step', { n: step + 1, total: STEPS.length })} style={s.steps}>
      <View style={[s.thread, { backgroundColor: withAlpha(foil, 0.5) }]} />
      {STEPS.map((id, i) => i <= step ? <Stone key={id} size={18} enamel={enamel} /> : <View key={id} style={[s.waiting, { borderColor: foil, backgroundColor: p.background }]} />)}
    </View>
    <View style={[s.side, { alignItems: 'flex-end' }]}><WordButton palette={p} onPress={onSkip}>{t('welcome.skip')}</WordButton></View>
  </View>;
}

const Title = ({ children, tone, size = 26 }: { children: string; tone: string; size?: number }) => <Text accessibilityRole="header" style={{ color: tone, fontSize: size, lineHeight: Math.round(size * 1.65), fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{children}</Text>;

function RiwayahStep() {
  const { palette: p, preferences: { riwayah }, update } = useReadingPreferences();
  const { width, height } = useWindowDimensions(), medallion = Math.round(Math.min(width * 0.6, height * 0.28, 270));
  const book = Math.min(useChoiceWidth(), Math.round(height * 0.23));
  return <View style={[page.content, s.first]}>
    <View style={{ alignSelf: 'center', marginBottom: (SHAMSA.foot - SHAMSA.size) * medallion / SHAMSA.size }}><Shamsa width={medallion} value={1} palette={p}><QuranniLogo color={gild(p).foil} size={Math.round(medallion * 0.29)} /></Shamsa></View>
    <View>
      <Title tone={p.foreground} size={28}>{t('welcome.riwayah.title')}</Title>
      <Under palette={p}>{t('welcome.riwayah.detail')}</Under>
    </View>
    <View style={{ gap: 10 }}>
      <Title tone={p.ornament} size={21}>{t('welcome.riwayah.question')}</Title>
      <View accessibilityRole="radiogroup" accessibilityLabel={t('settings.riwayah.title')} style={s.pair}>
        {(['warsh', 'hafs'] as const).map((choice) => <RiwayahBook key={choice} id={choice} width={book} selected={riwayah === choice} palette={p} onPress={() => update({ riwayah: choice })} />)}
      </View>
      <Under palette={p}>{t('welcome.riwayah.note')}</Under>
    </View>
    {backupSupported && <WordButton icon="restore" palette={p} onPress={() => router.push('/backup')}>{t('welcome.riwayah.restore')}</WordButton>}
  </View>;
}

/** What the day's arch hangs over: the prayers' place, and what one is reminded of in the day. `value` of it is gilded, in sixths. */
function UnderArch({ value, above, title, detail, children }: { value: number; above?: string; title: string; detail: string; children: ReactNode }) {
  const { palette: p } = useReadingPreferences(), width = Math.min(useWindowDimensions().width, 460), { foil, hide, hideMuted } = gild(p);
  return <View>
    <View style={{ alignSelf: 'center' }}><DayArch width={width} passed={value} share={0} palette={p}>
      {!!above && <Text style={{ color: hideMuted, fontSize: 16, lineHeight: 25 }}>{above}</Text>}
      <Text accessibilityRole="header" numberOfLines={2} style={{ color: value ? foil : hide, fontSize: 28, lineHeight: 46, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{title}</Text>
    </DayArch></View>
    <View style={[page.content, { gap: 14, paddingTop: 0, paddingBottom: 0 }]}>
      <Under palette={p}>{detail}</Under>
      {children}
    </View>
  </View>;
}

function PlaceStep() {
  const { palette: p } = useReadingPreferences();
  const { state } = usePrayers();
  const locating = useLocate();
  const [choosing, setChoosing] = useState(false);
  const { location } = state;
  return <UnderArch value={location ? 6 : 0} above={location ? t('welcome.place.title') : undefined} title={location ? placeName(location) : t('welcome.place.title')} detail={t('welcome.place.detail')}>
    <View>
      <Line leading={<IconSeal icon="locate" palette={p} />} title={locating.busy ? t('prayers.location.locating') : t('welcome.place.locate')} disabled={locating.busy} chevron={false} onPress={() => void locating.run()} palette={p} />
      <Line leading={<IconSeal icon="map-pin" palette={p} />} title={location ? t('welcome.place.change') : t('welcome.place.city')} last onPress={() => setChoosing(true)} palette={p} />
    </View>
    {!!locating.message && <Alert variant="destructive" palette={p}>{locating.message}</Alert>}
    {choosing && <LocationSheet onClose={() => setChoosing(false)} />}
  </UnderArch>;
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
  const praying = prayers.enabled && !!prayers.location, on = [praying, adhkar.reminders.morning.enabled, adhkar.reminders.evening.enabled].filter(Boolean).length;
  const line = (icon: ReaderIconName, title: string, detail: string, checked: boolean, disabled: boolean, change: (on: boolean) => void, last = false) => <Line key={icon} role="switch" checked={checked} disabled={disabled} label={title} hint={detail}
    leading={<IconSeal icon={icon} on={checked} palette={p} />} title={title} detail={detail} last={last} end={<SwitchMark checked={checked} palette={p} />} onPress={() => change(!checked)} palette={p} />;
  return <UnderArch value={on * 2} title={t('welcome.reminders.title')} detail={t('welcome.reminders.detail')}>
    <View>
      {line('mosque', t('welcome.reminders.prayers'), !prayers.location ? t('welcome.reminders.prayersNoPlace') : t('welcome.reminders.prayersDetail'), praying, !prayers.location || !alertsSupported,
        (next) => { setDenied(false); void setEnabled(next).then((allowed) => { if (!allowed) setDenied(true); }); })}
      {(['morning', 'evening'] as const).map((kind) => line(kind === 'morning' ? 'sunrise' : 'sunset', t(`welcome.reminders.${kind}`), t('welcome.reminders.at', { time: clock(adhkar.reminders[kind]) }), adhkar.reminders[kind].enabled, !remindersSupported, (next) => void setAdhkar(kind, next), kind === 'evening'))}
    </View>
    {denied && <Alert variant="destructive" palette={p}>{t('welcome.reminders.denied')}</Alert>}
  </UnderArch>;
}

/** The first goal: each kind by the mushaf it is bound as in the goals. */
function GoalStep({ onChoose }: { onChoose: (goal: string) => void }) {
  const { palette: p } = useReadingPreferences(), { width, height } = useWindowDimensions(), room = (Math.min(width, page.content.maxWidth) - 32 - 12) / 2, book = Math.round(Math.min(150, room * 0.8, height * 0.17));
  return <View style={[page.content, { gap: 22, paddingTop: 22, paddingBottom: 0 }]}>
    <View><Title tone={p.foreground} size={28}>{t('welcome.goal.title')}</Title><Under palette={p}>{t('welcome.goal.detail')}</Under></View>
    <View style={s.goals}>
      {GOALS.map((type) => <Pressable key={type} accessibilityRole="button" accessibilityLabel={t(`welcome.goal.${type}`)} onPress={() => onChoose(type)} style={({ pressed }) => ({ width: room, alignItems: 'center', transform: [{ scale: pressed ? 0.97 : 1 }] })}>
        <Volume kind={type} width={book} palette={p} />
        <Text numberOfLines={2} style={{ color: p.foreground, fontSize: 18, lineHeight: 29, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{t(`welcome.goal.${type}`)}</Text>
      </Pressable>)}
    </View>
    {crashReportsSupported && <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 21, textAlign: 'center' }}>{t('welcome.goal.crash')}</Text>}
  </View>;
}

const s = StyleSheet.create({
  bar: { width: '100%', maxWidth: page.content.maxWidth, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, minHeight: 62, zIndex: 1 },
  side: { width: 64, alignItems: 'flex-start' },
  steps: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', maxWidth: 170, height: 24, marginHorizontal: 'auto' },
  thread: { position: 'absolute', start: 8, end: 8, height: 1.2, top: 11.4 },
  waiting: { width: 15, height: 15, borderRadius: 8, borderWidth: 1.3 },
  first: { gap: 16, paddingTop: 14, paddingBottom: 0 },
  pair: { flexDirection: 'row', justifyContent: 'center', gap: 12 },
  goals: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 12, rowGap: 16 },
});
