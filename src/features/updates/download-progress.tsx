import { Text as NativeText, View } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { Progress } from '@/components/ui';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { t } from '@/i18n';

/** How far an update has come down: what is happening and its percentage, over a bar filled as far. */
export function DownloadProgress({ progress, palette: p }: { progress: number; palette: ReaderPalette }) {
  const percent = Math.round(progress * 100), label = t('updates.downloading', { percent });
  return <View style={{ gap: 6, paddingBottom: 6 }}>
    <View aria-hidden importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
      <Text style={{ color: p.foreground, fontSize: 15, lineHeight: 26, fontWeight: '600' }}>{t('updates.coming')}</Text>
      <NativeText style={{ color: p.gilding ? p.ornament : p.foreground, fontSize: p.gilding ? 23 : 17, lineHeight: 30, fontFamily: p.gilding ? 'MarkaziSemiBold' : 'UiNumericSemiBold' }}>{t('plans.percent', { percent })}</NativeText>
    </View>
    <Progress value={progress} palette={p} label={label} />
  </View>;
}
