import { Fragment, type ReactNode, type Ref } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { Button } from '@/components/ui';
import { readerLayout, readerShape } from '@/features/quran-reader/design';
import { ReaderIcon, type ReaderIconName } from '@/features/quran-reader/components/ui/reader-icon';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { formatList } from '@/i18n';
import { LeatherHead, OnLeather } from '@/components/gilding/boards';
import { useGroundPalette } from '@/components/gilding/context';
import { Surface, useOnSurface } from './surface';

/**
 * The parts every page is built from, so that all of them read as one book: a bar with the way
 * back and the page's actions, the page's title set in Naskh, sections titled the same way, and
 * rows grouped on one card.
 */

/** The way back: to the mushaf (with its name, `text`), or to the page before (an arrow alone). */
export interface Back { label: string; text?: string; onPress: () => void }

/**
 * The bar at the top of a page: the way back at the start, the page's title beside it (in Naskh,
 * on one line), and the page's actions at the end. It stays in place while the page scrolls.
 */
export function PageBar({ back, title, actions, palette: p, style, flush = false }: { back?: Back; title?: string; actions?: ReactNode; palette: ReaderPalette; style?: StyleProp<ViewStyle>; /** What follows lies right against it (the walnut of the gilding design). */ flush?: boolean }) {
  if (p.gilding) return <OnLeather><GildedBar back={back} title={title} actions={actions} flush={flush} palette={p} /></OnLeather>;
  return <View style={[s.bar, style]}>
    {/* Beside a title the way back is the arrow alone (its name is still spoken): the title needs the room. */}
    {back && <Button variant="ghost" icon="back" label={back.label} palette={p} onPress={back.onPress} style={{ marginStart: -10 }}>{title ? undefined : back.text}</Button>}
    {title ? <Text accessibilityRole="header" numberOfLines={1} style={{ flex: 1, minWidth: 0, color: p.foreground, fontSize: 22, lineHeight: 38, fontFamily: 'ReaderNaskhBold' }}>{title}</Text> : <View style={{ flex: 1 }} />}
    {actions}
  </View>;
}

/** The same bar on the leather that heads a page in the gilding design. */
function GildedBar({ back, title, actions, flush, palette }: { back?: Back; title?: string; actions?: ReactNode; flush: boolean; palette: ReaderPalette }) {
  const p = useGroundPalette(palette);
  return <View style={[s.bar, { minHeight: 62, marginBottom: flush ? 0 : 14, zIndex: 1 }]}>
    <LeatherHead palette={palette} />
    {back && <Button variant="ghost" icon="back" label={back.label} palette={palette} onPress={back.onPress} style={{ marginStart: -10 }}>{title ? undefined : back.text}</Button>}
    {title ? <Text accessibilityRole="header" numberOfLines={1} style={{ flex: 1, minWidth: 0, color: p.foreground, fontSize: 25, lineHeight: 42, fontFamily: 'ReaderNaskhBold' }}>{title}</Text> : <View style={{ flex: 1 }} />}
    {actions}
  </View>;
}

/**
 * What comes under the bar's title: a line about the page, and anything else that belongs with
 * it. A `title` given here is set large on its own line, for a page without a bar of its own.
 */
export function PageTitle({ title, subtitle, palette, children, center = false }: { center?: boolean; title?: string; subtitle?: string; palette: ReaderPalette; children?: ReactNode }) {
  const p = useGroundPalette(palette);
  if (!title && !subtitle && !children) return null;
  return <View style={{ gap: 2 }}>
    {!!title && <Text accessibilityRole="header" style={{ color: p.foreground, fontSize: 28, lineHeight: 46, fontFamily: 'ReaderNaskhBold' }}>{title}</Text>}
    {!!subtitle && <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 22, textAlign: center ? 'center' : undefined }}>{subtitle}</Text>}
    {children}
  </View>;
}

