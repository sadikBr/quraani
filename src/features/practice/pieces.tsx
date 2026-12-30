import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text as NativeText, View, useWindowDimensions } from 'react-native';
import Svg from 'react-native-svg';
import { ArabicText as Text } from '@/components/arabic-text';
import { ClaspButton } from '@/components/gilding/boards';
import { Fillet, ON_GOLD, Plate, Stone, useSize } from '@/components/gilding/metal';
import { GOAL, GoalBoard, Picture } from '@/components/gilding/pieces';
import { pictures } from '@/components/gilding/pictures';
import { sheetLine } from '@/components/gilding/sheet';
import type { PlanIndex } from '@/features/plans/engine';
import { ReaderIcon, type ReaderIconName } from '@/features/quran-reader/components/ui/reader-chrome';
import { SurahName } from '@/features/quran-reader/components/ui/surah-name';
import { readerElevation } from '@/features/quran-reader/design';
import { gild, type Material } from '@/features/quran-reader/gilding';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { formatList, formatNumber, t } from '@/i18n';
import type { CueMode, Grade } from './engine';

/** What the pages of the tasmee' are made of. */

/** The grades as enamels: the same three on every theme, as a teacher's marks are. */
const ENAMELS: Record<Grade, Material> = {
  good: { base: '#17734A', dark: '#04190F', light: '#C4EFD8' }, hesitant: { base: '#B8690E', dark: '#2B1602', light: '#FFE2B4' }, wrong: { base: '#A9261F', dark: '#280604', light: '#FFCFC8' },
};
export const gradeIcon: Record<Grade, ReaderIconName> = { good: 'check', hesitant: 'alert', wrong: 'close' };
/** A grade as a stone in a gold setting, with its mark on it, or `children` (how many). */
export function GradeStone({ grade, size, children }: { grade: Grade; size: number; children?: ReactNode }) {
  return <Stone size={size} enamel={ENAMELS[grade]}>{children ?? <ReaderIcon name={gradeIcon[grade]} color="#FFFFFF" size={Math.round(size * 0.46)} />}</Stone>;
}
/** How many of each grade, on its stone. */
export function GradeCounts({ counts, name, palette: p }: { counts: Record<Grade, number>; name: (grade: Grade) => string; palette: ReaderPalette }) {
  return <View style={s.counts}>{(['good', 'hesitant', 'wrong'] as const).map((grade) => <View key={grade} accessible accessibilityLabel={`${name(grade)}: ${formatNumber(counts[grade])}`} style={{ alignItems: 'center', gap: 6, minWidth: 74, opacity: counts[grade] ? 1 : 0.45 }}>
    <GradeStone grade={grade} size={52}><NativeText style={{ color: '#FFFFFF', fontSize: 27, lineHeight: 34, fontFamily: 'MarkaziSemiBold', textAlign: 'center' }}>{formatNumber(counts[grade])}</NativeText></GradeStone>
    <Text style={{ color: p.foreground, fontSize: 14.5, lineHeight: 22, textAlign: 'center' }}>{name(grade)}</Text>
  </View>)}</View>;
}

