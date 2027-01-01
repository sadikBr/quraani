import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { Leather } from '@/components/gilding/pieces';
import { BrightnessColumn } from '@/features/brightness/brightness-column';
import { brightnessSupported } from '@/features/brightness/screen';
import { readerElevation } from '../../design';
import type { ReaderPalette } from '../../theme';
import { ReaderIcon, type ReaderIconName } from '../ui/reader-chrome';
import { t } from '@/i18n';

/** How wide the capsule is with its words, and as a rail; the height of a tool. */
const WIDTH = 76, RAIL = 54, TOOL = 66;

/**
 * The mushaf's tools, a slim capsule of leather floating over the page above the button that opens
 * it: the marks, the tajweed lessons, and the brightness, for which the capsule itself becomes an
 * upright rail.
 */
export function ReaderTools({ palette: p, onLeave }: { palette: ReaderPalette; /** A tool that opens a page of its own was chosen. */ onLeave: () => void }) {
  const [lighting, setLighting] = useState(false);
  const rail = Math.max(96, Math.min(190, useWindowDimensions().height - 400));
  // It rises from the button.
  const [rise] = useState(() => new Animated.Value(0));
  useEffect(() => { Animated.timing(rise, { toValue: 1, duration: 170, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' }).start(); }, [rise]);
  const tool = (icon: ReaderIconName, name: string, label: string, role: 'link' | 'button', onPress: () => void) => <Pressable accessibilityRole={role} accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [s.tool, { opacity: pressed ? 0.55 : 1 }]}>
    <ReaderIcon name={icon} color={p.ornament} size={24} />
    <Text numberOfLines={1} maxFontSizeMultiplier={1.15} style={{ color: p.foreground, fontSize: 14, lineHeight: 21, fontWeight: '500' }}>{name}</Text>
  </Pressable>;
  const go = (href: '/bookmarks' | '/tajweed') => { onLeave(); router.push(href); };
  return <Animated.View style={[s.capsule, readerElevation(4, p), { width: (lighting ? RAIL : WIDTH) + 3, borderColor: p.ornament, backgroundColor: p.card, opacity: rise, transformOrigin: 'bottom left',
    transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }, { scale: rise.interpolate({ inputRange: [0, 1], outputRange: [0.86, 1] }) }] }]} {...(Platform.OS === 'web' ? { dir: 'rtl' } : {})}>
    <Leather palette={p} style={{ borderRadius: RADIUS - 1.5 }} />
    {lighting ? <View style={{ paddingVertical: 16 }}><BrightnessColumn length={rail} width={RAIL} palette={p} /></View> : <View style={{ paddingVertical: 8 }}>
      {tool('bookmark', t('reader.tools.bookmarks'), t('reader.controls.bookmarks'), 'link', () => go('/bookmarks'))}
      {tool('learn', t('reader.tools.tajweed'), t('tajweed.title'), 'link', () => go('/tajweed'))}
      {brightnessSupported && tool('sun', t('reader.tools.brightness'), t('settings.brightness.label'), 'button', () => setLighting(true))}
    </View>}
  </Animated.View>;
}

const RADIUS = 26;
const s = StyleSheet.create({
  capsule: { ...Platform.select({ native: { direction: 'rtl' as const } }), borderRadius: RADIUS, borderWidth: 1.5 },
  tool: { height: TOOL, alignItems: 'center', justifyContent: 'center', gap: 3 },
});