/** The bar with the title, and the line under it, for a page whose head stays in place above a list. */
export function PageHeader({ back, actions, title, subtitle, palette: p, children }: {
  back?: Back; actions?: ReactNode; title: string; subtitle?: string; palette: ReaderPalette; children?: ReactNode;
}) {
  if (p.gilding) return <View style={{ zIndex: 1 }}><PageBar back={back} title={title} actions={actions} palette={p} />{(!!subtitle || !!children) && <View style={[s.header, { paddingTop: 0 }]}><PageTitle subtitle={subtitle} palette={p}>{children}</PageTitle></View>}</View>;
  return <View style={s.header}>
    <PageBar back={back} title={title} actions={actions} palette={p} style={{ paddingHorizontal: 0 }} />
    <PageTitle subtitle={subtitle} palette={p}>{children}</PageTitle>
  </View>;
}

/** A part of a page: its title in Naskh, a short note beside it, and what it holds. */
export function Section({ title, detail, action, palette, children, style }: {
  title: string; detail?: string; action?: ReactNode; palette: ReaderPalette; children: ReactNode; style?: StyleProp<ViewStyle>;
}) {
  const p = useGroundPalette(palette);
  return <View style={[{ gap: 10 }, style]}>
    <View style={s.sectionHead}>
      <Text accessibilityRole="header" style={{ color: p.foreground, fontSize: 20, fontFamily: 'ReaderNaskhBold', lineHeight: 34 }}>{title}</Text>
      {detail ? <Text numberOfLines={1} style={{ flex: 1, color: p.mutedForeground, fontSize: 13 }}>{detail}</Text> : <View style={{ flex: 1 }} />}
      {action}
    </View>
    {children}
  </View>;
}

/** Rows that belong together, on one surface, with no lines between them. */
export function RowGroup({ palette: p, children, style }: { palette: ReaderPalette; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const within = useOnSurface();
  return <Surface palette={p} style={[{ gap: 0 }, !within && { paddingVertical: 6 }, style]}>{children}</Surface>;
}

/**
 * A row: what it is at the start (an icon in gold, or `leading`), its title and a line,
 * and at the end a value, a control, or the way in (a chevron, when it opens something).
 */
export function Row({ title, detail, icon, leading, trailing, onPress, label, hint, role = 'button', selected, disabled, palette, tone, chevron }: {
  title: string; detail?: string; icon?: ReaderIconName; leading?: ReactNode; trailing?: ReactNode; onPress?: () => void;
  label?: string; hint?: string; role?: 'button' | 'link' | 'switch' | 'radio' | 'checkbox'; selected?: boolean; disabled?: boolean; palette: ReaderPalette;
  /** The title's colour, for a row that carries meaning (destructive). */
  tone?: string;
  /** Show the chevron of a row that opens something (on by default for a row with `onPress` and no `trailing`). */
  chevron?: boolean;
}) {
  const p = useGroundPalette(palette);
  const body = <>
    {leading ?? (icon && <View style={s.icon}><ReaderIcon name={icon} color={tone ?? p.ornament} size={22} /></View>)}
    <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
      <Text numberOfLines={2} style={{ color: tone ?? p.foreground, fontSize: 16, fontWeight: '600', lineHeight: 24 }}>{title}</Text>
      {!!detail && <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 20 }}>{detail}</Text>}
    </View>
    {trailing}
    {(chevron ?? (!!onPress && !trailing)) && <ReaderIcon name="chevron" color={p.mutedForeground} size={16} />}
  </>;
  if (!onPress) return <View style={s.row}>{body}</View>;
  const state = role === 'switch' || role === 'checkbox' || role === 'radio' ? { checked: !!selected, disabled } : { selected, disabled };
  return <Pressable accessibilityRole={role} accessibilityLabel={label ?? (detail ? formatList([title, detail]) : title)} accessibilityHint={hint} accessibilityState={state}
    aria-checked={role === 'switch' || role === 'checkbox' || role === 'radio' ? !!selected : undefined} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [s.row, { opacity: disabled ? 0.55 : pressed ? 0.6 : 1 }]}>
    {body}
  </Pressable>;
}

