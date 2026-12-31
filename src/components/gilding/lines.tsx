import type { ReactNode } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { ReaderIcon, type ReaderIconName } from '@/features/quran-reader/components/ui/reader-icon';
import { withAlpha } from '@/features/quran-reader/design';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { rtlInput } from '@/lib/ui-text-alignment';
import { useGroundPalette } from './context';
import { sheetLine } from './sheet';

/** What lies on the paper itself, without a box round it: lines of a list, words to press, a name to write. */

/** A line of a list, on the page itself: what marks it, its name in Naskh and a line under it, and what stands at its end. A hairline under it, unless it is the last. */
export function Line({ leading, title, detail, lines = 2, children, end, action, last, label, hint, role = 'button', checked, chevron = role !== 'switch', tone, disabled, onPress, palette: p }: {
  leading?: ReactNode; title: string; detail?: string; /** The most lines the detail takes. */ lines?: number; /** More under the detail. */ children?: ReactNode; end?: ReactNode; /** What a tap does, in gold, in place of the chevron. */ action?: string; last?: boolean;
  label?: string; hint?: string; role?: 'button' | 'link' | 'switch' | 'radio'; /** A switch's, or a choice's. */ checked?: boolean; /** Whether it opens something. */ chevron?: boolean; /** The title's colour, when it carries meaning. */ tone?: string; disabled?: boolean; onPress?: () => void; palette: ReaderPalette;
}) {
  const body = <>
    {leading}
    <View style={{ flex: 1, minWidth: 0 }}>
      <Text numberOfLines={2} style={{ color: tone ?? p.foreground, fontSize: 19, lineHeight: 31, fontFamily: 'ReaderNaskhBold' }}>{title}</Text>
      {!!detail && <Text numberOfLines={lines} style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 21 }}>{detail}</Text>}
      {children}
    </View>
    {end}
    {action ? <Text style={{ color: p.ornament, fontSize: 15.5, lineHeight: 24, fontWeight: '700' }}>{action}</Text> : onPress && chevron && <ReaderIcon name="chevron" color={p.mutedForeground} size={16} />}
  </>;
  const style = [s.line, { borderColor: sheetLine(p), borderBottomWidth: last ? 0 : 1 }];
  return onPress ? <Pressable accessibilityRole={role} accessibilityLabel={label} accessibilityHint={hint} accessibilityState={{ disabled, checked }} aria-checked={checked} disabled={disabled} onPress={onPress} style={({ pressed }) => [style, { opacity: disabled ? 0.5 : pressed ? 0.6 : 1 }]}>{body}</Pressable>
    : <View style={style}>{body}</View>;
}

/** Something to do beside the main thing: an icon and a word, in gold. */
export function WordButton({ icon, children, label, tone, disabled, onPress, palette }: { icon?: ReaderIconName; children: string; label?: string; tone?: string; disabled?: boolean; onPress: () => void; palette: ReaderPalette }) {
  const p = useGroundPalette(palette), color = tone ?? p.ornament;
  return <Pressable accessibilityRole="button" accessibilityLabel={label ?? children} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} hitSlop={6} style={({ pressed }) => [s.word, { opacity: disabled ? 0.45 : pressed ? 0.6 : 1 }]}>
    {icon && <ReaderIcon name={icon} color={color} size={16} />}<Text style={{ color, fontSize: 15.5, lineHeight: 24, fontWeight: '600' }}>{children}</Text>
  </Pressable>;
}
/** A line of words under what hangs from a page's head. */
export const Under = ({ children, palette: p }: { children: string; palette: ReaderPalette }) => <Text style={{ color: p.mutedForeground, fontSize: 14.5, lineHeight: 23, textAlign: 'center' }}>{children}</Text>;

/** A name written on the page itself, over a line of gold. */
export function InkField({ label, quiet, hint, value, onChange, placeholder, autoComplete, onSubmit, onBlur, max, autoFocus, editable, palette: p }: { /** Said over it, or only read out (`quiet`). */ label: string; quiet?: boolean; hint?: string; value: string; onChange: (value: string) => void; placeholder?: string; autoComplete?: 'name'; onSubmit?: () => void; onBlur?: () => void; /** How long it can be. */ max: number; autoFocus?: boolean; editable?: boolean; palette: ReaderPalette }) {
  return <View style={{ gap: 2 }}>
    {!quiet && <Text style={{ color: p.mutedForeground, fontSize: 15, lineHeight: 23, fontWeight: '600' }}>{label}</Text>}
    <TextInput accessibilityLabel={label} accessibilityHint={hint} value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={withAlpha(p.mutedForeground, 0.6)} maxLength={max} autoFocus={autoFocus} editable={editable} onBlur={onBlur} selectionColor={p.primary} returnKeyType="done"
      autoCapitalize="words" autoComplete={autoComplete} textContentType={autoComplete} onSubmitEditing={onSubmit} style={[s.name, { color: p.foreground, borderColor: withAlpha(p.ornament, 0.7) }]} />
    {!!hint && <Text style={{ marginTop: 4, color: p.mutedForeground, fontSize: 14, lineHeight: 21 }}>{hint}</Text>}
  </View>;
}

const s = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 72, paddingVertical: 10 },
  word: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, minHeight: 40 },
  name: { minHeight: 52, borderBottomWidth: 1.4, paddingHorizontal: 0, paddingVertical: 4, fontSize: 23, fontFamily: 'ReaderNaskhBold', ...rtlInput },
});
