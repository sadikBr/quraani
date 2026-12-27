import { View, type StyleProp, type ViewStyle } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { t } from '@/i18n';
import type { ReaderPalette } from '../../theme';
import { ReaderIcon } from '../ui/reader-chrome';
import type { CoverGoal } from './use-cover-place';

/** Under the way back to the mushaf: the goal it is in, how far along, and today's part of it. */
export function GoalToday({ goal, palette: p, style }: { goal: CoverGoal; palette: ReaderPalette; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ alignItems: 'center', gap: 1 }, style]}>
    <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', gap: 10 }}>
      <Text numberOfLines={1} style={{ flexShrink: 1, color: p.foreground, fontSize: 18, lineHeight: 30, fontFamily: 'ReaderNaskhBold' }}>{goal.plan.name}</Text>
      {goal.share !== null && <Text style={{ color: p.ornament, fontSize: 18, lineHeight: 30, fontWeight: '600' }}>{t('plans.percent', { percent: Math.floor(goal.share * 100) })}</Text>}
    </View>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
      {goal.done && <ReaderIcon name="check" color={p.ornament} size={16} />}
      <Text style={{ flexShrink: 1, minHeight: 22, color: p.mutedForeground, fontSize: 14, lineHeight: 22, textAlign: 'center' }}>{goal.today}</Text>
    </View>
  </View>;
}
