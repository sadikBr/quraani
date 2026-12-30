import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text as NativeText, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { page, PageBar, Section } from '@/components/craft/page';
import { GOAL, GoalBoard } from '@/components/gilding/pieces';
import { NumberSeal } from '@/components/gilding/sheet';
import { Alert, Button, Empty } from '@/components/ui';
import { KhatmDuaDialog } from '@/features/plans/khatm-dua-dialog';
import { PrayerSheet, SheetOption } from '@/features/prayers/sheet';
import { ayahRangeLabel, type PlanIndex } from '@/features/plans/engine';
import { BoardClasp, useBoardWidth } from '@/features/practice/pieces';
import { readerLayout } from '@/features/quran-reader/design';
import { gild } from '@/features/quran-reader/gilding';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { formatList, formatNumber, t } from '@/i18n';
import { ConfirmDialog } from './confirm-dialog';
import { freeCount, JUZS, readCount, type Khatma, type KhatmaPart } from './khatma';
import { activeStudents, type Student } from './model';
import { useHalaqa, useMembership } from './provider';
import { Line, Under, WordButton } from '@/components/gilding/lines';
import { displayName, useHalaqaIndex } from './shared';
import { useHalaqaKhatma } from './use-khatma';

type Asking = { kind: 'take' | 'last' | 'stop'; juz: number } | null;

/**
 * The khatma a halaqa reads together: how far it is, the juz' the user has (read here, then
 * marked), and all thirty with who has each. A free one is a touch away; a supervisor can give one
 * to any participant, and mark or free any.
 */
