import { router } from 'expo-router';
import { goalShare, goalsOverview, wholeReadingPlace } from '@/features/plans/overview';
import { nextPortion, unitAmount, type PlanIndex } from '@/features/plans/engine';
import { currentGoal } from '@/features/plans/goal-limit';
import { usePlans } from '@/features/plans/provider';
import { shortDate } from '@/features/plans/presentation';
import type { SequentialPlan } from '@/features/plans/types';
import { usePlanIndex } from '@/features/plans/use-plan-index';
import { t } from '@/i18n';
import { useReaderContent } from '../../hooks/use-reader-content';
import { placeOf, useReadingPlace, type ReadingPlace } from '../../hooks/use-reading-place';
import { useReadingPreferences } from '../../state/reading-preferences-provider';

export interface WayEnd { surah: number; name: string; ayah: number }
/** Today's part, from its first ayah to its last, and how much of it is read, 0 to 1. */
export interface Way { from: WayEnd; to: WayEnd; read: number }
/** The khatma or the daily wird the place is in, and what today asks of it: the home screen says it here, and nowhere else. */
export interface CoverGoal { plan: SequentialPlan; /** How far along it is, 0 to 1; null until known. */ share: number | null; /** What today asks: a title and a line, and for a part to read, the way it goes. */ today: { title: string; detail: string; done?: boolean; way?: Way } | null }
export interface CoverPlace {
  place: ReadingPlace | null;
  /** False while it is being found: nothing is said of it yet. */
  known: boolean;
  /** The surah's name. */
  name?: string;
  /** How much of the cover is gilded: how far along the goal is, or the place is in the mushaf. */
  gilded: number;
  goal?: CoverGoal;
  open: () => void;
}

/** What today asks of the goal: its part and where it ends, that it is done, or when the next one comes. */
export function todayOf(goal: SequentialPlan, index: PlanIndex, today: string, minute: number): CoverGoal['today'] {
  if (goal.status === 'paused') return { title: t('home.reading.today.paused'), detail: t('home.reading.today.pausedDetail') };
  const next = nextPortion(goal, today, minute);
  if (next?.due) {
    const { start } = goal.cycle.sessions[next.slot], read = (next.start - start) / (next.end - start);
    const end = (i: number): WayEnd => ({ surah: index.ayahs[i].surahNumber, name: index.surahNames[index.ayahs[i].surahNumber], ayah: index.ayahs[i].ayahNumber });
    const amount = unitAmount('pages', index.ayahs[next.end - 1].pageNumber - index.ayahs[next.start].pageNumber + 1);
    return { title: t(next.date < today ? 'home.reading.today.overdue' : 'home.reading.today.due'), detail: read > 0 ? t('home.reading.today.left', { amount }) : amount, way: { from: end(start), to: end(next.end - 1), read } };
  }
  if (goalsOverview([goal], today, minute).completedToday) return { title: t('home.reading.today.done'), detail: t('home.reading.today.doneDetail'), done: true };
  return next ? { title: t('home.reading.today.next'), detail: shortDate(next.date) } : null;
}

/**
 * One's place in the mushaf, as the home screen shows it: where the khatma or the daily wird has
 * come to. It moves when reading is recorded in that goal, and by nothing else (a search, a saved
 * ayah, a memorization or revision goal). Without such a goal it is where the mushaf was left.
 */
export function useCoverPlace(): CoverPlace {
  const { preferences, update } = useReadingPreferences();
  const { plans, ready, error: plansError, today, minute } = usePlans();
  const { content } = useReaderContent();
  const left = useReadingPlace(content?.data);
  const goal = currentGoal(plans);
  const { index, error } = usePlanIndex(goal?.riwayah ?? preferences.riwayah);
  const at = goal && index ? wholeReadingPlace(plans, index) : null;
  if (goal && index && at !== null) {
    const next = nextPortion(goal, today, minute), ayah = index.ayahs[at];
    const reference = { surah: String(ayah.surahNumber), ayah: String(ayah.ayahNumber) };
    return {
      place: placeOf(ayah), known: true, name: index.surahNames[ayah.surahNumber],
      gilded: goalShare(goal, index), goal: { plan: goal, share: goalShare(goal, index), today: todayOf(goal, index, today, minute) },
      open: () => {
        update({ riwayah: goal.riwayah });
        // Today's portion, to be recorded; once it is done (or the goal is paused), the mushaf at that place.
        if (next?.due) router.push({ pathname: '/', params: { ...reference, plan: goal.id, planCycle: String(next.cycle), planSlot: String(next.slot) } });
        else router.dismissTo({ pathname: '/', params: reference });
      },
    };
  }
  const finding = !plansError && (!ready || (!!goal && !index && !error));
  return {
    place: finding ? null : left, known: !finding, gilded: finding || !left ? 0 : left.page / (content?.data.pages.at(-1)?.number ?? 604),
    ...(goal && finding ? { goal: { plan: goal, share: null, today: null } } : {}),
    name: finding || !left ? undefined : content?.data.quran.surahs.find((x) => x.number === left.surah)?.name,
    // The reader is under this page, as it was left.
    open: () => router.dismissTo('/'),
  };
}
