import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { PageBar, PageTitle, page } from '@/components/craft/page';
import { Alert, Button, Empty } from '@/components/ui';
import { memoryFor } from '@/features/plans/memorization';
import { standingMistakes } from '@/features/plans/mistakes';
import { shortDate } from '@/features/plans/presentation';
import { usePlans } from '@/features/plans/provider';
import type { AyahSpan } from '@/features/plans/types';
import { useHeard } from '@/features/plans/use-mistakes';
import { usePracticeContent } from '@/features/practice/content';
import { choosePlaces } from '@/features/practice/engine';
import { usePractice, useRiwayahPractice } from '@/features/practice/provider';
import { placeLabel, useOpenInMushaf } from '@/features/practice/session-screen';
import { PrayerSheet } from '@/features/prayers/sheet';
import { readerShape, withAlpha } from '@/features/quran-reader/design';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { formatList, formatNumber, t } from '@/i18n';
import { pageStrengths, STRENGTHS, type PageStrength, type Strength } from './strength';

/** A page's colour; a page memorized but not recited lately is a pale gold. */
const toneOf = (strength: Strength, p: ReaderPalette) => ({ none: p.muted, strong: p.success, due: withAlpha(p.ornament, 0.42), shaky: p.warning, weak: p.destructive })[strength];

/**
 * «خريطة المحفوظ»: the whole mushaf on one page, a square for each of its pages, a row for each
 * juz', coloured by how well it is known. A row opens its juz' with its pages numbered; a page tells
 * when it was last recited and where it needs work, and can be recited or opened.
 */
export function MemorizationMapScreen() {
  const { palette: p, preferences: { riwayah } } = useReadingPreferences();
  const { index, error, retry } = usePracticeContent(riwayah);
  const { memorization, today } = usePlans();
  const record = useRiwayahPractice(riwayah);
  const heard = useHeard(riwayah);
  const [juz, setJuz] = useState<number | null>(null);
  const pages = useMemo(() => {
    if (!index) return null;
    let memorized: AyahSpan[] = [];
    try { memorized = memoryFor(memorization, riwayah, index); } catch { memorized = []; }
    return pageStrengths(index, { memorized, places: record.places, heard, standing: standingMistakes(record.places, heard, index), today });
  }, [index, memorization, riwayah, record.places, heard, today]);
  const juzs = useMemo(() => {
    const rows: { juz: number; pages: PageStrength[] }[] = [];
    for (const x of pages ?? []) { const last = rows[rows.length - 1]; if (last?.juz === x.juz) last.pages.push(x); else rows.push({ juz: x.juz, pages: [x] }); }
    return rows;
  }, [pages]);
  const count = (list: PageStrength[], strength: Strength) => list.filter((x) => x.strength === strength).length;
  const summary = (list: PageStrength[]) => {
    const known = STRENGTHS.filter((x) => count(list, x));
    return known.length ? formatList(known.map((x) => `${t(`map.strength.${x}`)}: ${t('map.pages', { count: count(list, x) })}`)) : t('map.strength.none');
  };
  const back = { label: t('common.back'), onPress: () => router.canGoBack() ? router.back() : router.replace('/home') };
  const chosen = juz === null ? undefined : juzs.find((x) => x.juz === juz);
  return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar title={t('map.title')} back={back} palette={p} />
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[page.content, { gap: 18 }]}>
      <PageTitle subtitle={t('map.subtitle')} palette={p} />
      {error ? <Alert variant="destructive" palette={p} action={<Button variant="outline" size="sm" palette={p} icon="restore" onPress={retry}>{t('common.retry')}</Button>}>{error}</Alert>
        : !pages ? <ActivityIndicator color={p.mutedForeground} style={{ marginVertical: 40 }} />
        : pages.every((x) => x.strength === 'none') ? <Empty icon="map" palette={p} title={t('map.empty')} description={t('map.emptyDetail')}>
          <Button size="lg" icon="plus" palette={p} block onPress={() => router.push('/plans/new')}>{t('map.emptyAction')}</Button>
        </Empty> : <>
          <View style={s.legend}>
            {STRENGTHS.map((x) => <View key={x} accessible style={[s.key, { backgroundColor: p.card, borderColor: p.border }]}>
              <View style={[s.swatch, { backgroundColor: toneOf(x, p) }]} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text numberOfLines={1} style={{ color: p.foreground, fontSize: 13, lineHeight: 20, fontWeight: '600' }}>{t(`map.strength.${x}`)}</Text>
                <Text style={{ color: p.mutedForeground, fontSize: 12, lineHeight: 18 }}>{t('map.pages', { count: count(pages, x) })}</Text>
              </View>
            </View>)}
          </View>
          <View style={{ gap: 2 }}>
            {juzs.map((row) => <Pressable key={row.juz} accessibilityRole="button" accessibilityLabel={t('map.juzLabel', { juz: t('map.juz', { juz: row.juz }), detail: summary(row.pages) })} accessibilityHint={t('map.juzHint')}
              onPress={() => setJuz(row.juz)} style={({ pressed }) => [s.row, { backgroundColor: pressed ? p.accent : 'transparent' }]}>
              <Text style={{ width: 24, color: p.mutedForeground, fontSize: 13, lineHeight: 20, textAlign: 'center' }}>{formatNumber(row.juz)}</Text>
              <View style={s.cells}>{row.pages.map((x) => <View key={x.page} style={[s.cell, { backgroundColor: toneOf(x.strength, p) }]} />)}</View>
            </Pressable>)}
          </View>
        </>}
    </ScrollView>
    {chosen && index && <JuzSheet key={chosen.juz} juz={chosen.juz} pages={chosen.pages} onClose={() => setJuz(null)} />}
  </SafeAreaView>;
}