export function KhatmaScreen() {
  const { halaqa: id } = useLocalSearchParams<{ halaqa: string }>();
  const { palette: p, update } = useReadingPreferences();
  const { halaqa: supervised } = useHalaqa(id);
  const { membership } = useMembership();
  const halaqa = supervised ?? membership.joined.find((j) => j.halaqa.id === id)?.halaqa;
  const { view, loading, busy, problem, store } = useHalaqaKhatma(id);
  const { index } = useHalaqaIndex(halaqa?.riwayah ?? 'warsh');
  const [asking, setAsking] = useState<Asking>(null);
  const [dua, setDua] = useState(false);
  const khatma = view?.khatma, supervisor = !!view?.supervisor;
  const open = khatma && !khatma.completedAt ? khatma : undefined;
  const mine = khatma?.parts.filter((x) => x.mine) ?? [], pending = open && mine.find((x) => !x.done);
  const width = useBoardWidth(), k = width / GOAL.width, { foil, hide, hideMuted } = gild(p);
  const read = (juz: number) => {
    const ayah = index?.ayahs[index.juzs[juz - 1]];
    if (!ayah || !halaqa) return;
    update({ riwayah: halaqa.riwayah });
    router.push({ pathname: '/', params: { surah: String(ayah.surahNumber), ayah: String(ayah.ayahNumber) } });
  };
  const mark = async (juz: number, done: boolean) => {
    if (await store?.finish(juz, done) && store?.getState().view?.khatma?.completedAt) setDua(true);
  };
  // The thirtieth finishes the khatma, for good: asked about first.
  const finish = (juz: number) => { if (khatma && readCount(khatma) === JUZS - 1) setAsking({ kind: 'last', juz }); else void mark(juz, true); };
  const close = () => setAsking(null);
  const part = asking && khatma?.parts.find((x) => x.juz === asking.juz);
  return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar title={t('halaqat.khatma.title')} back={{ label: t('common.back'), onPress: () => router.canGoBack() ? router.back() : router.replace('/halaqat') }} palette={p} flush={!!khatma}
      actions={busy || (loading && !view) ? <ActivityIndicator color={p.mutedForeground} /> : undefined} />
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
      {khatma && <>
        <GoalBoard kind="khatma" width={width} value={readCount(khatma) / JUZS} palette={p} current={pending ? pending.juz - 1 : undefined}
          juzs={Array.from({ length: JUZS }, (_, i) => khatma.parts.some((x) => x.juz === i + 1 && x.done) ? 1 : 0)} held={Array.from({ length: JUZS }, (_, i) => khatma.parts.some((x) => x.juz === i + 1) ? 1 : 0)}>
          <Text accessibilityRole="header" numberOfLines={2} style={{ maxWidth: 132 * k, color: hide, fontSize: 18, lineHeight: 28, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{open ? t('halaqat.khatma.number', { number: khatma.number }) : t('halaqat.khatma.completed')}</Text>
          <NativeText accessible={false} style={{ color: foil, fontSize: 58 * k, lineHeight: 58 * k, fontFamily: 'MarkaziSemiBold' }}>{formatNumber(readCount(khatma))}</NativeText>
          <Text numberOfLines={1} style={{ color: hideMuted, fontSize: 15.5, lineHeight: 23 }}>{t('halaqat.khatma.ofAll', { total: JUZS })}</Text>
        </GoalBoard>
        {open ? pending && <BoardClasp icon="book" label={t('halaqat.khatma.readJuz', { juz: pending.juz })} disabled={!index} onPress={() => read(pending.juz)} palette={p} />
          : supervisor ? <BoardClasp icon="book" label={t('halaqat.khatma.startNext')} disabled={busy} onPress={() => void store?.start()} palette={p} /> : <BoardClasp icon="hand-heart" label={t('halaqat.khatma.dua')} onPress={() => setDua(true)} palette={p} />}
        <View style={{ paddingHorizontal: 16, paddingTop: open && !pending ? 0 : 12, alignItems: 'center' }}>
          <Under palette={p}>{open ? formatList([...(halaqa ? [halaqa.name] : []), t('halaqat.khatma.free', { count: freeCount(open) })]) : t('halaqat.khatma.completedDetail')}</Under>
          {!open && supervisor && <WordButton icon="hand-heart" palette={p} onPress={() => setDua(true)}>{t('halaqat.khatma.dua')}</WordButton>}
        </View>
      </>}
      <View style={[page.content, { paddingTop: 22, gap: 26 }]}>
        {problem && <Alert variant="destructive" palette={p} action={<Button variant="outline" size="sm" icon="restore" palette={p} onPress={() => void store?.refresh()}>{t('common.retry')}</Button>}>{t(`halaqat.khatma.problems.${problem}`)}</Alert>}
        {view && !khatma && <Empty icon="book" palette={p} title={t('halaqat.khatma.none')} description={supervisor ? t('halaqat.khatma.noneSupervisor') : t('halaqat.khatma.noneMember')}>
          {supervisor && <Button size="lg" icon="book" palette={p} block disabled={busy} onPress={() => void store?.start()}>{t('halaqat.khatma.start')}</Button>}
        </Empty>}
        {open && <Section title={t('halaqat.khatma.mine')} palette={p}>
          {mine.length ? <View>
            {mine.map((x, i) => <MyJuz key={x.juz} part={x} last={i === mine.length - 1} index={index} busy={busy} palette={p} onRead={() => read(x.juz)} onFinish={() => finish(x.juz)} onUnfinish={() => void mark(x.juz, false)} onLeave={() => void store?.leave(x.juz)} />)}
          </View> : <Text style={{ color: p.mutedForeground, fontSize: 15, lineHeight: 24 }}>{t('halaqat.khatma.noMine')}</Text>}
        </Section>}
        {khatma && <Section title={t('halaqat.khatma.all')} palette={p}>
          <JuzGrid khatma={khatma} palette={p} disabled={busy || !open} canOpen={(x) => !x || (supervisor && !x.mine)} onPress={(juz) => setAsking({ kind: 'take', juz })} />
        </Section>}
        {!!view?.finished && <Under palette={p}>{t('halaqat.khatma.finished', { count: view.finished })}</Under>}
        {open && supervisor && <WordButton icon="stop" tone={p.destructive} palette={p} disabled={busy} onPress={() => setAsking({ kind: 'stop', juz: 0 })}>{t('halaqat.khatma.stop')}</WordButton>}
      </View>
    </ScrollView>
    {asking?.kind === 'take' && !part && !supervisor && <ConfirmDialog tone="primary" icon="book" title={t('halaqat.khatma.takeConfirm', { juz: asking.juz })} body={t('halaqat.khatma.takeBody')} confirm={t('halaqat.khatma.take')}
      onClose={close} onConfirm={() => { close(); void store?.take(asking.juz); }} />}
    {asking?.kind === 'take' && !part && supervisor && <TakeSheet juz={asking.juz} students={supervised ? activeStudents(supervised) : []} onClose={close}
      onTake={(student) => { close(); void store?.take(asking.juz, student); }} />}
    {asking?.kind === 'take' && part && <PrayerSheet title={t('halaqat.khatma.juz', { juz: part.juz })} subtitle={stateOf(part)} onClose={close}>
      <View style={{ gap: 8 }}>
        <Button size="lg" icon={part.done ? 'undo' : 'check'} palette={p} block onPress={() => { close(); if (part.done) void mark(part.juz, false); else finish(part.juz); }}>{part.done ? t('halaqat.khatma.unfinish') : t('halaqat.khatma.finish')}</Button>
        <Button size="lg" variant="outline" palette={p} block onPress={() => { close(); void store?.leave(part.juz); }}>{t('halaqat.khatma.release')}</Button>
      </View>
    </PrayerSheet>}
    {asking?.kind === 'last' && <ConfirmDialog tone="primary" icon="done" title={t('halaqat.khatma.lastTitle')} body={t('halaqat.khatma.lastBody')} confirm={t('halaqat.khatma.finish')}
      onClose={close} onConfirm={() => { close(); void mark(asking.juz, true); }} />}
    {asking?.kind === 'stop' && <ConfirmDialog icon="stop" title={t('halaqat.khatma.stopTitle')} body={t('halaqat.khatma.stopBody')} confirm={t('halaqat.khatma.stop')}
      onClose={close} onConfirm={() => { close(); void store?.stop(); }} />}
    {dua && <KhatmDuaDialog onClose={() => setDua(false)} />}
  </SafeAreaView>;
}

/** Whose a juz' is, in words. */
function stateOf(part: KhatmaPart | undefined) {
  if (!part) return t('halaqat.khatma.state.free');
  if (part.mine) return part.done ? t('halaqat.khatma.state.mineDone') : t('halaqat.khatma.state.mine');
  const name = part.name || t('halaqat.khatma.former');
  return part.done ? t('halaqat.khatma.state.done', { name }) : t('halaqat.khatma.state.taken', { name });
}

/** One of the user's juz': where it runs, and what to do with it. */
function MyJuz({ part, last, index, busy, palette: p, onRead, onFinish, onUnfinish, onLeave }: {
  part: KhatmaPart; last: boolean; index: PlanIndex | undefined; busy: boolean; palette: ReaderPalette; onRead: () => void; onFinish: () => void; onUnfinish: () => void; onLeave: () => void;
}) {
  return <Line palette={p} last={last} leading={<NumberSeal value={part.juz} on={part.done} palette={p} />} title={t('halaqat.khatma.juz', { juz: part.juz })}
    detail={part.done ? t('halaqat.khatma.state.mineDone') : index ? ayahRangeLabel(index, index.juzs[part.juz - 1], index.juzs[part.juz]) : undefined}
    end={part.done ? <WordButton icon="undo" palette={p} disabled={busy} onPress={onUnfinish}>{t('halaqat.khatma.unfinish')}</WordButton> : undefined}>
    {!part.done && <View style={s.actions}>
      <WordButton icon="book" palette={p} disabled={!index} onPress={onRead}>{t('halaqat.khatma.readNow')}</WordButton>
      <WordButton icon="check" palette={p} disabled={busy} onPress={onFinish}>{t('halaqat.khatma.finish')}</WordButton>
      <WordButton tone={p.mutedForeground} palette={p} disabled={busy} onPress={onLeave}>{t('halaqat.khatma.leave')}</WordButton>
    </View>}
  </Line>;
}

/** The thirty juz', each its number on a star, gold once it is read, and who has it; the free ones open, to be taken. */
function JuzGrid({ khatma, palette: p, disabled, canOpen, onPress }: { khatma: Khatma; palette: ReaderPalette; disabled: boolean; canOpen: (part: KhatmaPart | undefined) => boolean; onPress: (juz: number) => void }) {
  const room = Math.min(useWindowDimensions().width, readerLayout.maxWidth) - 32, columns = Math.max(3, Math.min(6, Math.floor(room / 88))), cell = Math.floor(room / columns);
  return <View style={s.grid}>
    {Array.from({ length: JUZS }, (_, i) => {
      const juz = i + 1, part = khatma.parts.find((x) => x.juz === juz), able = !disabled && canOpen(part);
      const label = stateOf(part), title = t('halaqat.khatma.juz', { juz });
      return <Pressable key={juz} accessibilityRole="button" accessibilityLabel={formatList([title, label])} accessibilityState={{ disabled: !able }} disabled={!able} onPress={() => onPress(juz)}
        style={({ pressed }) => [s.cell, { width: cell, opacity: pressed ? 0.6 : 1 }]}>
        {part ? <NumberSeal value={juz} on={part.done} size={46} palette={p} />
          : <View style={[s.free, { borderColor: p.ornament }]}><NativeText style={{ color: p.ornament, fontSize: 17, lineHeight: 24, fontFamily: 'UiNumericSemiBold' }}>{formatNumber(juz)}</NativeText></View>}
        <Text numberOfLines={1} style={{ color: !part ? p.ornament : part.mine ? p.foreground : p.mutedForeground, fontSize: 13, lineHeight: 20, fontWeight: !part || part.mine ? '700' : '500', textAlign: 'center' }}>
          {!part ? t('halaqat.khatma.state.free') : part.mine ? label : part.name || t('halaqat.khatma.former')}
        </Text>
      </Pressable>;
    })}
  </View>;
}

/** A supervisor takes a free juz' for themselves, or gives it to a participant. */
function TakeSheet({ juz, students, onTake, onClose }: { juz: number; students: Student[]; onTake: (student?: string) => void; onClose: () => void }) {
  const others = students.filter((x) => !x.me);
  return <PrayerSheet tall={others.length > 6} title={t('halaqat.khatma.takeTitle', { juz })} onClose={onClose}>
    <View accessibilityRole="radiogroup">
      <SheetOption title={t('halaqat.khatma.takeSelf')} checked={false} first onPress={() => onTake()} />
      {others.map((student) => <SheetOption key={student.id} title={displayName(student)} checked={false} first={false} onPress={() => onTake(student.id)} />)}
    </View>
  </PrayerSheet>;
}

const s = StyleSheet.create({
  actions: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 20 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 14 },
  cell: { alignItems: 'center', gap: 4, paddingHorizontal: 3 },
  free: { width: 40, height: 40, margin: 3, borderRadius: 20, borderWidth: 1.4, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
});
