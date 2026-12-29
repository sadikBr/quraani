import { View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { khatam } from '@/components/craft/art';
import { useSize, useSvgId } from '@/components/gilding/metal';
import { Picture } from '@/components/gilding/pieces';
import { pictures } from '@/components/gilding/pictures';
import { t } from '@/i18n';
import type { ReaderPalette } from '../../theme';
import { ReaderIcon } from '../ui/reader-chrome';
import { surahNameWidth } from '../../utils/reader-typography';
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
export function GoalToday({ goal, palette: p, style }: { goal: Pick<CoverGoal, 'today'>; palette: ReaderPalette; style?: StyleProp<ViewStyle> }) {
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

/** Today's part as a way: the surah it sets out from, the one it stops at, and the road between them. */
function TodayWay({ way, title, detail, palette: p }: { way: Way; title: string; detail: string; palette: ReaderPalette }) {
  // A narrow phone keeps the words between the two whole.
  const narrow = useWindowDimensions().width < 360, size = narrow ? 22 : 30;
  // Both ends as wide as the wider name, so that the road stays in the middle and starts right by them.
  const side = Math.max(56, surahNameWidth(way.from.surah, size), surahNameWidth(way.to.surah, size)) + 2;
  const end = ({ surah, name, ayah }: Way['from']) => <View style={{ width: side, alignItems: 'center' }}>
    <SurahName number={surah} name={name} size={size} color={p.ornament} align="center" />
    <Text numberOfLines={1} style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 20 }}>{t('home.reading.ayah', { ayah })}</Text>
  </View>;
  return <View style={{ width: '100%', maxWidth: 380, flexDirection: 'row', alignItems: 'center', gap: narrow ? 8 : 12 }}>
    {end(way.from)}
    <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
      <Text numberOfLines={1} style={{ color: p.foreground, fontSize: 18, lineHeight: 28, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{title}</Text>
      <Road read={way.read} palette={p} />
      <Text numberOfLines={1} style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 20, textAlign: 'center' }}>{detail}</Text>
    </View>
    {end(way.to)}
  </View>;
}

/** The road's height, and about how far apart its points are. */
const ROAD = 24, STEP = 8;
/**
 * The road of today's reading, from the right: points as a finishing tool strikes them for what is
 * ahead, a line of gold for what has been read, and a flower where one is.
 */
function Road({ read, palette: p }: { read: number; palette: ReaderPalette }) {
  const { size, onLayout } = useSize(), id = useSvgId();
  const w = size?.width ?? 0, y = ROAD / 2, r = ROAD / 2, end = 4;
  // The flower stands whole on the road at either end.
  const at = w - r - Math.max(0, Math.min(1, read)) * (w - r * 2);
  // Spread evenly over what is ahead, from the flower to where the road ends.
  const ahead = Math.max(0, at - r - end * 2), points = Math.max(0, Math.round(ahead / STEP) - 1);
  return <View aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" onLayout={onLayout} style={{ height: ROAD, direction: 'ltr' }}>
    {w > 0 && <>
      <Svg width={w} height={ROAD} style={{ position: 'absolute', left: 0, top: 0 }}>
        <Defs><LinearGradient id={`gold${id}`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#F6DC96" /><Stop offset="0.5" stopColor="#D9A94B" /><Stop offset="1" stopColor="#8F6420" /></LinearGradient></Defs>
        {read > 0 && <Rect x={at} y={y - 1.5} width={w - at} height={3} rx={1.5} fill={p.gilding ? `url(#gold${id})` : p.ornament} />}
        {Array.from({ length: points }, (_, i) => <Circle key={i} cx={end * 2 + (i + 1) * ahead / (points + 1)} cy={y} r={1.35} fill={p.ornament} fillOpacity={0.6} />)}
        {ahead > 3 && <Path d={`M ${end} ${y - end} L ${end * 2} ${y} L ${end} ${y + end} L 0 ${y} Z`} fill={p.ornament} fillOpacity={0.75} />}
        {!p.gilding && <Path d={khatam(at, y, 6)} fill={p.ornament} />}
      </Svg>
      {p.gilding && <View style={{ position: 'absolute', left: at - r, top: 0, width: ROAD, height: ROAD }}><Picture source={pictures.flower} /></View>}
    </>}
  </View>;
}
