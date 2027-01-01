import { View } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { Rosette } from '@/components/gilding/pieces';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { t } from '@/i18n';
import { useFasting } from './provider';

/** The days of Ramadan to make up, as its log tells: how many are left, gilded as they are fasted. Nothing when none were missed. */
export function OwedDays() {
  const { palette: p } = useReadingPreferences();
  const { owed, left } = useFasting();
  const all = owed.reduce((sum, debt) => sum + debt.owed, 0);
  if (!all) return null;
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
    <Rosette value={(all - left) / all} size={48} palette={p} />
    <View style={{ flex: 1, minWidth: 0 }}>
      <Text accessibilityRole="header" style={{ color: p.foreground, fontSize: 20, lineHeight: 32, fontFamily: 'ReaderNaskhBold' }}>{t('fasting.owed.title')}</Text>
      <Text accessibilityLiveRegion="polite" style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 21 }}>{t('fasting.owed.left', { count: left })}</Text>
      {left > 0 && <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 21 }}>{t('fasting.owed.how')}</Text>}
    </View>
  </View>;
}
