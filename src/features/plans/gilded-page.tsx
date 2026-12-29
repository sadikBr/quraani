import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text as NativeText, View, useWindowDimensions } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { Clasp } from '@/components/gilding/metal';
import { GOAL, GoalBoard, Picture, Rosette, type GoalBoardKind } from '@/components/gilding/pieces';
import { gild } from '@/features/quran-reader/gilding';
import { GoalToday } from '@/features/quran-reader/components/home/goal-today';
import type { CoverGoal, Way } from '@/features/quran-reader/components/home/use-cover-place';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-chrome';
import { SurahName } from '@/features/quran-reader/components/ui/surah-name';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { surahNameWidth } from '@/features/quran-reader/utils/reader-typography';
import { formatDate, formatList, formatNumber, t } from '@/i18n';
import { addDays } from './dates';
import { shortDate } from './presentation';
import { pictures } from '@/components/gilding/pictures';
import { withAlpha } from '@/features/quran-reader/design';
import type { PlanIndex } from './engine';
import type { TrailState } from './goal-card';

/**
 * A goal's page in the gilding design, laid out as «اليوم»: its board hangs from the head of the
 * page with the way into today's reading as its clasp, then what today asks as a road, and the rest
 * as open lines under their titles.
 */

/** The width of a goal's board: the page's, as the mushaf's cover on «اليوم». */
const useBoardWidth = () => Math.min(useWindowDimensions().width, 460);

/** The way from a portion's first ayah to its last. `read`: how much of it is read. */
export function wayOf(index: PlanIndex, start: number, end: number, read = 0): Way {
  const at = (i: number) => ({ surah: index.ayahs[i].surahNumber, name: index.surahNames[index.ayahs[i].surahNumber], ayah: index.ayahs[i].ayahNumber });
  return { from: at(start), to: at(end - 1), read };
}

/** The board, its clasp when there is something to begin, what today asks, and what else can be done of it. */
export function GoalHero({ board, action, today, children }: { board: ReactNode; action?: { title: string; onPress: () => void; disabled?: boolean }; today?: CoverGoal['today']; children?: ReactNode }) {
  const { palette: p } = useReadingPreferences();
  const k = useBoardWidth() / GOAL.width;
  return <View style={{ alignItems: 'center' }}>
    {board}
    {action && <Pressable accessibilityRole="button" accessibilityLabel={action.title} disabled={action.disabled} onPress={action.onPress} style={({ pressed }) => [s.clasp, { marginTop: (GOAL.foot - GOAL.height) * k - 18, opacity: action.disabled ? 0.6 : pressed ? 0.94 : 1 }]}>
      <Clasp enamel={gild(p).enamel} />
      <Text style={{ color: '#FFFFFF', fontSize: 19, lineHeight: 30, fontWeight: '600' }}>{action.title}</Text>
    </Pressable>}
    <View style={{ alignSelf: 'stretch', width: '100%', maxWidth: 560, alignItems: 'center', paddingHorizontal: 14, gap: 4, marginTop: action ? 14 : 0 }}>
      {today && <GoalToday goal={{ today }} palette={p} />}
      {children}
    </View>
  </View>;
}

/** The board of a goal that goes through the mushaf: how far along it is in its middle, between a line over it and one under. */
export function MushafBoard({ kind, percent, above, below, juzs, held, current, label }: { kind: Exclude<GoalBoardKind, 'surah'>; percent: number; above: string; below?: string; juzs: number[]; held?: number[]; current?: number; label: string }) {
  const { palette: p } = useReadingPreferences();
  const width = useBoardWidth(), k = width / GOAL.width, { foil, hide, hideMuted } = gild(p);
  return <View accessible accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max: 100, now: percent }}>
    <GoalBoard kind={kind} width={width} value={percent / 100} juzs={juzs} held={held} current={current} palette={p}>
      <Text numberOfLines={2} style={{ maxWidth: 140 * k, color: hide, fontSize: 16, lineHeight: 23, textAlign: 'center' }}>{above}</Text>
      <NativeText accessible={false} style={[s.gilded, { color: foil, fontSize: 54 * k, lineHeight: 62 * k, fontFamily: 'MarkaziSemiBold' }]}>{t('plans.percent', { percent })}</NativeText>
      {!!below && <Text numberOfLines={2} style={{ maxWidth: 136 * k, color: hideMuted, fontSize: 15, lineHeight: 21, textAlign: 'center' }}>{below}</Text>}
    </GoalBoard>
  </View>;
}

