import { useMemo } from 'react';
import { PanResponder, View } from 'react-native';
import { Rail } from '@/components/gilding/pieces';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-icon';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { formatNumber, t } from '@/i18n';
import { setBrightness, useBrightness } from './store';

/** The thickness of `Rail` with its stone, and the half of the stone its ends keep. */
const THICK = 26, REST = 11.5;
const STEP = 0.1;

/** What follows the finger along a rail `length` tall: the place it touches, then as far as it goes. */
function follow(length: number) {
  let from = 0;
  const at = (y: number) => setBrightness(Math.max(0, Math.min(1, 1 - (y - REST) / (length - REST * 2))));
  return PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: (event) => { from = event.nativeEvent.locationY; at(from); },
    onPanResponderMove: (_, { dy }) => at(from + dy),
    // The page does not turn under a finger on the rail.
    onPanResponderTerminationRequest: () => false,
    onShouldBlockNativeResponder: () => true,
  });
}

/**
 * The brightness of the app as an upright rail, brighter upward, `length` tall and `width` wide to the
 * finger: it takes the place touched and follows it. Until it is first touched the app is as bright as
 * the phone.
 */
export function BrightnessColumn({ length, width, palette: p }: { length: number; width: number; palette: ReaderPalette }) {
  const { level, phone } = useBrightness();
  const value = level ?? phone;
  const drag = useMemo(() => follow(length), [length]);
  const step = (by: number) => setBrightness(Math.max(0, Math.min(1, value + by)));
  return <View style={{ width, alignItems: 'center' }}>
    <ReaderIcon name="sun" color={p.foreground} size={21} />
    <View accessible accessibilityRole="adjustable" accessibilityLabel={t('settings.brightness.label')} accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100), text: formatNumber(value, { style: 'percent' }) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={(event) => step(event.nativeEvent.actionName === 'increment' ? STEP : -STEP)}
      style={{ width, height: length, marginVertical: 8 }} {...drag.panHandlers}>
      {/* The rail lies along the page and is filled from its right: turned, from its foot. */}
      <View pointerEvents="none" style={{ position: 'absolute', width: length, height: THICK, left: (width - length) / 2, top: (length - THICK) / 2, transform: [{ rotate: '90deg' }] }}>
        <Rail value={value} stops={2} palette={p} />
      </View>
    </View>
    <ReaderIcon name="dim" color={p.mutedForeground} size={19} />
  </View>;
}
