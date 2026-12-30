import { GildedGoal, type VolumeSurahs } from './gilded-goal';
import { Volume } from '@/components/gilding/pieces';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useReadingPreferences } from '../quran-reader/state/reading-preferences-provider';
import { t } from '@/i18n';
import { assertPlanIndex, nextPortion } from './engine';
import { usePlans } from './provider';
import type { ReadingPlan } from './types';
import { usePlanIndex } from './use-plan-index';

/** The five kinds of goal, each drawn with its own pattern and mark. */
export type GoalKind = 'khatma' | 'wird' | 'memorization' | 'revision' | 'recurring';
export function goalKind(plan: ReadingPlan): GoalKind {
  return plan.goal.type;
}

/** A goal's mark on a small arch drawn with its kind's pattern. `muted` for a goal set aside (archived). */
export function GoalMark({ kind, width = 46, muted = false }: { kind: GoalKind; width?: number; muted?: boolean }) {
  const { palette: p } = useReadingPreferences();
  return <View style={{ opacity: muted ? 0.55 : 1 }} aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><Volume kind={kind} width={Math.round(width * 1.5)} palette={p} /></View>;
}

/**
 * What a goal's card needs to start today's portion: the mushaf's index (once it has loaded and
 * matches the goal), the next portion, and the way into the reader when that portion is due.
 */
export function useGoalStart(plan: ReadingPlan, today: string) {
  const { update } = useReadingPreferences();
  const { index, error } = usePlanIndex(plan.riwayah);
  const { minute } = usePlans();
  const next = nextPortion(plan, today, minute);
  let valid = !!index;
  if (index) { try { assertPlanIndex(plan, index); } catch { valid = false; } }
  const open = () => {
    if (!index || !valid || !next?.due) return;
    const ayah = index.ayahs[next.start];
    update({ riwayah: plan.riwayah });
    router.push({ pathname: '/', params: { surah: String(ayah.surahNumber), ayah: String(ayah.ayahNumber), plan: plan.id, planCycle: String(next.cycle), planSlot: String(next.slot) } });
  };
  const start = next?.due && plan.status === 'active' && !error && !(index && !valid)
    ? { label: t('home.today.startGoal', { name: plan.name }), ready: !!index, onPress: open } : undefined;
  return { index: valid ? index : undefined, next, start };
}

/**
 * A goal on the list: its mark, its name and what kind of goal it is; how far along it is, as beads;
 * and at its foot, what is due (today's portion) or when the next one comes. The whole card opens
 * the goal; a due goal also carries the way straight into today's reading.
 */
export function GoalCardFrame({ id, name, kind, summary, status, due, done = false, portion, progress, start, accessibilityDetail = '', muted = false, surahs }: {
  id: string; name: string; kind: GoalKind; summary: string; status: string; due: boolean;
  /** Today's portion is done: the status is marked with a check. */
  done?: boolean;
  /** Today's portion, said after the status ("الصفحات ١٩٦–٢١٦"). */
  portion?: string;
  progress?: GoalProgressProps;
  /** Starts today's portion in the mushaf; `ready` is false while the mushaf's index loads. */
  start?: { label: string; ready: boolean; onPress: () => void };
  accessibilityDetail?: string; muted?: boolean;
  /** The surahs a recurring reading returns to. */
  surahs?: VolumeSurahs;
}) {
  const { palette: p } = useReadingPreferences();
  return <GildedGoal name={name} kind={kind} surahs={surahs} detail={due && portion ? portion : status} done={done} progress={progress} start={start} muted={muted} palette={p}
    label={t('plans.card.openLabel', { name, status, detail: accessibilityDetail })} hint={portion ?? summary} onPress={() => router.push({ pathname: '/plans/[id]', params: { id } })} />;
}

/**
 * How far along a goal is: beads on a thread (one a portion, or equal shares past two dozen), or
 * a `trail` of days each in its own state; a line under it says it in words, and `value` (a
 * percentage) closes the line.
 */
export interface GoalProgressProps {
  count?: number; done?: number; size?: number; max?: number; trail?: TrailState[]; label: string; value?: string;
  /** How far along it is exactly, from 0 to 1, where `done` counts whole steps. */
  share?: number;
  /** `value` is words, not a percentage: written small, as the label is. */
  quiet?: boolean;
}

/** A day on a trail: read, read in part, missed, today (waiting), or not a day of the goal. */
export type TrailState = 'done' | 'partial' | 'missed' | 'today' | 'off';