/** The board of the surahs one returns to: their name in the title frame, and the last appointments as rosettes, gilded when read. */
export function SurahBoard({ index, surahs, name, days, detail, label }: { index?: PlanIndex; surahs: number[]; name: string; days: { state: TrailState; label: string }[]; detail: string; label: string }) {
  const { palette: p } = useReadingPreferences();
  const width = useBoardWidth(), k = width / GOAL.width, { foil, hide, hideMuted, leather } = gild(p);
  const read = days.filter((x) => x.state === 'done').length;
  // One surah or two in calligraphy, as large as the frame lets them be; more by their names.
  const drawn = index && surahs.length < 3 ? surahs : [], room = (GOAL.frame.width * k - (drawn.length - 1) * 14) / Math.max(1, drawn.length);
  const size = Math.min(drawn.length > 1 ? 36 : 50, ...drawn.map((n) => Math.floor(40 * room / Math.max(1, surahNameWidth(n, 40)))));
  return <View accessible accessibilityLabel={label}>
    <GoalBoard kind="surah" width={width} value={days.length ? read / days.length : 0} palette={p}
      panel={<View style={{ alignItems: 'center', gap: 5 }}>
        <View style={{ flexDirection: 'row' }}>
          {days.map((day, i) => <View key={i} style={{ width: Math.min(64, 344 / days.length) * k, alignItems: 'center' }}>
            <Rosette value={day.state === 'done' ? 1 : day.state === 'partial' ? 0.5 : 0} size={36 * k} palette={p} base={leather.base} />
            <Text numberOfLines={1} style={{ color: day.state === 'today' ? foil : hideMuted, fontSize: days.length > 5 ? 12.5 : 13.5, lineHeight: 19, fontWeight: day.state === 'today' ? '700' : '500' }}>{day.label}</Text>
          </View>)}
        </View>
        <Text numberOfLines={1} style={{ color: hide, fontSize: 15, lineHeight: 22, textAlign: 'center' }}>{detail}</Text>
      </View>}>
      {drawn.length ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>{drawn.map((n) => <SurahName key={n} number={n} name={index!.surahNames[n]} size={size} color={foil} align="center" />)}</View>
        : <Text numberOfLines={2} style={{ color: foil, fontSize: 20, lineHeight: 30, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{index ? formatList(surahs.map((n) => index.surahNames[n])) : name}</Text>}
    </GoalBoard>
  </View>;
}

/** What a goal is set to, a line each: its name and its value in gold. A line that can be changed opens the goal's settings. */
export function Facts({ items, onEdit }: { items: { title: string; value: string; fixed?: boolean }[]; onEdit: () => void }) {
  const { palette: p } = useReadingPreferences();
  return <View>{items.map(({ title, value, fixed }) => {
    const line = <>
      <Text style={{ color: p.foreground, fontSize: 16, lineHeight: 24, fontWeight: '600' }}>{title}</Text>
      <Text numberOfLines={2} style={{ flex: 1, minWidth: 0, color: fixed ? p.mutedForeground : p.ornament, fontSize: 16, lineHeight: 24, fontWeight: fixed ? '400' : '600', textAlign: 'left' }}>{value}</Text>
    </>;
    return fixed ? <View key={title} accessible style={s.fact}>{line}</View>
      : <Pressable key={title} accessibilityRole="button" accessibilityLabel={formatList([title, value])} onPress={onEdit} style={({ pressed }) => [s.fact, { opacity: pressed ? 0.6 : 1 }]}>{line}<ReaderIcon name="chevron" color={p.mutedForeground} size={16} /></Pressable>;
  })}</View>;
}

/** A day of a schedule: what it holds, the way (or ways, where it is in parts) it goes, and where one is. */
export interface ScheduleDay {
  key: string; date: string; ways: Way[]; /** How much it is: «9 آيات», «22 صفحة». */ amount: string;
  /** The portion one is at. */ current: boolean; /** Read already. */ done?: boolean; label: string;
}
/** A portion in words: its surah and its ayahs, or from one surah to another. */
function portionWords({ from, to }: Way): { title: string; detail: string } {
  if (from.surah === to.surah) return { title: from.name, detail: from.ayah === to.ayah ? t('memorization.detail.next.ayah', { ayah: from.ayah }) : t('memorization.detail.next.ayahs', { from: from.ayah, to: to.ayah }) };
  return { title: from.name, detail: `${t('plans.portion.ayah', { ayah: from.ayah })} ← ${to.name} ${formatNumber(to.ayah)}` };
}
const weekdayName = (date: string) => formatDate(date, { weekday: 'long' });

/** A schedule, a week at a time: the week between its arrows, then its days. */
export function ScheduleWeeks({ weeks, start = 0, today }: { weeks: ScheduleDay[][]; start?: number; today: string }) {
  const { palette: p } = useReadingPreferences();
  const [week, setWeek] = useState(start);
  const at = Math.min(week, weeks.length - 1), days = weeks[at] ?? [];
  const holds = (from: number, to: number) => days.some(({ date }) => date >= addDays(today, from) && date <= addDays(today, to));
  const monday = -((new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7);
  const first = days[0]?.date, last = days.at(-1)?.date;
  const title = !first || !last ? '' : holds(monday, monday + 6) && last >= today ? t('session.weekly.thisWeek') : holds(monday + 7, monday + 13) && first > today ? t('session.weekly.nextWeek')
    : first === last ? shortDate(first) : t('session.weekly.range', { from: first.slice(0, 7) === last.slice(0, 7) ? formatDate(first, { day: 'numeric' }) : shortDate(first), to: shortDate(last) });
  const arrow = (icon: 'chevron' | 'chevron-right', label: string, to: number) => { const off = to < 0 || to >= weeks.length; return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: off }} disabled={off} hitSlop={6} onPress={() => setWeek(to)}
    style={({ pressed }) => [s.arrow, { opacity: off ? 0.3 : pressed ? 0.6 : 1 }]}><ReaderIcon name={icon} color={p.mutedForeground} size={20} /></Pressable>; };
  return <View>
    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
      {arrow('chevron-right', t('goals.previousWeek'), at - 1)}
      <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={{ flex: 1, color: p.foreground, fontSize: 19, lineHeight: 32, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{title}</Text>
      {arrow('chevron', t('goals.nextWeek'), at + 1)}
    </View>
    <DayRoad days={days} today={today} />
  </View>;
}

/** How far down a day's row its mark on the road stands. */
const MARK = 31;
/** The week as a road that goes down the page: a flower at the day one is at, a line of gold behind it, points ahead; each day with its portion across from it. */
function DayRoad({ days, today }: { days: ScheduleDay[]; today: string }) {
  const { palette: p } = useReadingPreferences();
  const narrow = useWindowDimensions().width < 350;
  return <View>{days.map((day, i) => {
    const words = portionWords(day.ways[0]), ink = day.current ? p.ornament : day.done ? p.mutedForeground : p.foreground;
    return <View key={day.key} accessible accessibilityLabel={day.label} style={[s.roadDay, narrow && { gap: 8 }]}>
      <View style={{ width: 26, alignSelf: 'stretch' }}>
        {/* From this day's mark to the next one's. */}
        {i < days.length - 1 && <View style={s.stretch}>{day.done ? <View style={{ width: 2.6, flex: 1, backgroundColor: p.ornament }} />
          : Array.from({ length: 5 }, (_, n) => <View key={n} style={{ width: 2.8, height: 2.8, borderRadius: 2, backgroundColor: withAlpha(p.ornament, 0.6) }} />)}</View>}
        <View style={{ position: 'absolute', top: MARK - 13, left: 0, right: 0, height: 26, alignItems: 'center', justifyContent: 'center' }}>
          {day.current ? <View style={{ width: 26, height: 26 }}><Picture source={pictures.flower} /></View> : <View style={{ width: 9, height: 9, transform: [{ rotate: '45deg' }], borderWidth: 1.4, borderColor: p.ornament, backgroundColor: day.done ? p.ornament : 'transparent' }} />}
        </View>
      </View>
      <View style={{ width: narrow ? 70 : 92 }}>
        <Text numberOfLines={1} style={{ color: ink, fontSize: 18, lineHeight: 29, fontFamily: 'ReaderNaskhBold' }}>{day.date === today ? t('common.today') : weekdayName(day.date)}</Text>
        <Text numberOfLines={1} style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 20 }}>{shortDate(day.date)}</Text>
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={{ color: ink, fontSize: 18, lineHeight: 29, fontFamily: 'ReaderNaskhBold' }}>{words.title}</Text>
        <Text numberOfLines={2} style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 20 }}>{day.ways.length > 1 ? t('session.weekly.parts', { count: day.ways.length }) : words.detail}</Text>
      </View>
    </View>;
  })}</View>;
}

