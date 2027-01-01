import { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { IconSeal } from '@/components/gilding/sheet';
import { BrightnessRail } from '@/features/brightness/brightness-rail';
import { brightnessSupported } from '@/features/brightness/screen';
import type { ReaderPalette } from '../../theme';
import type { ReaderIconName } from '../ui/reader-chrome';
import { t } from '@/i18n';

/** What the reader's tools button opens over the bottom bar: the marks, the tajweed lessons and the brightness, whose rail opens under them. */
export function ReaderTools({ palette, onLeave }: { palette: ReaderPalette; /** A tool that opens a page of its own was chosen. */ onLeave: () => void }) {
  const [lighting, setLighting] = useState(false);
  const tool = (icon: ReaderIconName, name: string, label: string, onPress: () => void, open?: boolean) => <Pressable accessibilityRole={open === undefined ? 'link' : 'button'} accessibilityLabel={label} accessibilityState={{ expanded: open }} aria-expanded={open} onPress={onPress}
    style={({ pressed }) => [s.tool, { opacity: pressed ? 0.6 : 1 }]}>
    <IconSeal icon={icon} on={!!open} size={50} palette={palette} />
    <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ color: open ? palette.ornament : palette.foreground, fontSize: 14, lineHeight: 21, fontWeight: '600' }}>{name}</Text>
  </Pressable>;
  const go = (href: '/bookmarks' | '/tajweed') => { onLeave(); router.push(href); };
  return <View style={s.tools} {...(Platform.OS === 'web' ? { dir: 'rtl' } : {})}>
    <View style={s.row}>
      {tool('bookmark', t('reader.tools.bookmarks'), t('reader.controls.bookmarks'), () => go('/bookmarks'))}
      {tool('learn', t('reader.tools.tajweed'), t('tajweed.title'), () => go('/tajweed'))}
      {brightnessSupported && tool('sun', t('reader.tools.brightness'), t('settings.brightness.label'), () => setLighting((open) => !open), lighting)}
    </View>
    {lighting && <BrightnessRail palette={palette} />}
  </View>;
}

const s = StyleSheet.create({
  tools: { ...Platform.select({ native: { direction: 'rtl' as const } }), paddingTop: 12, paddingBottom: 2, gap: 4 },
  row: { flexDirection: 'row', justifyContent: 'center', gap: 22 },
  tool: { minWidth: 76, alignItems: 'center', gap: 4 },
});
