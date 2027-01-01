import { View } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { Rosette } from '@/components/gilding/pieces';
import { Button } from '@/components/ui';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { ramadanMonth } from '@/features/ramadan/log';
import { t } from '@/i18n';
import { MOST_OWED } from './log';
import { useFasting } from './provider';

/** The days of Ramadan to make up: how many are left, gilded as they are fasted, and the count, which the user sets. */
export function OwedDays() {
  const { palette: p } = useReadingPreferences();
  const { owed, left, today, offset, setOwed } = useFasting();
  const all = owed.reduce((sum, debt) => sum + debt.owed, 0);
  // Counted on the last Ramadan; taken from the last one that has any the log of its days does not hold.
  const last = ramadanMonth(today, offset, true).year, on = owed.find((debt) => debt.year === last);
  const spare = [...owed].reverse().find((debt) => debt.left > 0 && debt.owed > debt.logged);
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
    <Rosette value={all ? (all - left) / all : 0} size={48} palette={p} />
    <View style={{ flex: 1, minWidth: 0 }}>
      <Text accessibilityRole="header" style={{ color: p.foreground, fontSize: 20, lineHeight: 32, fontFamily: 'ReaderNaskhBold' }}>{t('fasting.owed.title')}</Text>
      <Text accessibilityLiveRegion="polite" style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 21 }}>{all ? t('fasting.owed.left', { count: left }) : t('fasting.owed.detail')}</Text>
    </View>
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {left > 0 && <Button size="sm" variant="outline" palette={p} icon="minus" label={t('fasting.owed.less')} disabled={!spare} onPress={() => { if (spare) setOwed(spare.year, spare.owed - 1); }} />}
      <Button size="sm" variant="outline" palette={p} icon="plus" label={t('fasting.owed.more')} disabled={all >= MOST_OWED} onPress={() => setOwed(last, (on?.owed ?? 0) + 1)} />
    </View>
  </View>;
}
