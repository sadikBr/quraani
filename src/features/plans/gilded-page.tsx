import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text as NativeText, View, useWindowDimensions } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { Clasp } from '@/components/gilding/metal';
import { Cord, GOAL, GoalBoard, Leather, Rosette, type GoalBoardKind } from '@/components/gilding/pieces';
import { gild } from '@/features/quran-reader/gilding';
import { GoalToday } from '@/features/quran-reader/components/home/goal-today';
import type { CoverGoal, Way } from '@/features/quran-reader/components/home/use-cover-place';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-chrome';
import { SurahName } from '@/features/quran-reader/components/ui/surah-name';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { surahNameWidth } from '@/features/quran-reader/utils/reader-typography';
import { formatDate, formatList, t } from '@/i18n';
import { addDays } from './dates';
import { shortDate } from './presentation';
import { Medallion } from '@/components/craft/marks';
import { OnLeather } from '@/components/gilding/boards';
import { useGroundPalette } from '@/components/gilding/context';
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
export function MushafBoard({ kind, percent, figure, above, below, juzs, held, current, label }: { kind: Exclude<GoalBoardKind, 'surah'>; percent: number; /** In place of the percent, on a goal not made yet. */ figure?: string; above: string; below?: string; juzs: number[]; held?: number[]; current?: number; label: string }) {
  const { palette: p } = useReadingPreferences();
  const width = useBoardWidth(), k = width / GOAL.width, { foil, hide, hideMuted } = gild(p);
  return <View accessible accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max: 100, now: percent }}>
    <GoalBoard kind={kind} width={width} value={percent / 100} juzs={juzs} held={held} current={current} palette={p}>
      <Text numberOfLines={2} style={{ maxWidth: 140 * k, color: hide, fontSize: 16, lineHeight: 23, textAlign: 'center' }}>{above}</Text>
      <NativeText accessible={false} style={[s.gilded, { color: foil, fontSize: 54 * k, lineHeight: 62 * k, fontFamily: 'MarkaziSemiBold' }]}>{figure ?? t('plans.percent', { percent })}</NativeText>
      {!!below && <Text numberOfLines={2} style={{ maxWidth: 136 * k, color: hideMuted, fontSize: 15, lineHeight: 21, textAlign: 'center' }}>{below}</Text>}
    </GoalBoard>
  </View>;
}

