import type { ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { LeatherPanel, OnLeather } from '@/components/gilding/boards';
import { BoardCount, LeatherButton, LeatherRow } from '@/components/gilding/leather';
import { Clasp, useSize } from '@/components/gilding/metal';
import { Picture, Stamp } from '@/components/gilding/pieces';
import { pictures } from '@/components/gilding/pictures';
import { SeatBoard, type Seat } from '@/components/gilding/seats';
import { Button } from '@/components/ui';
import type { PlanIndex } from '@/features/plans/engine';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-icon';
import { legible } from '@/features/quran-reader/colors';
import { readerLayout } from '@/features/quran-reader/design';
import { enamelOf, gild } from '@/features/quran-reader/gilding';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { calligraphyStyle, surahNameGlyph } from '@/features/quran-reader/utils/reader-typography';
import { formatList, formatNumber, t } from '@/i18n';
import { GRADES, type Grade, type PracticePlace, type tally } from './engine';
import type { WAYS } from './ways';

/** «التسميع» in the gilding design: its ways and places on leather, and a session's places as stars. */

/** How a place went, as a star on the leather: gilded when mastered, outlined with a flower in it after a hesitation, struck blind with a cross when missed; one not reached yet is blind, or (`current`) in outline. */
export function GradeStar({ grade, size, current = false }: { grade: Grade | null; size: number; current?: boolean }) {
  const { palette: p } = useReadingPreferences(), base = gild(p).leather.base;
  if (grade === 'good') return <View style={{ width: size, height: size }}><Picture source={pictures.goldStar} /></View>;
  return <Stamp name="khatam" on={grade === 'hesitant' || (!grade && current)} size={size} palette={p} base={base}>
    {grade === 'hesitant' && <View style={{ width: size * 0.42, height: size * 0.42 }}><Picture source={pictures.flower} /></View>}
    {grade === 'wrong' && <ReaderIcon name="close" color={legible(p.destructive, base)} size={size * 0.5} />}
  </Stamp>;
}
const seatOf = (grade: Grade | null): Seat => grade === 'good' ? 'heard' : grade === 'hesitant' ? 'present' : grade === 'wrong' ? 'waiting' : 'away';

/** The ways to work on what is memorized, a row each. */
export function WayRows({ ways }: { ways: typeof WAYS }) {
  return <View>{ways.map(({ id, icon, to }) => <LeatherRow key={id} size={74} icon={icon} title={t(`practice.ways.${id}`)} detail={t(`practice.ways.${id}Detail`)} onPress={() => router.push(to)} />)}</View>;
}

/** The places last missed or hesitated over, down to the foot of the page: each opens in the mushaf, and the gold button recites them. */
export function ReviewPanel({ places, more, notice, disabled, onStart }: { places: { key: string; grade: Grade; title: string; detail: string; onPress: () => void }[]; more: number; notice: ReactNode; disabled: boolean; onStart: () => void }) {
  const { palette: p } = useReadingPreferences();
  return <LeatherPanel palette={p} fill style={{ paddingTop: 18, paddingBottom: 28 }}><ReviewRows {...{ places, more, notice, disabled, onStart }} /></LeatherPanel>;
}
function ReviewRows({ places, more, notice, disabled, onStart }: Parameters<typeof ReviewPanel>[0]) {
  const { palette: p } = useReadingPreferences();
  return <>
    <Text accessibilityRole="header" style={{ color: p.ornament, fontSize: 21, lineHeight: 34, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{t('practice.review.title')}</Text>
    <View style={{ alignSelf: 'center', marginTop: 8, marginBottom: 10, opacity: disabled ? 0.6 : 1 }} pointerEvents={disabled ? 'none' : 'auto'}><LeatherButton main icon="restore" text={t('practice.review.start')} onPress={onStart} /></View>
    {notice}
    {places.map(({ key, grade, title, detail, onPress }) => <LeatherRow key={key} role="link" mark={<GradeStar grade={grade} size={46} />} title={title} detail={detail} hint={t('practice.session.open')} onPress={onPress} />)}
    {more > 0 && <Text style={{ color: p.mutedForeground, fontSize: 14.5, lineHeight: 22, textAlign: 'center', marginTop: 8 }}>{t('practice.review.more', { count: more })}</Text>}
  </>;
}

/** The session's places as stars, the one it is on over a stroke of gold; tapping one opens it. */
export function PlaceStars({ grades, current, onSelect }: { grades: readonly (Grade | null)[]; current: number; onSelect: (index: number) => void }) {
  const { palette: p } = useReadingPreferences(), { size, onLayout } = useSize();
  const cell = size ? Math.min(44, size.width / grades.length) : 0, star = Math.min(32, cell - 1);
  return <View onLayout={onLayout} style={{ flexDirection: 'row', justifyContent: 'center', height: 42 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" {...(Platform.OS === 'web' ? { 'aria-hidden': true } : {})}>
    {cell > 0 && grades.map((grade, i) => <Pressable key={i} onPress={() => onSelect(i)} hitSlop={{ top: 6, bottom: 6 }} style={{ width: cell, alignItems: 'center', justifyContent: 'center', gap: 3 }}>
      <GradeStar grade={grade} size={star} current={i === current} />
      <View style={{ width: star * 0.55, height: 2, borderRadius: 1, backgroundColor: i === current ? p.ornament : 'transparent' }} />
    </Pressable>)}
  </View>;
}

/** The three grades to give, each by its star. */
export function GradeChoices({ grade, locked, name, label, onGrade }: { grade: Grade | null; locked: boolean; name: (grade: Grade) => string; label: (grade: Grade) => string; onGrade: (grade: Grade) => void }) {
  const { palette: p } = useReadingPreferences(), { foil } = gild(p);
  return <>{GRADES.map((g) => {
    const on = grade === g;
    return <Pressable key={g} accessibilityRole="radio" accessibilityState={{ checked: on, disabled: locked }} aria-checked={on} disabled={locked} accessibilityLabel={label(g)} onPress={() => onGrade(g)}
      style={({ pressed }) => [s.grade, { borderColor: on ? foil : p.input, backgroundColor: on || pressed ? p.accent : 'transparent', opacity: locked && !on ? 0.45 : 1 }]}>
      <GradeStar grade={g} size={38} />
      <Text style={{ color: on ? foil : p.foreground, fontSize: 16, lineHeight: 24, fontWeight: on ? '700' : '500' }}>{name(g)}</Text>
    </Pressable>;
  })}</>;
}

/** A surah to choose, its name in calligraphy on a clasp: green once it is the right one, red when it was chosen and is not. */
export function SurahClasp({ surah, name, calligraphy, state, label, onPress }: { surah: number; name: string; calligraphy: boolean; state: 'open' | 'right' | 'wrong' | 'idle'; label: string; onPress: () => void }) {
  const { palette: p } = useReadingPreferences(), checked = state === 'right' || state === 'wrong';
  return <Pressable accessibilityRole="radio" accessibilityState={{ checked, disabled: state !== 'open' }} aria-checked={checked} accessibilityLabel={label} disabled={state !== 'open'} onPress={onPress}
    style={({ pressed }) => [s.surah, { opacity: state === 'idle' ? 0.45 : pressed ? 0.85 : 1 }]}>
    <Clasp enamel={state === 'right' ? enamelOf(p.success) : state === 'wrong' ? enamelOf(p.destructive) : gild(p).enamel} />
    {calligraphy ? <Text style={[calligraphyStyle(30), { color: '#FFFFFF', textAlign: 'center' }]}>{surahNameGlyph(surah)}</Text>
      : <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: '600', textAlign: 'center' }}>{name}</Text>}
    {checked && <View style={s.verdict}><ReaderIcon name={state === 'right' ? 'check' : 'close'} color="#FFFFFF" size={15} /></View>}
  </Pressable>;
}
/** What a way on, once answered, is laid on. */
export const answerGround = (p: ReaderPalette, right: boolean) => enamelOf(right ? p.success : p.destructive).base;

/** The end of a session on the leather: its places round the board, a star each; what they come to; then the places to go over again. */
export function GildedSummary({ index, places, grades, counts, value, caption, title, note, missedTitle, missedNote, label, name, onOpen, children }: {
  index: PlanIndex; places: readonly PracticePlace[]; grades: readonly (Grade | null)[]; counts: ReturnType<typeof tally>; value: string; caption: string; title: string; note?: string; missedTitle: string; missedNote?: string;
  /** The result, read out. */ label: string; name: (grade: Grade) => string; onOpen: (ayah: number) => void; /** The buttons. */ children: ReactNode;
}) {
  const { palette: p } = useReadingPreferences(), width = Math.min(useWindowDimensions().width - 40, readerLayout.maxWidth, 330);
  const missed = places.map((place, i) => ({ place, grade: grades[i], number: i + 1 })).filter((x) => x.grade === 'wrong' || x.grade === 'hesitant');
  return <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 10, paddingBottom: 24, gap: 18 }}><OnLeather>
    <View style={{ alignItems: 'center' }}>
      <SeatBoard struck width={width} seats={grades.map(seatOf)} numbers={grades.map((_, i) => i + 1)} label={label}><BoardCount value={value} caption={caption} /></SeatBoard>
      <Text accessibilityRole="header" style={{ color: p.foreground, fontSize: 25, lineHeight: 42, fontFamily: 'ReaderNaskhBold', textAlign: 'center', marginTop: 8 }}>{title}</Text>
      {!!note && <Text style={{ color: p.mutedForeground, fontSize: 15, lineHeight: 23, textAlign: 'center' }}>{note}</Text>}
    </View>
    <View style={{ flexDirection: 'row' }}>{GRADES.map((g) => <View key={g} accessible accessibilityLabel={formatList([name(g), formatNumber(counts[g])])} style={{ flex: 1, alignItems: 'center' }}>
      <GradeStar grade={g} size={30} />
      <Text style={{ color: counts[g] ? p.ornament : p.mutedForeground, fontSize: 22, lineHeight: 35, fontFamily: 'ReaderNaskhBold' }}>{formatNumber(counts[g])}</Text>
      <Text style={{ color: p.mutedForeground, fontSize: 14.5, lineHeight: 21 }}>{name(g)}</Text>
    </View>)}</View>
    <View style={{ gap: 10 }}>{children}</View>
    {missed.length > 0 && <View>
      <Text accessibilityRole="header" style={{ color: p.ornament, fontSize: 21, lineHeight: 34, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{missedTitle}</Text>
      {!!missedNote && <Text style={{ color: p.mutedForeground, fontSize: 14.5, lineHeight: 22, textAlign: 'center', marginBottom: 4 }}>{missedNote}</Text>}
      {missed.map(({ place, grade }) => { const ayah = index.ayahs[place.ayah];
        return <LeatherRow key={place.key} role="link" mark={<GradeStar grade={grade} size={46} />} title={t('practice.review.place', { surah: index.surahNames[ayah.surahNumber], ayah: ayah.ayahNumber })} detail={name(grade!)} hint={t('practice.session.open')} onPress={() => onOpen(place.ayah)} />; })}
    </View>}
  </OnLeather></ScrollView>;
}
/** The buttons at the end: what was missed again (when anything was), and back. */
export function SummaryButtons({ retry, finish, onRetry, onClose, onPrevious }: { retry?: string; finish: string; onRetry: () => void; onClose: () => void; onPrevious: () => void }) {
  return <>
    {!!retry && <Button size="lg" block icon="restore" onPress={onRetry}>{retry}</Button>}
    <Button size="lg" variant={retry ? 'outline' : 'default'} block onPress={onClose}>{finish}</Button>
    <Button variant="ghost" block onPress={onPrevious}>{t('practice.session.previous')}</Button>
  </>;
}

const s = StyleSheet.create({
  grade: { flex: 1, minHeight: 78, borderWidth: 1.2, borderRadius: 9, alignItems: 'center', justifyContent: 'center', gap: 3, paddingVertical: 8 },
  surah: { width: '48%', height: 62, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 30 },
  verdict: { position: 'absolute', end: 20, top: 0, bottom: 0, justifyContent: 'center' },
});
