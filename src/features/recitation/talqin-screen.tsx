import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text as NativeText, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { RoundFace, roundColors } from '@/components/gilding/round';
import { ArabicText as Text } from '@/components/arabic-text';
import { ArchPanel } from '@/components/craft/panels';
import { Beads } from '@/components/craft/marks';
import { page, PageBar, PageTitle, Row, RowGroup, Section, ValueRow } from '@/components/craft/page';
import { LeatherPanel } from '@/components/gilding/boards';
import { FullWidth } from '@/components/gilding/leather';
import { OnSurface, Setting, Surface } from '@/components/craft/surface';
import { Alert, Button, SwitchMark, Tabs } from '@/components/ui';
import { useKeepAwakeWhileShown } from '@/hooks/use-keep-awake-while-shown';
import { ordinal, portionAyahs, shapeOf, validPortion, type Portion } from '@/features/halaqat/model';
import { PortionSheet } from '@/features/halaqat/portion-sheet';
import { portionLabel } from '@/features/halaqat/shared';
import { usePracticeContent } from '@/features/practice/content';
import { RiwayahChoice, usePracticeRiwayah } from '@/features/practice/riwayah';
import { ReaderIcon, type ReaderIconName } from '@/features/quran-reader/components/ui/reader-chrome';
import { readerLayout, readerShape, withAlpha } from '@/features/quran-reader/design';
import { useQuranFont } from '@/features/quran-reader/hooks/use-quran-font';
import { RIWAYAT, type Riwayah } from '@/features/quran-reader/riwayat';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { t } from '@/i18n';
import { dismissError, playFrom, step, stop, toggle, useRecitation } from './player';
import { ReciterChip, ReciterPicker, useReciterChoice } from './reciter-choice';
import { resolveReciter } from './reciter-source';
import { InlaidSteps } from './inlaid-steps';
import { StepsDrawing } from './steps-drawing';

/** Ayahs taken in one talqin at most (each is heard again in every run after it). */
const MAX_AYAHS = 20;
/** Offered from an ayah when none are chosen. */
const FIRST_AYAHS = 5;
const TIMES = ['1', '2', '3', '5'] as const;
const WINDOWS = ['0', '3', '5'] as const;

/** What was chosen last, kept while the app runs. */
const last = { times: '1' as typeof TIMES[number], window: '0' as typeof WINDOWS[number], pause: true };

/**
 * «التلقين»: the ayahs heard as a teacher gives them to be memorized: the first, then the first two,
 * then the first three…, each run followed by a silence as long to repeat it. The screen chooses
 * them, then follows: what is being recited, and whose turn it is. It goes on when the phone locks
 * or another screen is opened (the player is the reader's).
 */
