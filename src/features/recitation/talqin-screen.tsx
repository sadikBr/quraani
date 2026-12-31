import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text as NativeText, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { RoundFace, roundColors } from '@/components/gilding/round';
import { LeatherTool } from '@/components/gilding/boards';
import { LeatherFoot, sheetLine, SheetFoot } from '@/components/gilding/sheet';
import { page, PageBar, Row, Section, ValueRow } from '@/components/craft/page';
import { Setting } from '@/components/craft/surface';
import { Alert, Button, SwitchMark, Tabs } from '@/components/ui';
import { useKeepAwakeWhileShown } from '@/hooks/use-keep-awake-while-shown';
import { ordinal, portionAyahs, shapeOf, validPortion, type Portion } from '@/features/halaqat/model';
import { PortionSheet } from '@/features/halaqat/portion-sheet';
import { portionLabel } from '@/features/halaqat/shared';
import { usePracticeContent } from '@/features/practice/content';
import { RiwayahChoice, usePracticeRiwayah } from '@/features/practice/riwayah';
import { ReaderIcon, type ReaderIconName } from '@/features/quran-reader/components/ui/reader-chrome';
import { readerLayout, withAlpha } from '@/features/quran-reader/design';
import { gild } from '@/features/quran-reader/gilding';
import { useQuranFont } from '@/features/quran-reader/hooks/use-quran-font';
import { RIWAYAT, type Riwayah } from '@/features/quran-reader/riwayat';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { t } from '@/i18n';
import { dismissError, playFrom, step, stop, toggle, useRecitation } from './player';
import { ReciterChip, ReciterPicker, useReciterChoice } from './reciter-choice';
import { resolveReciter } from './reciter-source';
import { InlaidSteps } from './inlaid-steps';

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
  const [changing, setChanging] = useState(false), [hidden, setHidden] = useState(false);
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
  const live = !!recitation.build && recitation.status !== 'idle' && !!quran && recitation.mushafId === quran.id;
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
  const line = (children: ReactNode, last = false) => <View style={!last && { borderBottomWidth: 1, borderColor: sheetLine(p) }}>{children}</View>;
  const under = live ? recitation.build : null;
  return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar title={t('talqin.title')} back={{ label: t('common.back'), onPress: () => router.canGoBack() ? router.back() : router.replace('/home') }} flush={setting || live} palette={p} />
    {under && <View style={[page.content, { paddingBottom: 0 }]}><InlaidSteps count={under.steps} window={under.window} pause={under.pause} now={{ run: under.step, yours: under.silent }} palette={p} /></View>}
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[page.content, live && { flexGrow: 1 }]}>
      {error && <Alert variant="destructive" palette={p} action={<Button variant="outline" size="sm" palette={p} icon="restore" onPress={retry}>{t('common.retry')}</Button>}>{error}</Alert>}
      {failed && setting && <Alert variant="destructive" palette={p} action={<Button variant="outline" size="sm" palette={p} onPress={again}>{t('common.retry')}</Button>}>{t('recitation.errors.reciters')}</Alert>}
      {recitation.error && <Alert variant="destructive" palette={p} action={<Button variant="outline" size="sm" palette={p} onPress={dismissError}>{t('common.close')}</Button>}>{recitation.error}</Alert>}
      {!loaded ? !error && <ActivityIndicator color={p.mutedForeground} style={{ marginVertical: 40 }} />
        : live ? <Heard ayahs={index.ayahs.slice(ordinal(shape, refOf(recitation.build!.from)), ordinal(shape, refOf(recitation.build!.to)) + 1)} riwayah={riwayah} hidden={hidden} onReciter={() => setChanging(true)} palette={p} />
        : !setting ? <ActivityIndicator color={p.mutedForeground} style={{ marginVertical: 40 }} /> : <>
          <InlaidSteps count={count || FIRST_AYAHS} window={Number(window)} pause={pause} palette={p} />
          <Section title={t('talqin.what')} palette={p}>
            {long && <Alert palette={p}>{t('talqin.tooLong')}</Alert>}
            <View style={{ marginTop: -6 }}>
              {line(<ValueRow title={t('talqin.portion')} value={portion ? portionLabel(index, shape, portion) : t('talqin.choose')} hint={t('talqin.change')} palette={p} onPress={() => setChoosing(true)} />)}
              {line(<ValueRow title={t('recitation.settings.reciter.title')} value={reciter?.name ?? (loading ? '…' : t('recitation.settings.reciter.change'))} hint={t('recitation.settings.reciter.change')} disabled={!reciter} palette={p} onPress={() => setChanging(true)} />)}
              {line(<RiwayahChoice value={riwayah} palette={p} onChange={(next) => { setChosen(null); choose(next); }} />, true)}
            </View>
          </Section>
          <Section title={t('talqin.how')} palette={p}>
            <View style={{ gap: 4 }}>
              <Setting under title={t('talqin.times.title')} palette={p}>
                <Tabs role="radio" palette={p} label={t('talqin.times.title')} value={times} onChange={setTimes} options={TIMES.map((value) => ({ value, label: t('recitation.repeat.times', { count: Number(value) }) }))} />
              </Setting>
              <Setting under title={t('talqin.window.title')} detail={t('talqin.window.detail')} palette={p}>
                <Tabs role="radio" palette={p} label={t('talqin.window.title')} value={window} onChange={setWindow} options={WINDOWS.map((value) => ({ value, label: value === '0' ? t('talqin.window.all') : t('talqin.window.last', { count: Number(value) }) }))} />
              </Setting>
              <Row title={t('talqin.pause')} detail={t('talqin.pauseDetail')} role="switch" selected={pause} palette={p} trailing={<SwitchMark checked={pause} palette={p} />} onPress={() => setPause(!pause)} />
            </View>
          </Section>
        </>}
    </ScrollView>
    {setting && <SheetFoot label={portion ? t('talqin.start') : t('talqin.choose')} icon={portion ? 'play' : undefined} disabled={long} onPress={portion ? start : () => setChoosing(true)} palette={p} />}
    {live && <Controls hidden={hidden} onHide={() => setHidden(!hidden)} palette={p} />}
    {changing && quran && <ReciterPicker quran={quran} riwayah={riwayah} palette={p} onClose={() => setChanging(false)} />}
    {choosing && index && shape && <PortionSheet index={index} shape={shape} value={portion} title={t('talqin.portion')} subtitle={t('talqin.tooLong')} onClose={() => setChoosing(false)} onSave={(value) => { setChosen(value); setChoosing(false); }} />}
  </SafeAreaView>;
}

