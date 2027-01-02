import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { useSvgId } from '@/components/gilding/metal';
import { alarmsSupported } from '@/features/alarms/phone';
import { BrightnessColumn } from '@/features/brightness/brightness-column';
import { gild } from '../../gilding';
import type { ReaderPalette } from '../../theme';
import { ReaderIcon, type ReaderIconName } from '../ui/reader-chrome';
import { t } from '@/i18n';

const SIZE = 48, GAP = 16;

/**
 * The mushaf's tools: round buttons one over the other, in line with the button that opens them
 * (`center`, from the page's left), each with its name beside it; the page fades out behind them.
 * The brightness takes their place as one upright bar, over the page as it is.
 */
export function ReaderTools({ center, bottom, palette: p, onClose }: { palette: ReaderPalette; center: number; /** The height of the bar they stand on. */ bottom: number; onClose: () => void }) {
  const { leather, foil } = gild(p);
  const [lighting, setLighting] = useState(false);
  const length = Math.max(120, Math.min(210, useWindowDimensions().height - bottom - 190));
  const go = (href: '/bookmarks' | '/tajweed' | '/mutun' | '/alarms') => { onClose(); router.push(href); };
  const tools: { icon: ReaderIconName; name: string; label: string; link?: boolean; onPress: () => void }[] = [
    { icon: 'bookmark', name: t('reader.tools.bookmarks'), label: t('reader.controls.bookmarks'), link: true, onPress: () => go('/bookmarks') },
    { icon: 'learn', name: t('reader.tools.tajweed'), label: t('tajweed.title'), link: true, onPress: () => go('/tajweed') },
    { icon: 'scroll', name: t('mutun.title'), label: t('mutun.title'), link: true, onPress: () => go('/mutun') },
    ...(alarmsSupported ? [{ icon: 'alarm' as const, name: t('alarms.title'), label: t('alarms.title'), link: true, onPress: () => go('/alarms') }] : []),
    { icon: 'sun', name: t('reader.tools.brightness'), label: t('settings.brightness.label'), onPress: () => setLighting(true) },
  ];
  const column = { position: 'absolute' as const, left: center - SIZE / 2, bottom: bottom + GAP };
  const web = Platform.OS === 'web' ? { dir: 'ltr' } : {};
  if (lighting) return <View pointerEvents="box-none" style={s.fill} {...web}><Rise style={column}><BrightnessColumn length={length} width={SIZE} palette={p} style={s.shadow} /></Rise></View>;
  return <View style={s.fill} {...web}>
    <Fade color={p.background} />
    <Pressable accessibilityRole="button" accessibilityLabel={t('reader.tools.close')} onPress={onClose} style={StyleSheet.absoluteFill} />
    <View pointerEvents="box-none" style={[column, { gap: GAP }]}>
      {tools.map(({ icon, name, label, link, onPress }, i) => <Rise key={icon} wait={(tools.length - 1 - i) * 35}>
        <Pressable accessibilityRole={link ? 'link' : 'button'} accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [s.tool, { opacity: pressed ? 0.6 : 1 }]}>
          <View style={[s.round, s.shadow, { backgroundColor: leather.base }]}><ReaderIcon name={icon} color={foil} size={22} /></View>
          <Text numberOfLines={1} style={{ color: p.foreground, fontSize: 19, lineHeight: 32, fontFamily: 'ReaderNaskhBold' }}>{name}</Text>
        </Pressable>
      </Rise>)}
    </View>
  </View>;
}

/** Comes up into its place, `wait` after those below it. */
function Rise({ wait = 0, style, children }: { wait?: number; style?: object; children: ReactNode }) {
  const [at] = useState(() => new Animated.Value(0));
  useEffect(() => { Animated.timing(at, { toValue: 1, delay: wait, duration: 200, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' }).start(); }, [at, wait]);
  return <Animated.View style={[style, { opacity: at, transform: [{ translateY: at.interpolate({ inputRange: [0, 1], outputRange: [22, 0] }) }] }]}>{children}</Animated.View>;
}

/** The page fading away toward its foot. */
function Fade({ color }: { color: string }) {
  const id = useSvgId(), [at] = useState(() => new Animated.Value(0));
  useEffect(() => { Animated.timing(at, { toValue: 1, duration: 160, useNativeDriver: Platform.OS !== 'web' }).start(); }, [at]);
  return <Animated.View pointerEvents="none" aria-hidden style={[StyleSheet.absoluteFill, { opacity: at }]}>
    <Svg width="100%" height="100%">
      <Defs><LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor={color} stopOpacity={0.35} /><Stop offset="0.55" stopColor={color} stopOpacity={0.88} /><Stop offset="0.75" stopColor={color} stopOpacity={0.97} /><Stop offset="1" stopColor={color} stopOpacity={0.98} />
      </LinearGradient></Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  </Animated.View>;
}

const s = StyleSheet.create({
  // Laid left to right, or the phone would turn `left` to the right, away from the button they stand on.
  fill: { ...Platform.select({ native: { direction: 'ltr' as const } }), position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, zIndex: 1 },
  // The name stands to the right of its button, which is at the page's left.
  tool: { ...Platform.select({ native: { direction: 'ltr' as const } }), flexDirection: 'row', alignItems: 'center', gap: 14 },
  round: { width: SIZE, height: SIZE, borderRadius: SIZE / 2, alignItems: 'center', justifyContent: 'center' },
  shadow: { boxShadow: '0 4px 14px rgba(0, 0, 0, 0.22)' },
});
