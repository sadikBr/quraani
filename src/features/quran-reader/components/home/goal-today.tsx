import { View, type StyleProp, type ViewStyle } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { Picture } from '@/components/gilding/pieces';
import { pictures } from '@/components/gilding/pictures';
import { t } from '@/i18n';
import type { ReaderPalette } from '../../theme';
import { ReaderIcon } from '../ui/reader-chrome';
import type { CoverGoal } from './use-cover-place';

const percentOf = ({ share }: CoverGoal) => share === null ? null : t('plans.percent', { percent: Math.floor(share * 100) });
/** Over the surah's name: the goal the place is in, and how far along it is in gold. */
export function GoalName({ goal, color, gold, width, size }: { goal: CoverGoal; color: string; gold: string; width?: number; size: number }) {
  const percent = percentOf(goal), text = { fontSize: size, lineHeight: size + 7, fontWeight: '600' } as const;
  return <View style={{ maxWidth: width, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 }}>
    <Text numberOfLines={1} style={[text, { flexShrink: 1, color }]}>{goal.plan.name}</Text>
    {percent && <Text style={[text, { color: gold }]}>{percent}</Text>}
  </View>;
}
/** The goal, how far along it is and what today asks of it, for a screen reader. */
export const goalWords = (goal: CoverGoal | undefined) => goal ? [goal.plan.name, ...(percentOf(goal) ? [percentOf(goal)!] : []), ...(goal.today ? [goal.today.title, goal.today.detail] : [])] : [];

/** Under the way back to the mushaf: what today asks of the goal; once it is done, between two flowers of gold. */
export function GoalToday({ goal, palette: p, style }: { goal: CoverGoal; palette: ReaderPalette; style?: StyleProp<ViewStyle> }) {
  const { today } = goal, done = today?.done;
  const mark = done && (p.gilding ? <View style={{ width: 22, height: 22 }}><Picture source={pictures.flower} /></View> : <ReaderIcon name="sparkle" color={p.ornament} size={17} />);
  // It keeps its height while the goal is being read, so that nothing under it moves.
  return <View style={[{ minHeight: 56, alignItems: 'center' }, style]}>
    {today && <>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
        {mark}
        <Text style={{ flexShrink: 1, color: done ? p.ornament : p.foreground, fontSize: 21, lineHeight: 34, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{today.title}</Text>
        {mark}
      </View>
      <Text style={{ color: p.mutedForeground, fontSize: 15, lineHeight: 22, textAlign: 'center' }}>{today.detail}</Text>
    </>}
  </View>;
}