/** How a tasmee' went, on a board hanging from the head of the page, gilded and its thirty rosettes with it as far as `value`. */
export function ScoreBoard({ value, above, figure, below, label, palette: p }: { value: number; above?: string; figure?: string; below?: string; label: string; palette: ReaderPalette }) {
  const width = useBoardWidth(), k = width / GOAL.width, { foil, hide, hideMuted } = gild(p), rosettes = Math.round(Math.max(0, Math.min(1, value)) * 30);
  return <View accessible accessibilityRole="header" accessibilityLabel={label} style={{ alignSelf: 'center' }}>
    <GoalBoard kind="revision" width={width} value={value} juzs={Array.from({ length: 30 }, (_, i) => i < rosettes ? 1 : 0)} palette={p}>
      {!!above && <Text numberOfLines={2} style={{ maxWidth: 140 * k, color: hide, fontSize: 18, lineHeight: 27, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{above}</Text>}
      {!!figure && <NativeText accessible={false} style={{ color: foil, fontSize: 62 * k, lineHeight: 64 * k, fontFamily: 'MarkaziSemiBold', textAlign: 'center' }}>{figure}</NativeText>}
      {!!below && <Text numberOfLines={2} style={{ maxWidth: 136 * k, color: hideMuted, fontSize: 15.5, lineHeight: 22, textAlign: 'center' }}>{below}</Text>}
    </GoalBoard>
  </View>;
}
/** The width of a board that hangs from the head of a page: the page's. */
export const useBoardWidth = () => Math.min(useWindowDimensions().width, 460);
/** The clasp over the foot of such a board. */
export function BoardClasp({ label, icon, disabled, onPress, palette: p }: { label: string; icon?: ReaderIconName; disabled?: boolean; onPress: () => void; palette: ReaderPalette }) {
  const k = useBoardWidth() / GOAL.width;
  return <View style={{ alignSelf: 'center', marginTop: (GOAL.foot - GOAL.height) * k - 22 }}><ClaspButton label={label} icon={icon} disabled={disabled} onPress={onPress} palette={p} /></View>;
}

/** A place to go back to: how it went on a stone, its surah in calligraphy and its ayah, and a word about it. */
export function PlaceLine({ index, ayah, grade, detail, last, hint, palette: p, onPress }: { index: PlanIndex; ayah: number; grade: Grade; detail: string; /** No line under the last one. */ last: boolean; hint: string; palette: ReaderPalette; onPress: () => void }) {
  const { surahNumber, ayahNumber } = index.ayahs[ayah];
  return <Pressable accessibilityRole="link" accessibilityLabel={formatList([t('practice.review.place', { surah: index.surahNames[surahNumber], ayah: ayahNumber }), detail])} accessibilityHint={hint} onPress={onPress}
    style={({ pressed }) => [s.place, { borderColor: sheetLine(p), borderBottomWidth: last ? 0 : 1, opacity: pressed ? 0.6 : 1 }]}>
    <GradeStone grade={grade} size={34} />
    <View style={{ flex: 1, minWidth: 0 }}>
      <PlaceName index={index} ayah={ayah} palette={p} />
      <Text numberOfLines={1} style={{ color: p.mutedForeground, fontSize: 13.5, lineHeight: 20 }}>{detail}</Text>
    </View>
    <ReaderIcon name="chevron" color={p.mutedForeground} size={16} />
  </Pressable>;
}
/** A place named: its surah in calligraphy, and its ayah. */
export function PlaceName({ index, ayah, size = 25, palette: p }: { index: PlanIndex; ayah: number; size?: number; palette: ReaderPalette }) {
  const { surahNumber, ayahNumber } = index.ayahs[ayah];
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
    <SurahName number={surahNumber} name={index.surahNames[surahNumber]} size={size} color={p.foreground} />
    <Text style={{ color: p.ornament, fontSize: 15, lineHeight: 24, fontWeight: '600' }}>{t('practice.review.ayah', { ayah: ayahNumber })}</Text>
  </View>;
}

/** A label of paper on the leather, for an answer to choose: gold all over once it is the right one, red a wrong one chosen. */
export function AnswerLabel({ state, palette: p, height, children }: { state: 'open' | 'right' | 'wrong' | 'idle'; palette: ReaderPalette; height: number; children: (ink: string) => ReactNode }) {
  const { size, onLayout } = useSize(), right = state === 'right', wrong = state === 'wrong';
  return <View onLayout={onLayout} style={[s.answer, { height, backgroundColor: wrong ? ENAMELS.wrong.base : right ? 'transparent' : p.background, opacity: state === 'idle' ? 0.5 : 1 }, readerElevation(1, p)]}>
    {right ? <Plate radius={7} /> : size && <Svg aria-hidden width={size.width} height={size.height} style={{ position: 'absolute', left: 0, top: 0 }}><Fillet w={size.width} h={size.height} radius={7} inset={3.5} color={wrong ? '#FFFFFF' : p.ornament} soft /></Svg>}
    {children(right ? ON_GOLD : wrong ? '#FFFFFF' : p.foreground)}
    {(right || wrong) && <View style={s.verdict}><ReaderIcon name={right ? 'check' : 'close'} color={right ? ON_GOLD : '#FFFFFF'} size={18} /></View>}
  </View>;
}

const LEAF = { width: 64, height: 78 } as const;
/** A kind of question as a leaf of the mushaf: what it shows in ink, and what is recited or chosen marked in gold. The one chosen lies on a plate of gold. */
export function CueLeaf({ mode, on, width, palette: p }: { mode: CueMode; on: boolean; width: number; palette: ReaderPalette }) {
  const edge = 4, w = width - edge * 2, h = Math.round(w * LEAF.height / LEAF.width);
  return <View aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width, height: h + edge * 2, alignItems: 'center', justifyContent: 'center' }}>
    {on && <Plate radius={6} line={false} />}
    <View style={[{ width: w, height: h, borderRadius: 3, backgroundColor: p.background, direction: 'ltr' }, !on && readerElevation(1, p)]}>
      <Picture source={pictures.cues[mode].ink} tint={p.foreground} /><Picture source={pictures.cues[mode].marks} tint={p.ornament} />
    </View>
  </View>;
}

const s = StyleSheet.create({
  counts: { flexDirection: 'row', justifyContent: 'center', gap: 10 },
  place: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 68, paddingVertical: 8 },
  answer: { borderRadius: 7, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  verdict: { position: 'absolute', end: 10, top: 0, bottom: 0, justifyContent: 'center' },
});