export function TalqinScreen() {
  const { palette: p, preferences } = useReadingPreferences();
  const params = useLocalSearchParams<{ surah?: string; ayah?: string; riwayah?: string }>();
  const recitation = useRecitation();
  const { riwayah: wanted, choose, placed } = usePracticeRiwayah(params.riwayah);
  // One under way is shown in its own riwayah, however the page was opened again.
  const riwayah = (recitation.build && recitation.status !== 'idle' && (Object.keys(RIWAYAT) as Riwayah[]).find((id) => RIWAYAT[id].mushafId === recitation.mushafId)) || wanted;
  const { index, quran, error, retry } = usePracticeContent(riwayah);
  const [changing, setChanging] = useState(false);
  const shape = index && shapeOf(index);
  const [chosen, setChosen] = useState<Portion | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [times, setTimes] = useState(last.times), [window, setWindow] = useState(last.window), [pause, setPause] = useState(last.pause);
  // From the ayah it was opened on, a few to begin with.
  // (Its ayahs are numbered as in its riwayah: in the other one, choosing starts over.)
  const asked = { surah: placed || !params.riwayah ? Number(params.surah) : NaN, ayah: Number(params.ayah) };
  const from = shape && validPortion(shape, { from: asked, to: asked }) ? asked : undefined;
  const portion = chosen ?? (shape && from ? { from, to: { surah: from.surah, ayah: Math.min(shape.counts[from.surah - 1], from.ayah + FIRST_AYAHS - 1) } } : undefined);
  const long = !!shape && !!portion && portionAyahs(shape, portion) > MAX_AYAHS;
  const live = recitation.build && recitation.status !== 'idle' && !!quran && recitation.mushafId === quran.id;
  const start = () => {
    if (!quran || !portion || long) return;
    Object.assign(last, { times, window, pause });
    void playFrom({ quran, reciter: () => resolveReciter(quran.riwayah.id, preferences.reciters[riwayah]),
      from: { surahNumber: portion.from.surah, ayahNumber: portion.from.ayah }, to: { surahNumber: portion.to.surah, ayahNumber: portion.to.ayah },
      repeat: Number(times), build: { window: Number(window), pause } });
  };
  const loaded = !!index && !!shape && !!quran, setting = loaded && !live && recitation.status !== 'loading';
  const count = shape && portion && !long ? portionAyahs(shape, portion) : 0;
  const { reciter, loading, failed, retry: again } = useReciterChoice(quran, riwayah);
  return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar title={t('talqin.title')} back={{ label: t('common.back'), onPress: () => router.canGoBack() ? router.back() : router.replace('/home') }} flush={setting} palette={p} />
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[page.content, p.gilding && setting && { flexGrow: 1, paddingBottom: 0, gap: error || failed || recitation.error ? 14 : 0 }]}>
      {error && <Alert variant="destructive" palette={p} action={<Button variant="outline" size="sm" palette={p} icon="restore" onPress={retry}>{t('common.retry')}</Button>}>{error}</Alert>}
      {failed && setting && <Alert variant="destructive" palette={p} action={<Button variant="outline" size="sm" palette={p} onPress={again}>{t('common.retry')}</Button>}>{t('recitation.errors.reciters')}</Alert>}
      {recitation.error && <Alert variant="destructive" palette={p} action={<Button variant="outline" size="sm" palette={p} onPress={dismissError}>{t('common.close')}</Button>}>{recitation.error}</Alert>}
      {!loaded ? !error && <ActivityIndicator color={p.mutedForeground} style={{ marginVertical: 40 }} />
        : live ? <Live ayahs={index.ayahs.slice(ordinal(shape, refOf(recitation.build!.from)), ordinal(shape, refOf(recitation.build!.to)) + 1)} riwayah={riwayah} onReciter={() => setChanging(true)} palette={p} />
        : !setting ? <ActivityIndicator color={p.mutedForeground} style={{ marginVertical: 40 }} /> : <>
          {p.gilding ? <InlaidSteps count={count || FIRST_AYAHS} window={Number(window)} pause={pause} palette={p} /> : <PageTitle subtitle={t('talqin.subtitle')} palette={p} />}
          <Settings>
          <Section title={t('talqin.what')} palette={p}>
            <RowGroup palette={p}>
              <ValueRow title={t('talqin.portion')} value={portion ? portionLabel(index, shape, portion) : t('talqin.choose')} hint={t('talqin.change')} palette={p} onPress={() => setChoosing(true)} />
              <ValueRow title={t('recitation.settings.reciter.title')} value={reciter?.name ?? (loading ? '…' : t('recitation.settings.reciter.change'))} hint={t('recitation.settings.reciter.change')} disabled={!reciter} palette={p} onPress={() => setChanging(true)} />
              <RiwayahChoice value={riwayah} palette={p} onChange={(next) => { setChosen(null); choose(next); }} />
            </RowGroup>
            {long && <Alert palette={p}>{t('talqin.tooLong')}</Alert>}
          </Section>
          <Section title={t('talqin.how')} palette={p}>
            <Surface palette={p}>
              {count > 0 && !p.gilding && <StepsDrawing count={count} window={Number(window)} pause={pause} palette={p} />}
              <Setting under title={t('talqin.times.title')} palette={p}>
                <Tabs role="radio" palette={p} label={t('talqin.times.title')} value={times} onChange={setTimes} options={TIMES.map((value) => ({ value, label: t('recitation.repeat.times', { count: Number(value) }) }))} />
              </Setting>
              <Setting under title={t('talqin.window.title')} detail={t('talqin.window.detail')} palette={p}>
                <Tabs role="radio" palette={p} label={t('talqin.window.title')} value={window} onChange={setWindow} options={WINDOWS.map((value) => ({ value, label: value === '0' ? t('talqin.window.all') : t('talqin.window.last', { count: Number(value) }) }))} />
              </Setting>
              <Row title={t('talqin.pause')} detail={t('talqin.pauseDetail')} role="switch" selected={pause} palette={p} trailing={<SwitchMark checked={pause} palette={p} />} onPress={() => setPause(!pause)} />
            </Surface>
          </Section>
          </Settings>
        </>}
    </ScrollView>
    {setting && <View style={s.foot}><Button size="lg" icon={portion ? 'play' : 'lines'} palette={p} block disabled={long} onPress={portion ? start : () => setChoosing(true)}>{portion ? t('talqin.start') : t('talqin.choose')}</Button></View>}
    {changing && quran && <ReciterPicker quran={quran} riwayah={riwayah} palette={p} onClose={() => setChanging(false)} />}
    {choosing && index && shape && <PortionSheet index={index} shape={shape} value={portion} title={t('talqin.portion')} subtitle={t('talqin.tooLong')} onClose={() => setChoosing(false)} onSave={(value) => { setChosen(value); setChoosing(false); }} />}
  </SafeAreaView>;
}

