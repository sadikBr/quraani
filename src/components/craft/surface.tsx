import { createContext, useContext, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { readerElevation } from '@/features/quran-reader/design';
import type { ReaderPalette } from '@/features/quran-reader/theme';

const Inside = createContext(false);
/** Whether what is drawn is already on a surface (a group, an arched panel, the lawh). */
export const useOnSurface = () => useContext(Inside);
export const OnSurface = ({ children }: { children: ReactNode }) => <Inside.Provider value={true}>{children}</Inside.Provider>;

/** In the gilding design a page of settings lies open: what is on it has no surface under each group. */
export const OpenPage = ({ palette, children }: { palette: ReaderPalette; children: ReactNode }) => palette.gilding ? <OnSurface>{children}</OnSurface> : children;

/**
 * What belongs together, on one soft surface: no outline, and no lines in it; the space between
 * surfaces parts them. One placed within another adds nothing, so a group is never boxed twice.
 */
export function Surface({ palette: p, children, style, radiogroup }: { palette: ReaderPalette; children: ReactNode; style?: StyleProp<ViewStyle>; /** What is chosen on it, when it holds a few ways to choose one from. */ radiogroup?: string }) {
  const role = radiogroup ? { accessibilityRole: 'radiogroup' as const, accessibilityLabel: radiogroup } : undefined;
  if (useOnSurface()) return <View {...role} style={[s.within, style]}>{children}</View>;
  return <View {...role} style={[s.surface, { backgroundColor: p.card }, p.gilding && { borderRadius: 9 }, readerElevation(1, p), style]}><OnSurface>{children}</OnSurface></View>;
}

/** A setting on a surface: its name, and what sets it beside it (or under it, when it needs the width). */
export function Setting({ title, detail, under = false, palette: p, children }: { title: string; detail?: string; under?: boolean; palette: ReaderPalette; children: ReactNode }) {
  return <View style={[s.setting, under ? s.under : s.beside]}>
    <Text style={{ color: p.foreground, fontSize: 16, lineHeight: 24, fontWeight: '600', flexShrink: 1 }}>{title}</Text>
    {under ? children : <View style={{ flex: 1, maxWidth: 210 }}>{children}</View>}
    {!!detail && <Text style={{ width: '100%', color: p.mutedForeground, fontSize: 13, lineHeight: 20 }}>{detail}</Text>}
  </View>;
}

const s = StyleSheet.create({
  surface: { borderRadius: 18, padding: 16, gap: 14 },
  within: { gap: 14 },
  setting: { paddingVertical: 10 },
  beside: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 16, rowGap: 6 },
  under: { gap: 8 },
});