/** The surahs in the title frame of their board, `width` wide: one or two in calligraphy, as large as the frame lets them be; more by their names. */
export function SurahTitle({ index, surahs, name = '', width }: { index?: PlanIndex; surahs: number[]; /** Said until the index is there. */ name?: string; width: number }) {
  const { palette: p } = useReadingPreferences(), { foil } = gild(p), k = width / GOAL.width;
  const drawn = index && surahs.length < 3 ? surahs : [], room = (GOAL.frame.width * k - (drawn.length - 1) * 14) / Math.max(1, drawn.length);
  const size = Math.min(drawn.length > 1 ? 36 : 50, ...drawn.map((n) => Math.floor(40 * room / Math.max(1, surahNameWidth(n, 40)))));
  if (drawn.length) return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>{drawn.map((n) => <SurahName key={n} number={n} name={index!.surahNames[n]} size={size} color={foil} align="center" />)}</View>;
  return <Text numberOfLines={2} style={{ flexShrink: 1, color: foil, fontSize: 20, lineHeight: 30, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{index ? formatList(surahs.map((n) => index.surahNames[n])) : name}</Text>;
}

/** The board of the surahs one returns to: their name in the title frame, and the last appointments as rosettes, gilded when read. */
export function SurahBoard({ index, surahs, name, days, detail, label }: { index?: PlanIndex; surahs: number[]; name: string; days: { state: TrailState; label: string }[]; detail: string; label: string }) {
  const { palette: p } = useReadingPreferences();
  const width = useBoardWidth(), k = width / GOAL.width, { foil, hide, hideMuted, leather } = gild(p);
  const read = days.filter((x) => x.state === 'done').length;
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
      <SurahTitle index={index} surahs={surahs} name={name} width={width} />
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
const portionWords = ({ from, to }: Way) => from.surah !== to.surah ? t('plans.range.ayahs', { fromSurah: from.name, fromAyah: from.ayah, toSurah: to.name, toAyah: to.ayah })
  : t('session.weekly.within', { surah: from.name, ayahs: from.ayah === to.ayah ? t('memorization.detail.next.ayah', { ayah: from.ayah }) : t('memorization.detail.next.ayahs', { from: from.ayah, to: to.ayah }) });
const weekdayName = (date: string) => formatDate(date, { weekday: 'long' });

/** How wide a day's star is. */
const STAR = 50;
/**
 * A schedule, a week at a time, on a strip of leather between two gilded cords, the width of the
 * page: the week between its arrows, then each day as a star with its number, on one thread, gold
 * once read and for the day one is at, and its portion beside it.
 */
export function ScheduleWeeks(props: { weeks: ScheduleDay[][]; start?: number; today: string }) {
  const { palette: p } = useReadingPreferences();
  return <View style={{ marginHorizontal: -16 }}>
    <Leather palette={p} />
    <Cord value={1} palette={p} style={{ borderRadius: 0 }} />
    <OnLeather><Weeks {...props} /></OnLeather>
    <Cord value={1} palette={p} style={{ borderRadius: 0 }} />
  </View>;
}
function Weeks({ weeks, start = 0, today }: { weeks: ScheduleDay[][]; start?: number; today: string }) {
  const { palette } = useReadingPreferences(), p = useGroundPalette(palette), narrow = useWindowDimensions().width < 350;
  const [week, setWeek] = useState(start);
  const at = Math.min(week, weeks.length - 1), days = weeks[at] ?? [];
  const monday = -((new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7);
  // The first week with anything still ahead is this one, when it begins by Sunday; the one after it is the next.
  const now = weeks.findIndex((x) => x.at(-1)!.date >= today), begins = (by: number) => !!first && first <= addDays(today, monday + by);
  const first = days[0]?.date, last = days.at(-1)?.date;
  const range = !first || !last ? '' : first === last ? shortDate(first) : t('session.weekly.range', { from: first.slice(0, 7) === last.slice(0, 7) ? formatDate(first, { day: 'numeric' }) : shortDate(first), to: shortDate(last) });
  const name = now < 0 ? undefined : at === now && begins(6) ? t('session.weekly.thisWeek') : at === now + 1 && begins(13) ? t('session.weekly.nextWeek') : undefined;
  const arrow = (icon: 'chevron' | 'chevron-right', label: string, to: number) => { const off = to < 0 || to >= weeks.length; return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: off }} disabled={off} hitSlop={6} onPress={() => setWeek(to)}
    style={({ pressed }) => [s.arrow, { opacity: off ? 0.3 : pressed ? 0.6 : 1 }]}><ReaderIcon name={icon} color={p.ornament} size={20} /></Pressable>; };
  return <View style={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
      {arrow('chevron-right', t('goals.previousWeek'), at - 1)}
      <View style={{ flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center' }}>
        <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={{ color: p.foreground, fontSize: 20, lineHeight: 32, fontFamily: 'ReaderNaskhBold' }}>{name ?? range}</Text>
        {name && <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 20 }}>{range}</Text>}
      </View>
      {arrow('chevron', t('goals.nextWeek'), at + 1)}
    </View>
    {days.map((day, i) => <View key={day.key} accessible accessibilityLabel={day.label} style={s.day}>
      {i < days.length - 1 && <View style={[s.thread, { backgroundColor: withAlpha(p.ornament, day.done ? 1 : 0.4) }]} />}
      <Medallion value={Number(day.date.slice(8))} size={STAR} palette={p} current={day.current || day.done} />
      <View style={{ flex: 1, minWidth: 0, minHeight: STAR, justifyContent: 'center' }}>
        <Text numberOfLines={1} style={{ color: day.current ? p.ornament : p.foreground, fontSize: 19, lineHeight: 30, fontFamily: 'ReaderNaskhBold' }}>{day.date === today ? t('common.today') : weekdayName(day.date)}</Text>
        {day.ways.map((way) => <Text key={way.from.ayah + way.from.surah * 1000} numberOfLines={2} style={{ color: day.current ? p.foreground : p.mutedForeground, fontSize: 15, lineHeight: 22 }}>{portionWords(way)}</Text>)}
      </View>
      {/* A narrow phone keeps the room for the portion, on one line. */}
      {!narrow && <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: STAR }}>{day.amount}</Text>}
    </View>)}
  </View>;
}

/** A line of what was read before: what, and when. */
export function PastLine({ title, detail }: { title: string; detail: string }) {
  const { palette: p } = useReadingPreferences();
  return <View accessible style={[s.fact, { minHeight: 46 }]}>
    <Text numberOfLines={2} style={{ flex: 1, minWidth: 0, color: p.foreground, fontSize: 16, lineHeight: 24 }}>{title}</Text>
    <Text style={{ color: p.mutedForeground, fontSize: 15, lineHeight: 22 }}>{detail}</Text>
  </View>;
}

const s = StyleSheet.create({
  clasp: { height: 56, minWidth: 214, paddingHorizontal: 44, alignItems: 'center', justifyContent: 'center' },
  gilded: { textShadowColor: '#00000088', textShadowOffset: { width: 0, height: 1.5 }, textShadowRadius: 2 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52 },
  arrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  day: { flexDirection: 'row', alignItems: 'flex-start', gap: 14, paddingVertical: 9 },
  // From under this day's star to the next one's.
  thread: { position: 'absolute', start: STAR / 2 - 0.75, width: 1.5, top: 9 + STAR, bottom: -9 },
});