const refOf = (ayah: { surahNumber: number; ayahNumber: number }) => ({ surah: ayah.surahNumber, ayah: ayah.ayahNumber });

/** The run's ayahs on the page, the one recited in full ink, unless they are hidden; and who recites them. */
function Heard({ ayahs, riwayah, hidden, onReciter, palette: p }: { ayahs: readonly { surahNumber: number; ayahNumber: number; text: string; marker?: string }[]; riwayah: Riwayah; hidden: boolean; onReciter: () => void; palette: ReaderPalette }) {
  useKeepAwakeWhileShown('talqin');
  const { current, reciter } = useRecitation();
  const font = useQuranFont(riwayah);
  return <>
    <View style={{ flex: 1, justifyContent: 'center', paddingTop: 18 }}>
      {!hidden && font.loaded && <NativeText style={{ fontFamily: font.fontFamily, fontSize: 27, lineHeight: 56, textAlign: 'center', writingDirection: 'rtl', color: p.foreground }}>
        {ayahs.map((a) => {
          const on = current?.surahNumber === a.surahNumber && current.ayahNumber === a.ayahNumber;
          return <NativeText key={`${a.surahNumber}:${a.ayahNumber}`} style={{ color: on ? p.foreground : withAlpha(p.foreground, 0.45) }}>
            {font.display(a.text)}<NativeText style={{ color: p.ornament }}>{` ${a.marker ?? ''} `}</NativeText>
          </NativeText>;
        })}
      </NativeText>}
    </View>
    {reciter && <ReciterChip name={reciter.name} palette={p} onPress={onReciter} />}
  </>;
}

/** What is done while it plays, on the leather at the foot: back a run, pausing, on to the next; hiding the ayahs, and ending. */
function Controls({ hidden, onHide, palette: p }: { hidden: boolean; onHide: () => void; palette: ReaderPalette }) {
  const { build, status } = useRecitation(), narrow = useWindowDimensions().width < 360;
  if (!build) return null;
  const playing = status === 'playing' || status === 'loading', { foil } = gild(p);
  const go = (icon: ReaderIconName, label: string, by: 1 | -1, disabled: boolean) => <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} onPress={() => step(by)} hitSlop={4}
    style={({ pressed }) => [s.step, { opacity: disabled ? 0.3 : pressed ? 0.6 : 1 }]}><ReaderIcon name={icon} color={foil} size={24} /></Pressable>;
  return <LeatherFoot palette={p} style={s.controls}>
    <LeatherTool icon={hidden ? 'eye' : 'eye-off'} label={hidden ? t('talqin.show') : t('talqin.hide')} onPress={onHide} palette={p}>{hidden ? t('talqin.reveal') : t('talqin.conceal')}</LeatherTool>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: narrow ? 0 : 12 }}>
      {go('skip-forward', t('talqin.previous'), -1, build.step <= 1)}
      <Pressable accessibilityRole="button" accessibilityLabel={playing ? t('recitation.pause') : t('recitation.play')} onPress={toggle} style={({ pressed }) => [s.play, { opacity: pressed ? 0.85 : 1 }]}>
        <RoundFace size={68} palette={p} />
        {status === 'loading' ? <ActivityIndicator color={roundColors(p).ink} /> : <ReaderIcon name={playing ? 'pause' : 'play'} color={roundColors(p).ink} size={26} />}
      </Pressable>
      {go('skip-back', t('talqin.next'), 1, build.step >= build.steps)}
    </View>
    <LeatherTool icon="stop" label={t('talqin.stop')} onPress={stop} palette={p}>{t('talqin.end')}</LeatherTool>
  </LeatherFoot>;
}

const s = StyleSheet.create({
  controls: { width: '100%', maxWidth: readerLayout.maxWidth, alignSelf: 'center', flexDirection: 'row', justifyContent: 'space-between', paddingTop: 12, paddingBottom: 14 },
  step: { width: 44, height: 48, alignItems: 'center', justifyContent: 'center' },
  play: { width: 68, height: 68, alignItems: 'center', justifyContent: 'center' },
});
