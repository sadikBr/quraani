import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { Beads, Medallion } from '@/components/craft/marks';
import { ArchPanel } from '@/components/craft/panels';
import { page, PageBar, RowGroup, Section } from '@/components/craft/page';
import { Alert, Button, Empty } from '@/components/ui';
import { KhatmDuaDialog } from '@/features/plans/khatm-dua-dialog';
import { PrayerSheet, SheetOption } from '@/features/prayers/sheet';
import { ayahRangeLabel, type PlanIndex } from '@/features/plans/engine';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-icon';
import { readerLayout, readerShape, withAlpha } from '@/features/quran-reader/design';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { formatList, formatNumber, t } from '@/i18n';
import { Stamp } from '@/components/gilding/pieces';
import { GoalHead, GoalMedal } from '@/features/plans/gilded-detail';
import { BoardCount, JuzStars, LeatherSection } from './gilded';
import { ConfirmDialog } from './confirm-dialog';
import { freeCount, JUZS, readCount, sharesOf, type Khatma, type KhatmaPart } from './khatma';
import { activeStudents, type Student } from './model';
import { useHalaqa, useMembership } from './provider';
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
  const mine = khatma?.parts.filter((x) => x.mine) ?? [];
  const next = open && mine.find((x) => !x.done);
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
    <PageBar flush={p.gilding} title={t('halaqat.khatma.title')} back={{ label: t('common.back'), onPress: () => router.canGoBack() ? router.back() : router.replace('/halaqat') }} palette={p}
      actions={busy || (loading && !view) ? <ActivityIndicator color={p.mutedForeground} /> : undefined} />
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[page.content, { gap: 24 }, p.gilding && { paddingTop: 14 }]}>
      {problem && <Alert variant="destructive" palette={p} action={<Button variant="outline" size="sm" icon="restore" palette={p} onPress={() => void store?.refresh()}>{t('common.retry')}</Button>}>{t(`halaqat.khatma.problems.${problem}`)}</Alert>}
      {view && !khatma && <Empty icon="book" palette={p} title={t('halaqat.khatma.none')} description={supervisor ? t('halaqat.khatma.noneSupervisor') : t('halaqat.khatma.noneMember')}>
        {supervisor && <Button size="lg" icon="book" palette={p} block disabled={busy} onPress={() => void store?.start()}>{t('halaqat.khatma.start')}</Button>}
      </Empty>}
      {khatma && p.gilding && <View style={{ alignItems: 'center' }}>
        <GoalHead figure={<GoalMedal shares={sharesOf(khatma)}><BoardCount value={formatNumber(readCount(khatma))} caption={t('halaqat.khatma.ofTotal', { total: JUZS })} /></GoalMedal>}
          action={next ? { label: t('halaqat.khatma.readJuz', { juz: next.juz }), disabled: !index, onPress: () => read(next.juz) } : !open && supervisor ? { label: t('halaqat.khatma.startNext'), disabled: busy, onPress: () => void store?.start() } : undefined} />
        <Text accessibilityRole="header" style={{ color: p.foreground, fontSize: 25, lineHeight: 42, marginTop: 14, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{open ? t('halaqat.khatma.number', { number: khatma.number }) : t('halaqat.khatma.completed')}</Text>
        <Text style={{ color: p.mutedForeground, fontSize: 15, lineHeight: 24, textAlign: 'center' }}>{open ? formatList([halaqa?.name ?? '', t('halaqat.khatma.free', { count: freeCount(open) })].filter(Boolean)) : t('halaqat.khatma.completedDetail')}</Text>
        {!open && <Button variant="outline" icon="hand-heart" palette={p} style={{ marginTop: 12 }} onPress={() => setDua(true)}>{t('halaqat.khatma.dua')}</Button>}
      </View>}
      {khatma && !p.gilding && <ArchPanel palette={p} contentStyle={{ alignItems: 'center', gap: 4 }}>
        <Text style={{ color: p.mutedForeground, fontSize: 13 }}>{halaqa?.name ?? ''}</Text>
        <Text accessibilityRole="header" style={{ color: p.foreground, fontSize: 26, lineHeight: 42, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{open ? t('halaqat.khatma.number', { number: khatma.number }) : t('halaqat.khatma.completed')}</Text>
        <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 22, textAlign: 'center' }}>{open ? formatList([t('halaqat.khatma.read', { done: readCount(open), total: JUZS }), t('halaqat.khatma.free', { count: freeCount(open) })]) : t('halaqat.khatma.completedDetail')}</Text>
        <View style={{ alignSelf: 'stretch', marginTop: 10 }}><Beads count={JUZS} max={JUZS} done={readCount(khatma)} size={7} palette={p} label={t('halaqat.khatma.read', { done: readCount(khatma), total: JUZS })} /></View>
        {!open && <View style={{ alignSelf: 'stretch', gap: 8, marginTop: 14 }}>
          <Button variant="outline" icon="hand-heart" palette={p} block onPress={() => setDua(true)}>{t('halaqat.khatma.dua')}</Button>
          {supervisor && <Button icon="book" palette={p} block disabled={busy} onPress={() => void store?.start()}>{t('halaqat.khatma.startNext')}</Button>}
        </View>}
      </ArchPanel>}
      {open && <Section title={t('halaqat.khatma.mine')} palette={p}>
        {mine.length ? <RowGroup palette={p}>
          {mine.map((x) => <MyJuz key={x.juz} part={x} index={index} busy={busy} palette={p} onRead={p.gilding && x === next ? undefined : () => read(x.juz)} onFinish={() => finish(x.juz)} onUnfinish={() => void mark(x.juz, false)} onLeave={() => void store?.leave(x.juz)} />)}
        </RowGroup> : <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 22 }}>{t('halaqat.khatma.noMine')}</Text>}
      </Section>}
      {khatma && p.gilding && <LeatherSection title={t('halaqat.khatma.all')}>
        <JuzStars khatma={khatma} disabled={busy || !open} canOpen={(x) => !x || (supervisor && !x.mine)} onPress={(juz) => setAsking({ kind: 'take', juz })} describe={stateOf} />
      </LeatherSection>}
      {khatma && !p.gilding && <Section title={t('halaqat.khatma.all')} palette={p}>
        <JuzGrid khatma={khatma} palette={p} disabled={busy || !open}
          canOpen={(x) => !x || (supervisor && !x.mine)} onPress={(juz) => setAsking({ kind: 'take', juz })} />
      </Section>}
      {!!view?.finished && <Text style={{ color: p.mutedForeground, fontSize: 13, textAlign: 'center' }}>{t('halaqat.khatma.finished', { count: view.finished })}</Text>}
      {open && supervisor && <View style={{ alignItems: 'flex-start' }}>
        <Button variant="ghost" tone={p.destructive} icon="stop" palette={p} disabled={busy} onPress={() => setAsking({ kind: 'stop', juz: 0 })}>{t('halaqat.khatma.stop')}</Button>
      </View>}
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
function MyJuz({ part, index, busy, palette: p, onRead, onFinish, onUnfinish, onLeave }: {
  part: KhatmaPart; index: PlanIndex | undefined; busy: boolean; palette: ReaderPalette; /** Left out where the page's clasp already opens it. */ onRead?: () => void; onFinish: () => void; onUnfinish: () => void; onLeave: () => void;
}) {
  return <View style={s.mine}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      {p.gilding ? <Stamp name="khatam" on size={48} palette={p} base={p.card}><Text style={{ color: p.ornament, fontSize: 17, lineHeight: 26, fontWeight: '700' }}>{formatNumber(part.juz)}</Text></Stamp> : <Medallion value={part.juz} size={42} palette={p} current={part.done} />}
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text style={{ color: p.foreground, fontSize: 16, fontWeight: '600', lineHeight: 24 }}>{t('halaqat.khatma.juz', { juz: part.juz })}</Text>
        <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 20 }}>{part.done ? t('halaqat.khatma.state.mineDone') : index ? ayahRangeLabel(index, index.juzs[part.juz - 1], index.juzs[part.juz]) : ''}</Text>
      </View>
      {part.done && <Button size="sm" variant="ghost" icon="undo" palette={p} disabled={busy} onPress={onUnfinish}>{t('halaqat.khatma.unfinish')}</Button>}
    </View>
    {!part.done && <View style={s.actions}>
      {onRead && <Button size="sm" icon="book" palette={p} disabled={!index} onPress={onRead}>{t('halaqat.khatma.readNow')}</Button>}
      <Button size="sm" variant="outline" icon="check" palette={p} disabled={busy} onPress={onFinish}>{t('halaqat.khatma.finish')}</Button>
      <Button size="sm" variant="ghost" palette={p} disabled={busy} onPress={onLeave}>{t('halaqat.khatma.leave')}</Button>
    </View>}
  </View>;
}

