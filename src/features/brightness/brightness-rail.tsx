import { Platform, StyleSheet, View } from 'react-native';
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
 * finger at once. Nothing where an app has no brightness of its own.
 */
export function BrightnessRail({ palette: p }: { palette: ReaderPalette }) {
  const { level, phone } = useBrightness();
  if (!brightnessSupported) return null;
  const value = level ?? phone;
  return <View style={s.row} {...(Platform.OS === 'web' ? { dir: 'rtl' } : {})}>
    <ReaderIcon name="dim" color={p.mutedForeground} size={19} />
    <View style={{ flex: 1, height: 44, justifyContent: 'center' }}>
      <Rail value={value} stops={2} palette={p} />
      <View style={[StyleSheet.absoluteFill, { justifyContent: 'center' }]}>
        <RailControl value={value} steps={STEPS} label={t('settings.brightness.label')} valueText={formatNumber(value, { style: 'percent' })} onChange={setBrightness} />
      </View>
    </View>
    <ReaderIcon name="sun" color={p.foreground} size={21} />
  </View>;
}

const s = StyleSheet.create({
  row: { ...Platform.select({ native: { direction: 'rtl' as const } }), flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16 },
});
