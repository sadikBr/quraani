import type { Riwayah } from '../quran-reader/riwayat';
import type { PrayerId } from '../prayers/times';

export type PlanUnit = 'pages' | 'hizbs' | 'juzs';
export type SequentialGoal = { type: 'khatma'; weeks: number } | { type: 'wird'; amount: number };
export type PlanGoal = SequentialGoal | { type: 'recurring'; surahs: number[] } | { type: 'memorization'; weeklyQuarters: number } | { type: 'revision'; dailyQuarters: number };
export type PlanStart = { kind: 'page' | 'surah' | 'hizb'; number: number };
export type PlanStatus = 'active' | 'paused' | 'completed' | 'archived';
export interface PlanSession { date: string; start: number; end: number }
export interface PlanProgress { date: string; from: number; to: number }
export interface PlanCycle {
  number: number;
  start: number;
  cursor: number;
  sessions: PlanSession[];
  availableDate: string;
  completedOn?: string;
  progress: PlanProgress[];
  /** How long `progress` was after an undo: the entry now last is not undone in turn. */
  undoneAt?: number;
}
interface PlanBase {
  id: string;
  name: string;
  riwayah: Riwayah;
  startDate: string;
  status: PlanStatus;
  pausedOn?: string;
  /** The times it was paused, from the day of each to the day it went on: none of their days was missed. */
  pauses?: { from: string; to: string }[];
  /** Local calendar date; archived goals expire after 14 days. */
  archivedOn?: string;
  /** Local calendar weekdays: Sunday = 0. */
  weekdays: number[];
  /** `atStart` (a recurring reading with a window): when the window opens, whatever the hour. */
  reminder: { enabled: boolean; hour: number; minute: number; atStart?: boolean;
    /** A khatma or a daily wird: this many minutes after each of the five prayers, in place of the hour. */
    afterPrayers?: number;
    /** A second one, this many minutes before the goal's time ends (its window, or the day), if the day's portion is not done; independent of `enabled`. */
    beforeEnd?: number };
  corpus: string;
  totalAyahs: number;
}
export interface SequentialPlan extends PlanBase {
  goal: SequentialGoal;
  unit: PlanUnit;
  repeat: boolean;
  cycle: PlanCycle;
  history: { number: number; startedOn: string; completedOn: string; ayahs: number }[];
}
export interface RecurringRange { surah: number; start: number; end: number }
export interface RecurringOccurrence {
  date: string;
  /** Exact edition ordinals, bound to the selected surah within this occurrence. */
  progress: { range: number; from: number; to: number }[];
  /** How long `progress` was after an undo: the entry now last is not undone in turn. */
  undoneAt?: number;
}
/**
 * The part of the day a recurring reading is open in, in minutes of the day. One that ends at or
 * before its start runs into the next day: its reading belongs to the day it opens on, or with `eve`
 * to the day it ends on (the night of Friday and its day).
 */
