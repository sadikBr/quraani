import type { ReactNode, Ref } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArabicText as Text } from '@/components/arabic-text';
import { SheetGrabber, SheetTitle } from '@/components/craft/page';
import { SurahName } from '@/features/quran-reader/components/ui/surah-name';
import { ReaderIcon, type ReaderIconName } from '@/features/quran-reader/components/ui/reader-icon';
import { readerLayout, readerShape, withAlpha } from '@/features/quran-reader/design';
import { gild } from '@/features/quran-reader/gilding';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { surahNameWidth } from '@/features/quran-reader/utils/reader-typography';
import { formatNumber } from '@/i18n';
import { ClaspButton, GoldEdge, OnLeather } from './boards';
import { useGroundPalette } from './context';
import { ON_GOLD } from './metal';
import { Leather, Seal } from './pieces';

/**
 * What a bottom sheet is made of, alike in every one: a head and a foot of leather, as the two
 * boards of a book, and between them its lines on the paper itself.
 */

/** The sheet's own shape: round at the top, its leather cut to it. */
export const sheetShape = StyleSheet.create({
  sheet: { width: '100%', maxWidth: readerLayout.maxWidth, borderTopLeftRadius: readerShape.sheet, borderTopRightRadius: readerShape.sheet, overflow: 'hidden' },
}).sheet;
/** The hairline between two lines of a sheet. */
export const sheetLine = (p: ReaderPalette) => withAlpha(p.ornament, 0.22);

interface HeadProps { title: string; subtitle?: string; palette: ReaderPalette; onClose: () => void; closeLabel: string; closeRef?: Ref<View>; /** While what was chosen is being saved. */ busy?: boolean }
/** The head: the grabber, the title and the way to close it, then on the same leather what is chosen now (`board`), and hanging from its foot the clasp that does something about it (`action`). */
export function SheetHead({ board, action, open = false, palette: p, ...title }: HeadProps & { board?: ReactNode; action?: ReactNode; /** What follows lies on the same leather, and closes it. */ open?: boolean }) {
  return <View>
    <View style={s.head}>
      <Leather palette={p} />
      <OnLeather>
        <Title palette={p} {...title} />
        {board && <View style={[s.board, !!action && { paddingBottom: 40 }]}>{board}</View>}
      </OnLeather>
      {!open && <GoldEdge palette={p} />}
    </View>
    {action && <View style={{ alignItems: 'center', marginTop: -29 }}>{action}</View>}
  </View>;
}
function Title({ palette, ...props }: HeadProps) {
  const p = useGroundPalette(palette);
  return <><SheetGrabber palette={p} /><View style={s.title}><SheetTitle palette={p} {...props} /></View></>;
}