/** A setting on a row: its name at the start, what it is set to in gold at the end; it opens what changes it. */
export function ValueRow({ title, value, hint, disabled, palette, onPress }: { title: string; value: string; hint?: string; disabled?: boolean; palette: ReaderPalette; onPress: () => void }) {
  const p = useGroundPalette(palette);
  return <Pressable accessibilityRole="button" accessibilityLabel={formatList([title, value])} accessibilityHint={hint} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [s.row, { gap: 8, opacity: disabled ? 0.55 : pressed ? 0.6 : 1 }]}>
    <Text style={{ color: p.foreground, fontSize: 16, lineHeight: 24, fontWeight: '600' }}>{title}</Text>
    <View style={{ flex: 1, minWidth: 0, alignItems: 'flex-end' }}><Text numberOfLines={2} style={{ color: p.ornament, fontSize: 15, lineHeight: 24, fontWeight: '600' }}>{value}</Text></View>
    <ReaderIcon name="chevron" color={p.mutedForeground} size={16} />
  </Pressable>;
}

/** Something new to make: a row that opens with its icon in gold. */
export function AddRow({ title, detail, onPress, disabled, palette, icon = 'plus' }: {
  title: string; detail?: string; onPress: () => void; disabled?: boolean; palette: ReaderPalette; icon?: ReaderIconName;
}) {
  const p = useGroundPalette(palette);
  return <RowGroup palette={p}><Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityHint={detail} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [s.add, { opacity: disabled ? 0.55 : pressed ? 0.6 : 1 }]}>
    <View style={s.icon}><ReaderIcon name={icon} color={p.ornament} size={24} /></View>
    <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
      <Text style={{ color: p.foreground, fontSize: 17, lineHeight: 28, fontFamily: 'ReaderNaskhBold' }}>{title}</Text>
      {!!detail && <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 20 }}>{detail}</Text>}
    </View>
  </Pressable></RowGroup>;
}

/** The grabber at the top of a bottom sheet, which says it can be dragged down. */
export function SheetGrabber({ palette: p }: { palette: ReaderPalette }) {
  return <View aria-hidden style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: readerShape.pill, marginTop: 10, backgroundColor: p.border }} />;
}

/**
 * A sheet's or a dialog's title, in Naskh like a page's, a line under it, and the close button at
 * the end (`closeRef` to move the focus to it when the sheet opens).
 */
export function SheetTitle({ title, subtitle, palette: p, onClose, closeLabel, closeRef, actions }: {
  title: string; subtitle?: string; palette: ReaderPalette; onClose?: () => void; closeLabel?: string; closeRef?: Ref<View>; actions?: ReactNode;
}) {
  return <View style={s.sheetTitle}>
    <View style={{ flex: 1, minWidth: 0 }}>
      <Text accessibilityRole="header" style={{ color: p.foreground, fontSize: 22, lineHeight: 36, fontFamily: 'ReaderNaskhBold' }}>{title}</Text>
      {!!subtitle && <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 20 }}>{subtitle}</Text>}
    </View>
    {actions}
    {onClose && <Pressable ref={closeRef} accessibilityRole="button" accessibilityLabel={closeLabel} onPress={onClose} hitSlop={4}
      style={({ pressed }) => [s.close, { borderColor: p.border, backgroundColor: pressed ? p.accent : p.background }]}>
      <ReaderIcon name="close" color={p.foreground} size={18} />
    </Pressable>}
  </View>;
}

/** The common measure of a page's content: centred, the app's width at most, its gutter. */
export const page = StyleSheet.create({
  content: { width: '100%', maxWidth: readerLayout.maxWidth, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 4, paddingBottom: 40, gap: 28 },
});

const s = StyleSheet.create({
  bar: { width: '100%', maxWidth: readerLayout.maxWidth, alignSelf: 'center', paddingHorizontal: 16, paddingVertical: 8, minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 8 },
  header: { width: '100%', maxWidth: readerLayout.maxWidth, alignSelf: 'center', paddingHorizontal: 16, paddingBottom: 8 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, minHeight: 60 },
  icon: { width: 34, alignItems: 'center', justifyContent: 'center' },
  add: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  sheetTitle: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  close: { width: 40, height: 40, borderRadius: readerShape.control, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
