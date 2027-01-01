import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text as NativeText, View, useWindowDimensions } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { Clasp, Stone } from '@/components/gilding/metal';
import { Cord, GOAL, GoalBoard, Leather, Rosette, type GoalBoardKind } from '@/components/gilding/pieces';
import { gild } from '@/features/quran-reader/gilding';
import { GoalToday } from '@/features/quran-reader/components/home/goal-today';
import type { CoverGoal, Way } from '@/features/quran-reader/components/home/use-cover-place';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-chrome';
import { SurahName } from '@/features/quran-reader/components/ui/surah-name';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { surahNameWidth } from '@/features/quran-reader/utils/reader-typography';
import { formatDate, formatList, formatNumber, t } from '@/i18n';
import { mondayOf, type CalendarDay } from './calendar';
import { addDays, daysBetween } from './dates';
import { shortDate } from './presentation';
import { Medallion } from '@/components/craft/marks';
import { OnLeather } from '@/components/gilding/boards';
import { useGroundPalette } from '@/components/gilding/context';
import { withAlpha } from '@/features/quran-reader/design';
import type { PlanIndex } from './engine';
import type { TrailState } from './goal-card';

/**
 * A goal's page, laid out as «اليوم»: its board hangs from the head of the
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
      <Text style={{ color: gild(p).onEnamel, fontSize: 19, lineHeight: 30, fontWeight: '600' }}>{action.title}</Text>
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
        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ maxWidth: 344 * k, color: hide, fontSize: 15, lineHeight: 22, textAlign: 'center' }}>{detail}</Text>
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

/** A day of a schedule: what became of it or will, the way (or ways, where it is in parts) it goes, and what else is said of it. */
export interface ScheduleDay { date: string; state: CalendarDay['state']; ways: Way[]; /** How much it is: «9 آيات», «22 صفحة». */ amount: string; note?: string; label: string }
interface ScheduleWeek { monday: string; days: ScheduleDay[] }
/** A portion in words: its surah and its ayahs, or from one surah to another. */
const portionWords = ({ from, to }: Way) => from.surah !== to.surah ? t('plans.range.ayahs', { fromSurah: from.name, fromAyah: from.ayah, toSurah: to.name, toAyah: to.ayah })
  : t('session.weekly.within', { surah: from.name, ayahs: from.ayah === to.ayah ? t('memorization.detail.next.ayah', { ayah: from.ayah }) : t('memorization.detail.next.ayahs', { from: from.ayah, to: to.ayah }) });
const weekdayName = (date: string) => formatDate(date, { weekday: 'long' });

/** How wide a day's star is. */
const STAR = 50;
/**
 * A schedule by the calendar's weeks, on a strip of leather between two gilded cords, the width of
 * the page: the week between its arrows, then each of its days as a star with its number, on one
 * thread. The star is gold once the day's portion is read, a jewel today, faint where the day was
 * missed, and bare in the days to come; what the day holds is beside it.
 */
export function ScheduleWeeks(props: { weeks: ScheduleWeek[]; today: string }) {
  const { palette: p } = useReadingPreferences();
  return <View style={{ marginHorizontal: -16 }}>
    <Leather palette={p} />
    <Cord value={1} palette={p} style={{ borderRadius: 0 }} />
    <OnLeather><Weeks {...props} /></OnLeather>
    <Cord value={1} palette={p} style={{ borderRadius: 0 }} />
  </View>;
}
function Weeks({ weeks, today }: { weeks: ScheduleWeek[]; today: string }) {
  const { palette } = useReadingPreferences(), p = useGroundPalette(palette), narrow = useWindowDimensions().width < 350;
  const now = mondayOf(today);
  // It opens on this week or, when it has nothing in it, on the next with something, or the last.
  const [week, setWeek] = useState(() => { const at = weeks.findIndex((x) => x.monday >= now); return at < 0 ? weeks.length - 1 : at; });
  const at = Math.min(week, weeks.length - 1), { monday, days } = weeks[at];
  const sunday = addDays(monday, 6), range = t('session.weekly.range', { from: monday.slice(0, 7) === sunday.slice(0, 7) ? formatDate(monday, { day: 'numeric' }) : shortDate(monday), to: shortDate(sunday) });
  const names: Record<number, string> = { [-7]: t('session.weekly.lastWeek'), 0: t('session.weekly.thisWeek'), 7: t('session.weekly.nextWeek') }, name = names[daysBetween(now, monday)];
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
    {days.map((day, i) => { const missed = day.state === 'missed', current = day.state === 'today'; return <View key={day.date} accessible accessibilityLabel={day.label} style={s.day}>
      {i < days.length - 1 && <View style={[s.thread, { backgroundColor: withAlpha(p.ornament, day.state === 'done' ? 1 : 0.35) }]} />}
      <DayStar day={day} />
      <View style={{ flex: 1, minWidth: 0, minHeight: STAR, justifyContent: 'center' }}>
        <Text numberOfLines={1} style={{ color: current ? p.ornament : missed ? p.mutedForeground : p.foreground, fontSize: 19, lineHeight: 30, fontFamily: 'ReaderNaskhBold' }}>{day.date === today ? t('common.today') : weekdayName(day.date)}</Text>
        {day.ways.map((way) => <Text key={way.from.ayah + way.from.surah * 1000} numberOfLines={2} style={{ color: current ? p.foreground : p.mutedForeground, fontSize: 15, lineHeight: 22 }}>{portionWords(way)}</Text>)}
        {!!day.note && <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 21 }}>{day.note}</Text>}
      </View>
      {/* A narrow phone keeps the room for the portion, on one line. */}
      {!narrow && !!day.amount && <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: STAR }}>{day.amount}</Text>}
    </View>; })}
  </View>;
}
function DayStar({ day: { date, state } }: { day: ScheduleDay }) {
  const { palette } = useReadingPreferences(), p = useGroundPalette(palette), { enamel, onEnamel } = gild(palette), number = Number(date.slice(8));
  if (state === 'today') return <View style={s.star}><Stone size={STAR - 6} enamel={enamel}><Text style={{ color: onEnamel, fontSize: 18, lineHeight: 25, fontFamily: 'UiNumericSemiBold', textAlign: 'center' }}>{formatNumber(number)}</Text></Stone></View>;
  return <View style={{ opacity: state === 'missed' ? 0.45 : 1 }}><Medallion value={number} size={STAR} palette={p} current={state === 'done'} /></View>;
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
  star: { width: STAR, height: STAR, alignItems: 'center', justifyContent: 'center' },
  // From under this day's star to the next one's.
  thread: { position: 'absolute', start: STAR / 2 - 0.75, width: 1.5, top: 9 + STAR, bottom: -9 },
});