/** The thirty juz', three across: free (dashed), taken, read (gold), the user's own outlined. */
function JuzGrid({ khatma, palette: p, disabled, canOpen, onPress }: { khatma: Khatma; palette: ReaderPalette; disabled: boolean; canOpen: (part: KhatmaPart | undefined) => boolean; onPress: (juz: number) => void }) {
  const { width } = useWindowDimensions();
  const cell = Math.floor((Math.min(width, readerLayout.maxWidth) - 32 - 16) / 3);
  return <View style={s.grid}>
    {Array.from({ length: JUZS }, (_, i) => {
      const juz = i + 1, part = khatma.parts.find((x) => x.juz === juz), able = !disabled && canOpen(part);
      const label = stateOf(part), title = t('halaqat.khatma.juz', { juz });
      return <Pressable key={juz} accessibilityRole="button" accessibilityLabel={formatList([title, label])} accessibilityState={{ disabled: !able }} disabled={!able} onPress={() => onPress(juz)}
        style={({ pressed }) => [s.cell, { width: cell, borderStyle: part ? 'solid' : 'dashed',
          borderColor: part?.mine ? p.ornament : part ? p.border : withAlpha(p.ornament, 0.6),
          backgroundColor: part?.done ? withAlpha(p.ornament, 0.16) : pressed ? p.accent : part ? p.card : 'transparent' }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <Text style={{ color: p.foreground, fontSize: 20, lineHeight: 32, fontFamily: 'ReaderNaskhBold' }}>{formatNumber(juz)}</Text>
          {part?.done && <ReaderIcon name="check" size={15} color={p.ornament} />}
        </View>
        <Text numberOfLines={1} style={{ color: part?.mine ? p.foreground : p.mutedForeground, fontSize: 12, lineHeight: 18, fontWeight: part?.mine ? '600' : '400' }}>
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
      <SheetOption title={t('halaqat.khatma.takeSelf')} checked={false} first last={!others.length} onPress={() => onTake()} />
      {others.map((student, i) => <SheetOption key={student.id} title={displayName(student)} checked={false} first={false} last={i === others.length - 1} onPress={() => onTake(student.id)} />)}
    </View>
  </PrayerSheet>;
}

const s = StyleSheet.create({
  mine: { gap: 12, paddingHorizontal: 14, paddingVertical: 14 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cell: { alignItems: 'center', justifyContent: 'center', minHeight: 70, paddingHorizontal: 6, paddingVertical: 8, borderWidth: 1.2, borderRadius: readerShape.card },
});
