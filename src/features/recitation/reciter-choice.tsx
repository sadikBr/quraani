import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { Row, RowGroup } from '@/components/craft/page';
import { Alert, Button } from '@/components/ui';
import type { Reciter } from '@/lib/quranpedia/reciters';
import type { Quran } from '@/lib/quranpedia/types';
import { RIWAYAT, type Riwayah } from '@/features/quran-reader/riwayat';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-chrome';
import type { ListeningMode } from '@/features/quran-reader/state/reading-preferences';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { formatList, t } from '@/i18n';
import { chooseReciter } from './catalog';
import { pause, recitationState, resume, takeUpWith } from './player';
import { useReciters } from './reciter-source';
import { reciterDetail, ReciterSheet, ReciterStar } from './reciter-sheet';

/** A riwayah's reciters, and the one chosen for it: the same choice wherever its ayahs are heard. */
export function useReciterChoice(quran: Quran | undefined, riwayah: Riwayah, listening: ListeningMode = 'ayah') {
  const { preferences, update } = useReadingPreferences();
  const catalog = useReciters(quran?.riwayah.id, listening);
  const whole = listening === 'surah';
  const reciter = quran ? chooseReciter(catalog.reciters, quran.riwayah.id, (whole ? preferences.surahReciters : preferences.reciters)[riwayah], listening) : null;
  const choose = (next: Reciter) => update(whole ? { surahReciters: { ...preferences.surahReciters, [riwayah]: next.id } } : { reciters: { ...preferences.reciters, [riwayah]: next.id } });
  return { ...catalog, reciter, choose };
}

/**
 * Choosing the reciter where he is heard. A recitation under way waits while the sheet is open
 * (its samples may stop it), and goes on from its ayah with the one chosen, or as it was. Shown by
 * the page itself, not by what the recitation shows: that may go when a sample stops it.
 */
export function ReciterPicker({ quran, riwayah, listening = 'ayah', palette: p, onClose }: { quran: Quran; riwayah: Riwayah; listening?: ListeningMode; palette: ReaderPalette; onClose: () => void }) {
  const { reciters, reciter, choose } = useReciterChoice(quran, riwayah, listening);
  const before = useRef<{ playing: boolean; takeUp: ReturnType<typeof takeUpWith> } | null>(null);
  useEffect(() => {
    const { status, mushafId } = recitationState();
    if (before.current || mushafId !== quran.id) return;
    before.current = { playing: status === 'playing' || status === 'loading', takeUp: takeUpWith() };
    pause();
  }, [quran]);
  const goOn = (next?: Reciter) => {
    onClose();
    const { playing, takeUp } = before.current ?? {};
    // Still there, only waiting: no sample stopped it.
    if (playing && recitationState().status === 'paused' && (!next || next.id === reciter?.id)) { resume(); return; }
    if (takeUp && (next ? next.id !== reciter?.id || playing : playing)) takeUp(next);
  };
  return <ReciterSheet reciters={reciters} selected={reciter?.id} quran={quran} listening={listening} palette={p}
    subtitle={t(listening === 'surah' ? 'recitation.reciterSheet.surahSubtitle' : 'recitation.reciterSheet.subtitle', { riwayah: RIWAYAT[riwayah].label })}
    onClose={() => goOn()} onSelect={(next) => { choose(next); goOn(next); }} />;
}

/** The reciter as a setting of a page: his star, his name, and choosing another. */
export function ReciterField({ quran, riwayah, palette: p }: { quran: Quran | undefined; riwayah: Riwayah; palette: ReaderPalette }) {
  const { reciter, loading, failed, retry } = useReciterChoice(quran, riwayah);
  const [picking, setPicking] = useState(false);
  if (failed) return <Alert variant="destructive" palette={p} action={<Button variant="outline" size="sm" palette={p} onPress={retry}>{t('common.retry')}</Button>}>{t('recitation.errors.reciters')}</Alert>;
  if (!quran || loading) return <View style={s.waiting}><ActivityIndicator color={p.ornament} /></View>;
  if (!reciter) return <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 22 }}>{t('recitation.errors.noReciter')}</Text>;
  return <>
    <RowGroup palette={p}><Row leading={<ReciterStar name={reciter.name} size={40} current palette={p} />} title={reciter.name} detail={reciterDetail(reciter)}
      label={formatList([t('recitation.settings.reciter.change'), reciter.name])} palette={p} onPress={() => setPicking(true)} /></RowGroup>
    {picking && <ReciterPicker quran={quran} riwayah={riwayah} palette={p} onClose={() => setPicking(false)} />}
  </>;
}

/** The reciter being heard, small, to choose another from where he is heard. */
export function ReciterChip({ name, palette: p, onPress }: { name: string; palette: ReaderPalette; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={formatList([t('recitation.settings.reciter.change'), name])} onPress={onPress} hitSlop={8}
    style={({ pressed }) => [s.chip, { opacity: pressed ? 0.6 : 1 }]}>
    <ReaderIcon name="headphones" color={p.ornament} size={14} />
    <Text numberOfLines={1} style={{ color: p.foreground, fontSize: 13, lineHeight: 20, fontWeight: '600', flexShrink: 1 }}>{name}</Text>
    <ReaderIcon name="chevron-down" color={p.mutedForeground} size={14} />
  </Pressable>;
}

const s = StyleSheet.create({
  waiting: { minHeight: 64, alignItems: 'center', justifyContent: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', alignSelf: 'center', maxWidth: '100%', gap: 6, minHeight: 32 },
});