/** A line of what was read before: what, and when. */
export function PastLine({ title, detail }: { title: string; detail: string }) {
  const { palette: p } = useReadingPreferences();
  return <View accessible style={[s.fact, { minHeight: 46 }]}>
    <Text numberOfLines={2} style={{ flex: 1, minWidth: 0, color: p.foreground, fontSize: 16, lineHeight: 24 }}>{title}</Text>
    <Text style={{ color: p.mutedForeground, fontSize: 15, lineHeight: 22 }}>{detail}</Text>
  </View>;
}

/** A share as whole percents: 100 only once all of it is done. */
export const wholePercent = (share: number) => share >= 1 ? 100 : Math.min(99, Math.floor(Math.max(0, share) * 100));

const s = StyleSheet.create({
  clasp: { height: 56, minWidth: 214, paddingHorizontal: 44, alignItems: 'center', justifyContent: 'center' },
  gilded: { textShadowColor: '#00000088', textShadowOffset: { width: 0, height: 1.5 }, textShadowRadius: 2 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52 },
  arrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  roadDay: { flexDirection: 'row', gap: 12, minHeight: 66, paddingTop: 8 },
  stretch: { position: 'absolute', top: MARK + 11, bottom: 11 - MARK, left: 0, right: 0, alignItems: 'center', justifyContent: 'space-evenly' },
});