/** What is chosen, on the head's leather: its name in gold and a line under it. */
export function BoardName({ name, detail, palette }: { name?: string; detail?: string; palette: ReaderPalette }) {
  const { foil, hideMuted } = gild(palette);
  return <>
    {!!name && <Text accessibilityRole="header" numberOfLines={2} style={{ color: foil, fontSize: 30, lineHeight: 52, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{name}</Text>}
    {!!detail && <Text style={{ color: hideMuted, fontSize: 15, lineHeight: 23, textAlign: 'center' }}>{detail}</Text>}
  </>;
}

/** A foot of leather, to the screen's edge, under a line of gold. */
export function LeatherFoot({ palette: p, style, children }: { palette: ReaderPalette; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const { bottom } = useSafeAreaInsets();
  return <View>
    <Leather palette={p} style={{ bottom: -bottom - 2 }} />
    <View style={{ transform: [{ scaleY: -1 }] }}><GoldEdge palette={p} /></View>
    <View style={[s.foot, style]}><OnLeather>{children}</OnLeather></View>
  </View>;
}
/** The foot of a sheet or a page: what is chosen so far in a line or two (`words`), and the clasp that takes it. */
export function SheetFoot({ words, detail, label, icon, disabled, onPress, palette: p }: { words?: string; detail?: string; label: string; icon?: ReaderIconName; disabled?: boolean; onPress: () => void; palette: ReaderPalette }) {
  const { hide, hideMuted } = gild(p);
  return <LeatherFoot palette={p}>
    {!!words && <View accessibilityLiveRegion="polite" style={{ alignItems: 'center' }}>
      <Text style={{ color: hide, fontSize: 17, lineHeight: 28, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{words}</Text>
      {!!detail && <Text style={{ color: hideMuted, fontSize: 14, lineHeight: 21, textAlign: 'center' }}>{detail}</Text>}
    </View>}
    <ClaspButton label={label} icon={icon} disabled={disabled} onPress={onPress} palette={p} />
  </LeatherFoot>;
}

/** A number on a star of leather, all gold once it is chosen. */
export function NumberSeal({ value, on = false, size = 42, palette: p }: { value: number; on?: boolean; size?: number; palette: ReaderPalette }) {
  return <View aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><Seal size={size} on={on} palette={p}>
    <Text style={{ color: on ? ON_GOLD : gild(p).hide, fontSize: Math.round(size * (value > 99 ? 0.29 : 0.35)), lineHeight: Math.round(size * 0.5), fontFamily: 'UiNumericSemiBold', textAlign: 'center' }}>{formatNumber(value)}</Text>
  </Seal></View>;
}

/** The same star with a figure on it, at the head of a line. */
export function IconSeal({ icon, on = false, size = 46, palette: p }: { icon: ReaderIconName; on?: boolean; size?: number; palette: ReaderPalette }) {
  return <Seal size={size} on={on} palette={p}><ReaderIcon name={icon} color={on ? ON_GOLD : gild(p).foil} size={Math.round(size * 0.4)} /></Seal>;
}

/** Things to choose, two to a line of a list. */
export const pairs = <T,>(items: readonly T[]): T[][] => Array.from({ length: Math.ceil(items.length / 2) }, (_, i) => items.slice(i * 2, i * 2 + 2));

const STAR = 42, GAP = 10, BETWEEN = 12;
/** A line of two surahs to choose: each its number on a star, which turns to gold, and its name in calligraphy. `kept`: there already, not to be chosen again. */
export function SurahPair({ surahs, chosen, kept, keptLabel, onToggle, palette: p }: { surahs: { number: number; name: string }[]; chosen: readonly number[]; kept?: readonly number[]; keptLabel?: string; onToggle: (surah: number) => void; palette: ReaderPalette }) {
  const room = (Math.min(useWindowDimensions().width, readerLayout.maxWidth) - 32 - BETWEEN) / 2 - STAR - GAP;
  return <View style={[s.pair, { borderColor: sheetLine(p) }]}>
    {surahs.map(({ number, name }) => {
      const held = !!kept?.includes(number), on = held || chosen.includes(number), space = room - (held ? 24 : 0);
      return <Pressable key={number} accessibilityRole="checkbox" accessibilityLabel={name} accessibilityHint={held ? keptLabel : undefined} accessibilityState={{ checked: on, disabled: held }} aria-checked={on} disabled={held}
        onPress={() => onToggle(number)} style={({ pressed }) => [s.surah, { opacity: pressed ? 0.6 : 1 }]}>
        <NumberSeal value={number} on={on} size={STAR} palette={p} />
        <View style={{ flex: 1, minWidth: 0 }}><SurahName number={number} name={name} size={Math.min(27, Math.floor(27 * space / surahNameWidth(number, 27)))} color={on ? p.ornament : p.foreground} /></View>
        {held && <ReaderIcon name="done" color={p.ornament} size={17} />}
      </Pressable>;
    })}
    {surahs.length === 1 && <View style={{ flex: 1 }} />}
  </View>;
}

const s = StyleSheet.create({
  head: { borderTopLeftRadius: readerShape.sheet, borderTopRightRadius: readerShape.sheet, overflow: 'hidden' },
  title: { paddingHorizontal: 16, paddingTop: 6, paddingBottom: 8 },
  board: { alignItems: 'center', paddingHorizontal: 24, paddingBottom: 18 },
  foot: { alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12 },
  pair: { flexDirection: 'row', gap: BETWEEN, borderBottomWidth: 1 },
  surah: { flex: 1, minWidth: 0, minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: GAP },
});