/** The settings under the steps: on the leather, down to the button, in the gilding design. */
function Settings({ children }: { children: ReactNode }) {
  const { palette: p } = useReadingPreferences();
  return p.gilding ? <FullWidth style={{ flexGrow: 1 }}><LeatherPanel palette={p} fill style={{ gap: 18, paddingTop: 16, paddingBottom: 24 }}><OnSurface>{children}</OnSurface></LeatherPanel></FullWidth> : <>{children}</>;
}

const refOf = (ayah: { surahNumber: number; ayahNumber: number }) => ({ surah: ayah.surahNumber, ayah: ayah.ayahNumber });

/** The talqin under way: whose turn it is, the run's ayahs (the one recited in full ink), and the controls. */
function Live({ ayahs, riwayah, onReciter, palette: p }: { ayahs: readonly { surahNumber: number; ayahNumber: number; text: string; marker?: string }[]; riwayah: Riwayah; onReciter: () => void; palette: ReaderPalette }) {
  useKeepAwakeWhileShown('talqin');
  const { build, current, status, reciter } = useRecitation();
  const font = useQuranFont(riwayah);
  const [hidden, setHidden] = useState(false);
  if (!build) return null;
  const turn = build.silent;
  const tone = turn ? p.primary : p.ornament;
  const control = (icon: ReaderIconName, label: string, onPress: () => void, disabled = false) => <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [s.control, { borderColor: p.input, backgroundColor: pressed ? p.accent : p.background, opacity: disabled ? 0.35 : 1 }]}><ReaderIcon name={icon} color={p.foreground} size={20} /></Pressable>;
  const playing = status === 'playing' || status === 'loading';
  return <>
    <ArchPanel palette={p} tone={tone} contentStyle={{ gap: 12, paddingBottom: 18 }}>
      <View accessibilityLiveRegion="polite" style={{ alignItems: 'center', gap: 6 }}>
        <View style={[s.turn, { backgroundColor: withAlpha(tone, 0.14) }]}><ReaderIcon name={turn ? 'user' : 'headphones'} color={tone} size={22} /></View>
        <Text accessibilityRole="header" style={{ color: tone, fontSize: 28, lineHeight: 46, fontFamily: 'ReaderNaskhBold' }}>{turn ? t('talqin.repeat') : t('talqin.listen')}</Text>
        <Text style={{ color: p.mutedForeground, fontSize: 13 }}>{t('talqin.step', { step: build.step, steps: build.steps })}</Text>
      </View>
      <Beads count={build.steps} done={build.step} max={MAX_AYAHS} size={9} palette={p} label={t('talqin.step', { step: build.step, steps: build.steps })} />
      {!hidden && font.loaded && <NativeText style={{ fontFamily: font.fontFamily, fontSize: 25, lineHeight: 52, textAlign: 'center', writingDirection: 'rtl', color: p.foreground }}>
        {ayahs.map((a) => {
          const on = current?.surahNumber === a.surahNumber && current.ayahNumber === a.ayahNumber;
          return <NativeText key={`${a.surahNumber}:${a.ayahNumber}`} style={{ color: on ? p.foreground : p.mutedForeground }}>
            {font.display(a.text)}<NativeText style={{ color: p.ornament }}>{` ${a.marker ?? ''} `}</NativeText>
          </NativeText>;
        })}
      </NativeText>}
    </ArchPanel>
    <View style={s.controls}>
      {control('skip-forward', t('talqin.previous'), () => step(-1), build.step <= 1)}
      <Pressable accessibilityRole="button" accessibilityLabel={playing ? t('recitation.pause') : t('recitation.play')} onPress={toggle} style={({ pressed }) => [s.play, { backgroundColor: roundColors(p).fill, opacity: pressed ? 0.85 : 1 }]}>
        <RoundFace size={66} palette={p} />
        {status === 'loading' ? <ActivityIndicator color={roundColors(p).ink} /> : <ReaderIcon name={playing ? 'pause' : 'play'} color={roundColors(p).ink} size={26} />}
      </Pressable>
      {control('skip-back', t('talqin.next'), () => step(1), build.step >= build.steps)}
    </View>
    {reciter && <ReciterChip name={reciter.name} palette={p} onPress={onReciter} />}
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <View style={{ flex: 1 }}><Button variant="outline" icon={hidden ? 'eye' : 'eye-off'} palette={p} block onPress={() => setHidden(!hidden)}>{hidden ? t('talqin.show') : t('talqin.hide')}</Button></View>
      <View style={{ flex: 1 }}><Button variant="outline" icon="stop" palette={p} block onPress={stop}>{t('talqin.stop')}</Button></View>
    </View>
  </>;
}

const s = StyleSheet.create({
  foot: { width: '100%', maxWidth: readerLayout.maxWidth, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12 },
  turn: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 18 },
  control: { width: 48, height: 48, borderRadius: readerShape.pill, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  play: { width: 64, height: 64, borderRadius: readerShape.pill, alignItems: 'center', justifyContent: 'center' },
});
