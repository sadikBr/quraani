import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { BrushStroke } from '@/components/craft/marks';
import { Rail } from '@/components/gilding/pieces';
import { RailControl } from '@/features/quran-reader/components/reading/rail-control';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-icon';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { formatNumber, t } from '@/i18n';
import { brightnessSupported } from './screen';
import { setBrightness, useBrightness } from './store';

/** As many places on the rail as a finger can tell. */
const STEPS = 100;

/**
 * How bright the app is, whatever the phone: a rail from dim, on the right, to bright, under the
 * finger at once; and at its end «كالهاتف», over a stroke of gold while the app follows the phone.
 * Nothing where an app has no brightness of its own.
 */
export function BrightnessRail({ palette: p }: { palette: ReaderPalette }) {
  const { level, phone } = useBrightness();
  if (!brightnessSupported) return null;
  const follows = level === null, value = level ?? phone;
  return <View style={s.row} {...(Platform.OS === 'web' ? { dir: 'rtl' } : {})}>
    <ReaderIcon name="dim" color={p.mutedForeground} size={19} />
    <View style={{ flex: 1, height: 44, justifyContent: 'center' }}>
      <View style={{ opacity: follows ? 0.5 : 1 }}><Rail value={value} stops={2} palette={p} /></View>
      <View style={[StyleSheet.absoluteFill, { justifyContent: 'center' }]}>
        <RailControl value={value} steps={STEPS} label={t('settings.brightness.label')} valueText={follows ? t('settings.brightness.phone') : formatNumber(value, { style: 'percent' })} onChange={setBrightness} />
      </View>
    </View>
    <ReaderIcon name="sun" color={p.foreground} size={21} />
    <Pressable accessibilityRole="switch" accessibilityLabel={t('settings.brightness.phoneLabel')} accessibilityState={{ checked: follows }} aria-checked={follows} onPress={() => setBrightness(follows ? phone : null)} hitSlop={6}
      style={({ pressed }) => [s.phone, { opacity: pressed ? 0.6 : 1 }]}>
      <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ color: follows ? p.ornament : p.mutedForeground, fontSize: 15, lineHeight: 24, fontWeight: '600' }}>{t('settings.brightness.phone')}</Text>
      <BrushStroke on={follows} width={34} color={p.ornament} />
    </Pressable>
  </View>;
}

const s = StyleSheet.create({
  row: { ...Platform.select({ native: { direction: 'rtl' as const } }), flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16 },
  phone: { minWidth: 54, height: 44, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 2 },
});
