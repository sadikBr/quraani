import type { ReactNode } from 'react';
import { Pressable, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { OnLeather } from '@/components/gilding/boards';
import { useGroundPalette } from '@/components/gilding/context';
import { GOAL, GoalBoard, type GoalBoardKind } from '@/components/gilding/pieces';
import { BrushStroke } from '@/components/craft/marks';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-chrome';
import { gild } from '@/features/quran-reader/gilding';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { formatNumber, t } from '@/i18n';
import { DayArcade } from '../halaqat/form-parts';
import type { PlanIndex } from './engine';
import { SurahTitle } from './gilded-page';

/**
 * Making a goal in the gilding design: the goal's own board hangs from the head of the page, as it
 * will on the goal's page, and its main choice is made on it (an amount in the ring of the thirty
 * ajza', or the surahs in the title frame over the days they are read on). The rest follows as open
 * lines.
 */

const useBoardWidth = () => Math.min(useWindowDimensions().width, 460);

/** What hangs from the head of a creation page: out of the page's margins, to its edges. */
export const CreationHero = ({ children }: { children: ReactNode }) => <View style={s.hero}>{children}</View>;

/** An amount on the board of its goal: written in the middle, `title` over it and what it comes to under it; below the board, − and + about the quick choices. */
export function AmountBoard({ kind, share = 0, juzs = [], held, current, title, unit, label, value, onChange, presets, minimum, maximum, increment = 1, parse, presetLabel, words = false }: {
  kind: Exclude<GoalBoardKind, 'surah'>; /** How far the board is gilded already (what is memorized). */ share?: number; juzs?: number[]; held?: number[]; current?: number;
  title: string; unit: string; label: string; value: string; onChange: (value: string) => void; presets: string[]; minimum: number; maximum: number; increment?: number; parse: (value: string) => number;
  presetLabel: (amount: number) => string; /** Said in words, where the number alone needs working out: «نصف حزب». */ words?: boolean;
}) {
  const { palette: p } = useReadingPreferences();
  const width = useBoardWidth(), k = width / GOAL.width, { foil, hide, hideMuted } = gild(p);
  const amount = parse(value), size = value.length > 4 ? 34 : 54;
  const change = (direction: number) => onChange(String(Math.max(minimum, Math.min(maximum, Math.round(((Number.isFinite(amount) ? amount : minimum) + direction * increment) * 1000) / 1000))));
  const step = (plus: boolean) => { const off = plus ? amount >= maximum : amount <= minimum; return <Pressable accessibilityRole="button" accessibilityLabel={t(`plans.creation.amount.${plus ? 'increase' : 'decrease'}`, { label })} accessibilityState={{ disabled: off }} disabled={off} onPress={() => change(plus ? 1 : -1)} hitSlop={4}
    style={({ pressed }) => [s.step, width < 350 && { width: 40, height: 40 }, { borderColor: p.ornament, opacity: off ? 0.35 : pressed ? 0.6 : 1 }]}><ReaderIcon name={plus ? 'plus' : 'minus'} color={p.ornament} size={20} /></Pressable>; };
  return <CreationHero>
    <GoalBoard kind={kind} width={width} value={share} juzs={juzs} held={held} current={current} palette={p}>
      <Text numberOfLines={2} style={{ maxWidth: 132 * k, color: hide, fontSize: 15.5, lineHeight: 22, textAlign: 'center' }}>{title}</Text>
      <TextInput accessibilityLabel={label} value={value} onChangeText={onChange} selectTextOnFocus keyboardType={increment === 1 ? 'number-pad' : 'decimal-pad'} maxLength={7} selectionColor={foil}
        style={{ width: 130 * k, height: 60 * k, padding: 0, color: foil, fontSize: size * k, fontFamily: 'MarkaziSemiBold', textAlign: 'center', textAlignVertical: 'center', includeFontPadding: false, writingDirection: 'ltr' }} />
      <Text numberOfLines={2} accessibilityLiveRegion="polite" style={{ maxWidth: 136 * k, color: words ? foil : hideMuted, fontSize: words ? 17 : 15.5, lineHeight: 24, fontFamily: words ? 'ReaderNaskhBold' : undefined, textAlign: 'center' }}>{words && amount > 0 ? presetLabel(amount) : unit}</Text>
    </GoalBoard>
    <View style={[s.steps, { marginTop: (GOAL.foot - GOAL.height) * k + 14 }]}>
      {step(true)}
      <View style={s.presets}>{presets.map((preset) => {
        const on = amount === Number(preset);
        return <Pressable key={preset} accessibilityRole="button" accessibilityLabel={presetLabel(Number(preset))} accessibilityState={{ selected: on }} aria-pressed={on} onPress={() => onChange(preset)} hitSlop={4} style={({ pressed }) => [s.preset, words && s.word, { opacity: pressed ? 0.6 : 1 }]}>
          <Text numberOfLines={1} style={{ color: on ? p.foreground : p.mutedForeground, fontSize: words ? width < 350 ? 13.5 : 16 : 19, lineHeight: 29, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{words ? presetLabel(Number(preset)) : formatNumber(Number(preset))}</Text>
          <BrushStroke on={on} width={words ? 42 : 28} color={p.ornament} />
        </Pressable>;
      })}</View>
      {step(false)}
    </View>
  </CreationHero>;
}

/** The surahs one will return to, in the title frame of their board, and under them the days they are read on; a tap on the frame chooses them. */
export function SurahsBoard({ index, surahs, days, onDays, onChoose }: { index?: PlanIndex; surahs: number[]; days: number[]; onDays: (days: number[]) => void; onChoose: () => void }) {
  const { palette: p } = useReadingPreferences();
  const width = useBoardWidth(), { foil } = gild(p);
  return <CreationHero>
    <GoalBoard kind="surah" width={width} value={0} palette={p} panel={<OnLeather><Days days={days} onChange={onDays} width={344 * width / GOAL.width} /></OnLeather>}>
      <Pressable accessibilityRole="button" accessibilityLabel={t('recurring.creation.what.chooseSurahs')} disabled={!index} onPress={onChoose} hitSlop={{ top: 10, bottom: 10, left: 20, right: 20 }} style={({ pressed }) => [s.frame, { opacity: pressed ? 0.6 : 1 }]}>
        {surahs.length && index ? <SurahTitle index={index} surahs={surahs} width={width} />
          : <><ReaderIcon name="plus" color={foil} size={20} /><Text style={{ color: foil, fontSize: 20, lineHeight: 32, fontFamily: 'ReaderNaskhBold' }}>{t('recurring.creation.what.placeholder')}</Text></>}
      </Pressable>
    </GoalBoard>
    {surahs.length > 0 && <Pressable accessibilityRole="button" onPress={onChoose} hitSlop={8} style={({ pressed }) => [s.change, { opacity: pressed ? 0.6 : 1 }]}>
      <ReaderIcon name="pencil" size={16} color={p.ornament} /><Text style={{ color: p.ornament, fontSize: 16, lineHeight: 24, fontWeight: '600' }}>{t('recurring.creation.what.change')}</Text>
    </Pressable>}
  </CreationHero>;
}
function Days({ days, onChange, width }: { days: number[]; onChange: (days: number[]) => void; width: number }) {
  const { palette } = useReadingPreferences();
  return <View style={{ width }}><DayArcade days={days} onChange={onChange} palette={useGroundPalette(palette)} /></View>;
}

const s = StyleSheet.create({
  hero: { marginHorizontal: -16, marginTop: -4, alignItems: 'center' },
  steps: { width: '100%', maxWidth: 460, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 14 },
  step: { width: 48, height: 48, borderRadius: 24, borderWidth: 1.2, alignItems: 'center', justifyContent: 'center' },
  presets: { flex: 1, minWidth: 0, flexDirection: 'row' },
  preset: { flex: 1, minWidth: 0, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  // Words take the width they need, and share what is left.
  word: { flexGrow: 1, flexShrink: 0, flexBasis: 'auto' },
  frame: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48 },
  change: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, marginTop: -6 },
});
