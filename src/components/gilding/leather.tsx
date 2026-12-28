import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { ReaderIcon, type ReaderIconName } from '@/features/quran-reader/components/ui/reader-icon';
import { readerLayout } from '@/features/quran-reader/design';
import { gild } from '@/features/quran-reader/gilding';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { formatList } from '@/i18n';
import { LeatherPanel } from './boards';
import { groundPalette } from './context';
import { ON_GOLD, Plate } from './metal';
import { Stamp } from './pieces';

/** What pages lay on leather in the gilding design: a titled band, its rows, its figures and its buttons. */

/** What spans the page from edge to edge, inside its gutters. */
export function FullWidth({ children, style }: { children: ReactNode; style?: object | false }) {
  const { width } = useWindowDimensions();
  return <View style={[{ alignSelf: 'stretch', marginHorizontal: -readerLayout.gutter - Math.max(0, (width - readerLayout.maxWidth) / 2) }, style]}>{children}</View>;
}

/** What the middle of the board says: a number in gold, and what it counts. */
export function BoardCount({ value, caption, small = false }: { value: string; caption?: string; small?: boolean }) {
  const { palette } = useReadingPreferences(), p = groundPalette(palette, 'leather');
  return <>
    <Text maxFontSizeMultiplier={1.1} style={{ color: gild(palette).foil, fontSize: small ? 30 : 46, lineHeight: small ? 46 : 70, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{value}</Text>
    {!!caption && <Text maxFontSizeMultiplier={1.1} numberOfLines={2} style={{ color: p.foreground, fontSize: small ? 12.5 : 16, lineHeight: small ? 18 : 24, marginTop: small ? -6 : -4, textAlign: 'center' }}>{caption}</Text>}
  </>;
}

/** A band of leather across the page with its heading in gold, and what it holds. */
export function LeatherSection({ title, detail, children, gap = 4, fill = false }: { /** It goes on to the foot of the page. */ fill?: boolean; title: string; detail?: string; children: ReactNode; gap?: number }) {
  const { palette: p } = useReadingPreferences(), { foil, hideMuted } = gild(p);
  return <FullWidth style={fill && { flexGrow: 1 }}><LeatherPanel palette={p} fill={fill} style={{ gap, paddingVertical: 18 }}>
    <View style={{ alignItems: 'center', marginBottom: 6 }}>
      <Text accessibilityRole="header" style={{ color: foil, fontSize: 21, lineHeight: 34, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{title}</Text>
      {!!detail && <Text style={{ color: hideMuted, fontSize: 14.5, lineHeight: 21, textAlign: 'center' }}>{detail}</Text>}
    </View>
    {children}
  </LeatherPanel></FullWidth>;
}

/** A line said of what is on the leather, in its middle. */
export function LeatherNote({ text }: { text: string }) {
  const { palette: p } = useReadingPreferences();
  return <Text style={{ color: p.mutedForeground, fontSize: 15, lineHeight: 24, textAlign: 'center' }}>{text}</Text>;
}
/** The number in the middle of a small board. */
export function LineCount({ value }: { value: string }) {
  const { palette: p } = useReadingPreferences();
  return <Text maxFontSizeMultiplier={1.1} numberOfLines={1} style={{ color: gild(p).foil, fontSize: 22, lineHeight: 34, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{value}</Text>;
}

/** A small button of words on the leather: a plate of gold (`main`), or gold words alone. */
export function LeatherButton({ text, icon, main = false, label, hint, onPress }: { text: string; icon?: ReaderIconName; main?: boolean; label?: string; hint?: string; onPress: () => void }) {
  const { palette: p } = useReadingPreferences(), ink = main ? ON_GOLD : gild(p).foil;
  return <Pressable accessibilityRole="button" accessibilityLabel={label ?? text} accessibilityHint={hint} onPress={onPress} hitSlop={6} style={({ pressed }) => [s.small, !main && { paddingHorizontal: 6 }, { opacity: pressed ? 0.7 : 1 }]}>
    {main && <Plate />}
    {icon && <ReaderIcon name={icon} color={ink} size={16} />}
    <Text style={{ color: ink, fontSize: 15, lineHeight: 23, fontWeight: '700' }}>{text}</Text>
  </Pressable>;
}

/** A row on the leather: its icon (or `mark`) in the ring of twelve, its name, a line about it, and at its end `trailing`, or the way in. */
export function LeatherRow({ icon, mark, title, detail, trailing, size = 62, label, hint, role = 'button', disabled = false, onPress }: {
  icon?: ReaderIconName; mark?: ReactNode; title: string; detail?: string; trailing?: ReactNode; size?: number; label?: string; hint?: string; role?: 'button' | 'link'; disabled?: boolean; onPress?: () => void;
}) {
  const { palette: p } = useReadingPreferences(), { foil, leather } = gild(p);
  const body = <>
    {mark ?? <Stamp name="ring" on size={size} palette={p} base={leather.base}>{icon && <ReaderIcon name={icon} color={foil} size={size * 0.36} />}</Stamp>}
    <View style={{ flex: 1, minWidth: 0 }}>
      <Text numberOfLines={2} style={{ color: p.foreground, fontSize: 20, lineHeight: 32, fontFamily: 'ReaderNaskhBold' }}>{title}</Text>
      {!!detail && <Text style={{ color: p.mutedForeground, fontSize: 14.5, lineHeight: 21 }}>{detail}</Text>}
    </View>
    {trailing ?? (onPress && <ReaderIcon name="chevron" color={foil} size={18} />)}
  </>;
  if (!onPress) return <View style={s.row}>{body}</View>;
  return <Pressable accessibilityRole={role} accessibilityLabel={label ?? (detail ? formatList([title, detail]) : title)} accessibilityHint={hint} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [s.row, { opacity: disabled ? 0.55 : pressed ? 0.65 : 1 }]}>{body}</Pressable>;
}

export interface Fact { id: string; value: string; label: string }
/** Figures side by side, each over what it counts. */
export function Facts({ facts }: { facts: readonly Fact[] }) {
  const { palette: p } = useReadingPreferences();
  return <View style={{ flexDirection: 'row', gap: 8 }}>{facts.map(({ id, value, label }) => <View key={id} accessible accessibilityLabel={`${label}: ${value}`} style={{ flex: 1, minWidth: 0, alignItems: 'center' }}>
    <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: p.ornament, fontSize: 20, lineHeight: 33, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{value}</Text>
    <Text numberOfLines={2} style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 20, textAlign: 'center' }}>{label}</Text>
  </View>)}</View>;
}

const s = StyleSheet.create({
  small: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 38, paddingHorizontal: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 78, paddingVertical: 7 },
});
