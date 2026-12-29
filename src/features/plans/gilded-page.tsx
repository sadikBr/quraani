import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text as NativeText, View, useWindowDimensions } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { Clasp } from '@/components/gilding/metal';
import { GOAL, GoalBoard, Rosette, type GoalBoardKind } from '@/components/gilding/pieces';
import { gild } from '@/features/quran-reader/gilding';
import { GoalToday } from '@/features/quran-reader/components/home/goal-today';
import type { CoverGoal, Way } from '@/features/quran-reader/components/home/use-cover-place';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-chrome';
import { SurahName } from '@/features/quran-reader/components/ui/surah-name';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { surahNameWidth } from '@/features/quran-reader/utils/reader-typography';
import { formatList, t } from '@/i18n';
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

export interface ScheduleLine { key: string; title: string; date: string; detail: string; /** In place of its date, for the portion one is at, which is in gold. */ status?: string; /** How much of it is done; none for a schedule of what is ahead. */ done?: number; label?: string }
/** A schedule, a week at a time: the week between its arrows, then its portions as lines, those done with their rosette gilded. */
export function ScheduleWeeks({ weeks, start = 0, detail }: { weeks: ScheduleLine[][]; start?: number; detail?: string }) {
  const { palette: p } = useReadingPreferences();
  const [week, setWeek] = useState(start);
  const at = Math.min(week, weeks.length - 1), lines = weeks[at] ?? [];
  const arrow = (icon: 'chevron' | 'chevron-right', label: string, to: number) => { const off = to < 0 || to >= weeks.length; return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: off }} disabled={off} hitSlop={6} onPress={() => setWeek(to)}
    style={({ pressed }) => [s.arrow, { opacity: off ? 0.3 : pressed ? 0.6 : 1 }]}><ReaderIcon name={icon} color={p.mutedForeground} size={20} /></Pressable>; };
  return <View>
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {arrow('chevron-right', t('goals.previousWeek'), at - 1)}
      <View style={{ flex: 1, alignItems: 'center' }}>
        <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={{ color: p.foreground, fontSize: 18, lineHeight: 30, fontFamily: 'ReaderNaskhBold' }}>{t('session.weekly.week', { week: at + 1, total: weeks.length })}</Text>
        {!!detail && <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 21, textAlign: 'center' }}>{detail}</Text>}
      </View>
      {arrow('chevron', t('goals.nextWeek'), at + 1)}
    </View>
    {lines.map((line) => <View key={line.key} accessible accessibilityLabel={line.label ?? formatList([line.title, line.status ?? line.date, line.detail])} style={s.line}>
      {line.done !== undefined && <Rosette value={line.done} size={38} palette={p} />}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ color: line.status ? p.ornament : line.done === 1 ? p.mutedForeground : p.foreground, fontSize: 17.5, lineHeight: 28, fontFamily: 'ReaderNaskhBold' }}>{line.title}</Text>
        <Text numberOfLines={2} style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 21 }}>{line.status ? `${line.status} · ${line.detail}` : `${line.date} · ${line.detail}`}</Text>
      </View>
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

/** A share as whole percents: 100 only once all of it is done. */
export const wholePercent = (share: number) => share >= 1 ? 100 : Math.min(99, Math.floor(Math.max(0, share) * 100));

const s = StyleSheet.create({
  clasp: { height: 56, minWidth: 214, paddingHorizontal: 44, alignItems: 'center', justifyContent: 'center' },
  gilded: { textShadowColor: '#00000088', textShadowOffset: { width: 0, height: 1.5 }, textShadowRadius: 2 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52 },
  arrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 64, paddingVertical: 5 },
});
