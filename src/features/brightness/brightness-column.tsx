import { useMemo } from 'react';
import { PanResponder, View, type StyleProp, type ViewStyle } from 'react-native';
import { useMetal } from '@/components/gilding/context';
import { ON_GOLD } from '@/components/gilding/metal';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-icon';
import { gild, METALS } from '@/features/quran-reader/gilding';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { formatNumber, t } from '@/i18n';
import { brightnessNow, setBrightness, useBrightness } from './store';

const STEP = 0.1, TAP = 4;
const set = (level: number) => setBrightness(Math.max(0, Math.min(1, level)));

/** A finger on a bar `length` tall: it moves the level from where it is, as far as it goes; a tap takes it to the place touched. */
function follow(length: number) {
  let from = 0, touched = 0;
  return PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: (event) => { from = brightnessNow(); touched = event.nativeEvent.locationY; },
    onPanResponderMove: (_, { dy }) => { if (Math.abs(dy) >= TAP) set(from - dy / length); },
    onPanResponderRelease: (_, { dx, dy }) => { if (Math.abs(dx) < TAP && Math.abs(dy) < TAP) set(1 - touched / length); },
    // The page does not turn under a finger on the bar.
    onPanResponderTerminationRequest: () => false,
    onShouldBlockNativeResponder: () => true,
  });
}

/**
 * The brightness of the app as one upright bar, filled from its foot, a sun at the foot of it. Until
 * it is first moved the app is as bright as the phone.
 */
export function BrightnessColumn({ length, width, palette: p, style }: { length: number; width: number; palette: ReaderPalette; style?: StyleProp<ViewStyle> }) {
  const { level, phone } = useBrightness(), { leather, foil } = gild(p), gold = METALS[useMetal()].flat;
  const value = level ?? phone, drag = useMemo(() => follow(length), [length]), icon = 22, foot = (width - icon) / 2;
  return <View accessible accessibilityRole="adjustable" accessibilityLabel={t('settings.brightness.label')} accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100), text: formatNumber(value, { style: 'percent' }) }}
    accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={(event) => set(value + (event.nativeEvent.actionName === 'increment' ? STEP : -STEP))}
    style={[{ width, height: length, borderRadius: width / 2, overflow: 'hidden', backgroundColor: leather.base }, style]} {...drag.panHandlers}>
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: value * length, backgroundColor: gold }} />
    <View pointerEvents="none" style={{ position: 'absolute', left: foot, bottom: foot }}><ReaderIcon name="sun" color={value * length > foot + icon / 2 ? ON_GOLD : foil} size={icon} /></View>
  </View>;
}
