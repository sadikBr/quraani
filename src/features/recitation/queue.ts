/** One ayah of the mushaf, in reading order. */
export interface QueueAyah { surahNumber: number; ayahNumber: number; pageNumber: number }

/**
 * Where playback is: an ayah of the mushaf (by index into the reading order), whether its
 * surah's basmala is being recited first, and how many times the ayah has been heard.
 */
export interface QueuePosition {
  index: number;
  basmala: boolean;
  /** Completed recitations of the current ayah. */
  heard: number;
  /** Building up (`QueuePlan.build`): the last ayah of the run being recited. */
  step?: number;
  /** Building up: the run just heard goes by again without a voice, for the listener to repeat it. */
  silent?: boolean;
}

/**
 * «التلقين»: the ayahs are heard in runs that grow by one: the first, then the first two, then the
 * first three… `heard` then counts the times a whole run was recited.
 */
export interface BuildUp {
  /** The first ayah. */
  start: number;
  /** The most ayahs in a run (its last ones); 0: always from the first. */
  window: number;
  /** After each run, as long a silence for the listener to repeat it. */
  pause: boolean;
}

export interface QueuePlan {
  /** Last ayah index to play (inclusive). */
  end: number;
  /** Times each ayah is recited; 0 repeats until stopped. */
  repeat: number;
  /** Whether the basmala precedes ayah 1 of this surah. */
  basmalaBefore: (surahNumber: number) => boolean;
  build?: BuildUp;
}

/** Where the run that ends at `step` begins. */
export const runStart = ({ start, window }: BuildUp, step: number) => window > 0 ? Math.max(start, step - window + 1) : start;

const runAt = (build: BuildUp, step: number, heard: number, silent: boolean): QueuePosition => ({ index: runStart(build, step), basmala: false, heard, step, silent });

function afterInRun(ayahs: readonly QueueAyah[], position: QueuePosition, plan: QueuePlan, build: BuildUp): QueuePosition | null {
  const step = position.step ?? position.index;
  if (position.basmala) return { ...position, basmala: false };
  if (position.index < step) return { ...position, index: position.index + 1 };
  if (build.pause && !position.silent) return runAt(build, step, position.heard, true);
  if (position.heard + 1 < Math.max(1, plan.repeat)) return runAt(build, step, position.heard + 1, false);
  return step + 1 > plan.end || step + 1 >= ayahs.length ? null : runAt(build, step + 1, 0, false);
}

/** Starting at an ayah: its surah's basmala comes first when the ayah opens the surah. */
export function startAt(ayahs: readonly QueueAyah[], index: number, plan: QueuePlan): QueuePosition {
  const ayah = ayahs[index];
  return { index, basmala: ayah.ayahNumber === 1 && plan.basmalaBefore(ayah.surahNumber), heard: 0, ...(plan.build ? { step: index, silent: false } : {}) };
}

/** After the current recitation ends: the basmala leads into its ayah; an ayah repeats, then moves on; null at the end. */
export function afterFinished(ayahs: readonly QueueAyah[], position: QueuePosition, plan: QueuePlan): QueuePosition | null {
  if (plan.build) return afterInRun(ayahs, position, plan, plan.build);
  if (position.basmala) return { ...position, basmala: false };
  const heard = position.heard + 1;
  if (plan.repeat === 0 || heard < plan.repeat) return { ...position, heard };
  const next = position.index + 1;
  if (next > plan.end || next >= ayahs.length) return null;
  return startAt(ayahs, next, plan);
}

/** Manual skips go straight to the ayah (no basmala) and start its repetitions over. */
export function skipTo(ayahs: readonly QueueAyah[], index: number, plan: QueuePlan): QueuePosition | null {
  if (index < 0 || index >= ayahs.length || index > plan.end) return null;
  return { index, basmala: false, heard: 0 };
}

/** Building up: straight to the run one ayah longer (or shorter); null past either end. */
export function skipRun(ayahs: readonly QueueAyah[], position: QueuePosition, delta: 1 | -1, plan: QueuePlan): QueuePosition | null {
  const step = (position.step ?? position.index) + delta;
  return !plan.build || step < plan.build.start || step > plan.end || step >= ayahs.length ? null : runAt(plan.build, step, 0, false);
}