export interface ReadingWindow {
  from: number; to: number;
  /** An end that is a prayer follows its time each day; `from` or `to` is then only the time it had when chosen, for a phone without a place for the prayer times. */
  fromPrayer?: PrayerId; toPrayer?: PrayerId;
  eve?: boolean;
}
export interface RecurringPlan extends PlanBase {
  goal: { type: 'recurring'; surahs: number[] };
  ranges: RecurringRange[];
  /** Unset: open all day. */
  window?: ReadingWindow;
  occurrences: RecurringOccurrence[];
}
export interface AyahSpan { start: number; end: number }
export interface MemorizationRecord {
  riwayah: Riwayah;
  corpus: string;
  totalAyahs: number;
  ranges: AyahSpan[];
  /**
   * The recitations passed in halaqat the user is a member of that came into this record, each
   * once (a portion taken out afterwards stays out): kept with the record, so they travel with it
   * from one phone to another.
   */
  fromHalaqat?: string[];
}
export interface MemorizationSession { date: string; ranges: AyahSpan[] }
export interface MemorizationPlan extends PlanBase {
  goal: { type: 'memorization'; weeklyQuarters: number };
  /** A snapshot of the durable memorization record for this edition. */
  memorized: AyahSpan[];
  initialRecord: AyahSpan[];
  sessions: MemorizationSession[];
  revision: number;
  progress: { date: string; from: number; to: number; finished: boolean }[];
  /** Manual corrections/rescheduling invalidate undo of older progress. */
  undoable: boolean;
  undoSession?: MemorizationSession;
}
export interface MemorizationDraft {
  name: string;
  riwayah: Riwayah;
  weeklyQuarters: number;
  weekdays: number[];
  startDate: string;
  memorized: AyahSpan[];
  initialRecord?: AyahSpan[];
  reminder: ReadingPlan['reminder'];
}
/** One finished day of revision: the memorized ayahs between from and to. */
export interface RevisionLog { date: string; from: number; to: number; pass: number }
/** State before the last recorded progress, for a same-day undo. */
export interface RevisionUndo { date: string; portionStart: number; cursor: number; pass: number; availableDate: string; logLength: number }
/**
 * Revision walks through everything memorized in mushaf order, one portion per
 * selected day, and starts again from the beginning after the last memorized
 * ayah. `memorized` mirrors the edition's memorization record (the repository
 * keeps it in sync); `quarters` are the edition's quarter boundaries, so the
 * daily amount is measured without loading the mushaf.
 */
export interface RevisionPlan extends PlanBase {
  goal: { type: 'revision'; dailyQuarters: number };
  memorized: AyahSpan[];
  quarters: number[];
  /** 1-based pass through the memorized material. */
  pass: number;
  /** Ordinal where the current portion begins. */
  portionStart: number;
  /** First ordinal of the current portion not yet revised. */
  cursor: number;
  /** A finished portion makes the next one available from the following day. */
  availableDate: string;
  /** Bumps on every change so a stale tap cannot record a different portion. */
  revision: number;
  log: RevisionLog[];
  undo?: RevisionUndo;
  /** False: only the turn through what is memorized. Otherwise missed places come back sooner (`mistakes.ts`). */
  followMistakes?: false;
  /** The missed places revised, by surah and ayah («2:255»). */
  reviews?: Record<string, MistakeReview>;
}
/** A missed place revised: for the mistake of which day, when last (and the time before, to take it back), and how many times. */
export interface MistakeReview { of: string; on: string; before?: string; times: number }
export interface RevisionDraft {
  name: string;
  riwayah: Riwayah;
  dailyQuarters: number;
  weekdays: number[];
  startDate: string;
  memorized: AyahSpan[];
  reminder: ReadingPlan['reminder'];
}
export type ReadingPlan = SequentialPlan | RecurringPlan | MemorizationPlan | RevisionPlan;
export function isRecurringPlan(plan: ReadingPlan): plan is RecurringPlan { return plan.goal.type === 'recurring'; }
export function isMemorizationPlan(plan: ReadingPlan): plan is MemorizationPlan { return plan.goal.type === 'memorization'; }
export function isRevisionPlan(plan: ReadingPlan): plan is RevisionPlan { return plan.goal.type === 'revision'; }
export function isSequentialPlan(plan: ReadingPlan): plan is SequentialPlan { return plan.goal.type === 'khatma' || plan.goal.type === 'wird'; }
export interface PlanDraft {
  name: string;
  riwayah: Riwayah;
  goal: SequentialGoal;
  unit: PlanUnit;
  startDate: string;
  start: PlanStart;
  repeat: boolean;
  reminder: ReadingPlan['reminder'];
}
export interface RecurringDraft {
  name: string;
  riwayah: Riwayah;
  surahs: number[];
  weekdays: number[];
  startDate: string;
  window?: ReadingWindow;
  reminder: ReadingPlan['reminder'];
}
