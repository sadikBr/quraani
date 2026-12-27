import { useState } from 'react';
import { View } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { Tabs } from '@/components/ui';
import { RIWAYAT, type Riwayah } from '@/features/quran-reader/riwayat';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { t } from '@/i18n';
import { usePractice } from './provider';

export const isRiwayah = (value: unknown): value is Riwayah => typeof value === 'string' && Object.prototype.hasOwnProperty.call(RIWAYAT, value);

/**
 * The riwayah one's memorization is practised in («التسميع», «التلقين», the voice and the garden):
 * the reader's, unless another was chosen here, which changes nothing in the reader. A page opened
 * on a place (`opened`, its riwayah) keeps to it, as its ayahs are numbered there, until one chooses.
 */
export function usePracticeRiwayah(opened?: unknown) {
  const { preferences } = useReadingPreferences();
  const { state: { settings }, setSettings } = usePractice();
  const [place, setPlace] = useState<Riwayah | null>(() => isRiwayah(opened) ? opened : null);
  const riwayah = place ?? settings.riwayah ?? preferences.riwayah;
  const choose = (next: Riwayah) => {
    setPlace(null);
    // The reader's own is not kept: a change of the reader's riwayah is then followed here.
    setSettings({ ...settings, riwayah: next === preferences.riwayah ? undefined : next });
  };
  return { riwayah, choose, /** It is still the place the page was opened on. */ placed: place !== null };
}

/** Warsh or Hafs, side by side. */
export function RiwayahChoice({ value, palette: p, onChange }: { value: Riwayah; palette: ReaderPalette; onChange: (value: Riwayah) => void }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
    <Text style={{ color: p.foreground, fontSize: 15, fontWeight: '600' }}>{t('practice.riwayahChoice')}</Text>
    <View style={{ flex: 1 }}>
      <Tabs role="radio" palette={p} label={t('practice.riwayahChoice')} value={value} onChange={onChange} options={(['warsh', 'hafs'] as const).map((id) => ({ value: id, label: RIWAYAT[id].name }))} />
    </View>
  </View>;
}
