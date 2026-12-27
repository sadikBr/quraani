import { View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { Picture } from '@/components/gilding/pieces';
import { pictures } from '@/components/gilding/pictures';
import { Progress } from '@/components/ui';
import { t } from '@/i18n';
import type { ReaderPalette } from '../../theme';
import { ReaderIcon } from '../ui/reader-chrome';
import { SurahName } from '../ui/surah-name';
import type { CoverGoal, Way } from './use-cover-place';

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
export const goalWords = (goal: CoverGoal | undefined) => goal ? [goal.plan.name, ...(percentOf(goal) ? [percentOf(goal)!] : []), ...(goal.today ? [goal.today.title, goal.today.detail, ...(goal.today.way ? [t('home.reading.today.until', { ayah: goal.today.way.to.ayah, surah: goal.today.way.to.name })] : [])] : [])] : [];

/** Under the way back to the mushaf: what today asks of the goal; once it is done, between two flowers of gold. */
export function GoalToday({ goal, palette: p, style }: { goal: CoverGoal; palette: ReaderPalette; style?: StyleProp<ViewStyle> }) {
  const { today } = goal, done = today?.done;
  const mark = done && (p.gilding ? <View style={{ width: 22, height: 22 }}><Picture source={pictures.flower} /></View> : <ReaderIcon name="sparkle" color={p.ornament} size={17} />);
  // It keeps its height while the goal is being read, so that nothing under it moves.
  return <View style={[{ minHeight: 78, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' }, style]}>
    {today?.way ? <TodayWay way={today.way} title={today.title} detail={today.detail} palette={p} /> : today && <>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
        {mark}
        <Text style={{ flexShrink: 1, color: done ? p.ornament : p.foreground, fontSize: 21, lineHeight: 34, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{today.title}</Text>
        {mark}
      </View>
      <Text style={{ color: p.mutedForeground, fontSize: 15, lineHeight: 22, textAlign: 'center' }}>{today.detail}</Text>
    </>}
  </View>;
}

/** The widest surah name in calligraphy, over its size. */
const WIDEST = 3.5;

/** Today's part as a way: the surah it sets out from, the one it stops at, and a cord between them, gilded as far as has been read. */
function TodayWay({ way, title, detail, palette: p }: { way: Way; title: string; detail: string; palette: ReaderPalette }) {
  // A narrow phone keeps the words between the two whole.
  const narrow = useWindowDimensions().width < 360, size = narrow ? 22 : 27;
  const end = ({ surah, name, ayah }: Way['from']) => <View style={{ width: Math.ceil(size * WIDEST), alignItems: 'center' }}>
    <SurahName number={surah} name={name} size={size} color={p.ornament} align="center" />
    <Text numberOfLines={1} style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 20 }}>{t('home.reading.ayah', { ayah })}</Text>
  </View>;
  return <View style={{ width: '100%', maxWidth: 380, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
    {end(way.from)}
    <View style={{ flex: 1, minWidth: 0, gap: p.gilding ? 3 : 6 }}>
      <Text numberOfLines={1} style={{ color: p.foreground, fontSize: 18, lineHeight: 28, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{title}</Text>
      <Progress value={way.read} palette={p} />
      <Text numberOfLines={1} style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 20, textAlign: 'center' }}>{detail}</Text>
    </View>
    {end(way.to)}
  </View>;
}