/** A juz' with its pages numbered; the one chosen told under them. */
function JuzSheet({ juz, pages, onClose }: { juz: number; pages: PageStrength[]; onClose: () => void }) {
  const { palette: p, preferences: { riwayah } } = useReadingPreferences();
  const { index } = usePracticeContent(riwayah);
  const { state, begin } = usePractice();
  const open = useOpenInMushaf(riwayah);
  // The page that needs work first.
  const [chosen, setChosen] = useState(() => (['weak', 'shaky', 'due', 'strong'] as const).flatMap((x) => pages.find((y) => y.strength === x) ?? [])[0]?.page ?? pages[0].page);
  const [message, setMessage] = useState('');
  const current = pages.find((x) => x.page === chosen) ?? pages[0];
  if (!index) return null;
  const recite = () => {
    const options = { cue: 'complete' as const, reach: state.settings.reach, count: 5 };
    const places = choosePlaces(index, [{ start: current.start, end: current.end }], options);
    if (!places.length) { setMessage(t('map.noPlaces')); return; }
    onClose();
    begin(riwayah, options, places, index.ayahs.length);
    router.push('/practice/session');
  };
  const total = current.end - current.start;
  return <PrayerSheet title={t('map.juz', { juz })} onClose={onClose}>
    <View style={s.numbers}>
      {pages.map((x) => {
        const on = x.page === chosen, tone = toneOf(x.strength, p);
        // On yellow, dark ink in any theme.
        const ink = x.strength === 'shaky' ? '#1C1917' : x.strength === 'strong' || x.strength === 'weak' ? p.background : p.foreground;
        return <Pressable key={x.page} accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on} accessibilityLabel={t('map.pageLabel', { page: t('map.page', { page: x.page }), state: t(`map.strength.${x.strength}`) })}
          onPress={() => { setChosen(x.page); setMessage(''); }} style={[s.number, { backgroundColor: tone, borderColor: on ? p.foreground : 'transparent' }]}>
          <Text style={{ color: ink, fontSize: 13, lineHeight: 20, fontWeight: '600' }}>{formatNumber(x.page)}</Text>
        </Pressable>;
      })}
    </View>
    <View accessibilityLiveRegion="polite" style={[s.detail, { backgroundColor: p.card, borderColor: p.border }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={[s.swatch, { backgroundColor: toneOf(current.strength, p) }]} />
        <Text style={{ color: p.foreground, fontSize: 17, lineHeight: 30, fontFamily: 'ReaderNaskhBold' }}>{t('map.page', { page: current.page })}</Text>
        <Text style={{ flex: 1, color: p.mutedForeground, fontSize: 13 }}>{t(`map.strength.${current.strength}`)}</Text>
      </View>
      {current.memorized > 0 && <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 21 }}>{current.memorized === total ? t('map.whole') : t('map.partly', { known: current.memorized, total })}</Text>}
      {(current.memorized > 0 || current.last) && <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 21 }}>{current.last ? t('map.last', { date: shortDate(current.last) }) : t('map.never')}</Text>}
      {current.mistakes.length > 0 && <Text style={{ color: p.foreground, fontSize: 13, lineHeight: 21 }}>{t('map.mistakes', { places: formatList(current.mistakes.slice(0, 4).map((m) => placeLabel(index, m.ordinal))) })}</Text>}
    </View>
    {!!message && <Alert palette={p}>{message}</Alert>}
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <View style={{ flex: 1 }}><Button icon="practice" palette={p} block onPress={recite}>{t('map.recite')}</Button></View>
      <View style={{ flex: 1 }}><Button variant="outline" icon="book" palette={p} block onPress={() => { onClose(); open(index, current.start); }}>{t('map.open')}</Button></View>
    </View>
  </PrayerSheet>;
}

const s = StyleSheet.create({
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  key: { flexBasis: '47%', flexGrow: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 8, borderRadius: readerShape.lg, borderWidth: StyleSheet.hairlineWidth },
  swatch: { width: 14, height: 14, borderRadius: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 26, borderRadius: readerShape.control },
  // Pages run from right to left, as the mushaf's.
  cells: { flex: 1, flexDirection: 'row', gap: 2 },
  cell: { flex: 1, maxWidth: 28, height: 18, borderRadius: 3 },
  numbers: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  number: { width: 48, height: 44, borderRadius: readerShape.control, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  detail: { padding: 14, gap: 4, borderRadius: readerShape.card, borderWidth: StyleSheet.hairlineWidth },
});
