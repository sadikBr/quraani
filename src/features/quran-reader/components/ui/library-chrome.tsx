import { useState, type PropsWithChildren, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import type { ReaderPalette } from '../../theme';
import { readerLayout, withAlpha } from '../../design';
import { Empty, Tabs } from '@/components/ui';
import { PageBar } from '@/components/craft/page';
import { LeatherBand } from '@/components/gilding/boards';
import { useGroundPalette } from '@/components/gilding/context';
import { BrushStroke } from '@/components/craft/marks';
import type { Motif } from '@/components/craft/art';
import { ReaderIcon, type ReaderIconName } from './reader-chrome';
import { t } from '@/i18n';
import { useBack } from '@/components/back';
import { rtlInput } from '@/lib/ui-text-alignment';

/** The head of a library page: its bar and, on the same leather, what the page is searched and sorted by (`children`). */
export function LibraryHead({ title, actions, palette: p, children }: { title: string; actions?: ReactNode; palette: ReaderPalette; children?: ReactNode }) {
  // To the mushaf when opened from it; otherwise to the page it was opened from.
  const back = useBack();
  return <View style={{ zIndex: 1 }}>
    <PageBar back={back} title={title} actions={actions} open={!!children} palette={p} />
    {children && <LeatherBand palette={p} style={l.band}>{children}</LeatherBand>}
  </View>;
}

/** What is looked for, written on the page itself over a line of gold. */
export function LibrarySearch({ value, onChange, label, placeholder, palette }: { value: string; onChange: (query: string) => void; label: string; placeholder: string; palette: ReaderPalette }) {
  const p = useGroundPalette(palette), [focused, setFocused] = useState(false);
  // Its own native view whatever the style, so focusing never moves the input to another parent.
  return <View collapsable={false} style={[l.search, { borderColor: withAlpha(p.ornament, focused ? 1 : 0.6) }]}>
    <ReaderIcon name="search" color={p.ornament} size={19} />
    <TextInput accessibilityLabel={label} placeholder={placeholder} placeholderTextColor={p.mutedForeground} value={value} onChangeText={onChange}
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} autoCorrect={false} returnKeyType="search" selectionColor={p.ornament} style={[l.input, { color: p.foreground }]} />
    {!!value && <Pressable accessibilityRole="button" accessibilityLabel={t('common.clearSearch')} onPress={() => onChange('')} style={l.clear}><ReaderIcon name="close" color={p.mutedForeground} size={16} /></Pressable>}
  </View>;
}

export function LibraryTabs<T extends string>({ options, value, onChange, label, palette: p }: {
  options: readonly { value: T; label: string }[]; value: T; onChange: (value: T) => void; label: string; palette: ReaderPalette;
}) {
  return <Tabs options={options} value={value} onChange={onChange} label={label} palette={p} />;
}

/** What a list shows, one of a few words in Naskh: the chosen one over the brushed gold stroke. */
export function WordChoice<T extends string>({ options, value, onChange, label, size = 18, palette }: {
  options: readonly { value: T; label: string }[]; value: T; onChange: (value: T) => void; label: string; size?: number; palette: ReaderPalette;
}) {
  const p = useGroundPalette(palette);
  return <View accessibilityRole="radiogroup" accessibilityLabel={label} style={l.words}>
    {options.map((option) => {
      const on = option.value === value;
      return <Pressable key={option.value} accessibilityRole="radio" accessibilityLabel={option.label} accessibilityState={{ checked: on }} aria-checked={on}
        onPress={() => onChange(option.value)} hitSlop={{ top: 4, bottom: 4, left: 10, right: 10 }} style={({ pressed }) => [l.word, { opacity: pressed && !on ? 0.6 : 1 }]}>
        <Text numberOfLines={1} style={{ color: on ? p.ornament : p.mutedForeground, fontSize: size, lineHeight: Math.round(size * 1.72), fontFamily: on ? 'ReaderNaskhBold' : 'ReaderNaskhSemibold' }}>{option.label}</Text>
        <BrushStroke on={on} width={40} color={p.ornament} />
      </Pressable>;
    })}
  </View>;
}

export function LibraryEmpty({ title, description, icon, motif, palette: p, children }: PropsWithChildren<{ title: string; description: string; icon: ReaderIconName; motif?: Motif; palette: ReaderPalette }>) {
  return <Empty icon={icon} title={title} description={description} motif={motif} palette={p}>{children}</Empty>;
}

export const libraryStyles = StyleSheet.create({
  root: { flex: 1 },
  list: { flex: 1, width: '100%', maxWidth: readerLayout.maxWidth, alignSelf: 'center' },
  content: { padding: readerLayout.gutter, paddingTop: 14, paddingBottom: 40 },
  results: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, marginBottom: 10 },
  status: { alignItems: 'center', gap: 14, paddingVertical: 32 },
});
const l = StyleSheet.create({
  band: { gap: 12, paddingTop: 6, paddingBottom: 18 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1.4 },
  input: { flex: 1, minWidth: 0, minHeight: 44, paddingVertical: 8, fontFamily: 'UiSans', fontSize: 17, ...rtlInput, ...Platform.select({ native: { direction: 'rtl' as const }, web: { outlineStyle: 'solid', outlineWidth: 0 } }) },
  clear: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  words: { flexDirection: 'row', alignItems: 'flex-end', gap: 26 },
  word: { alignItems: 'center', minHeight: 44, justifyContent: 'flex-end' },
});
