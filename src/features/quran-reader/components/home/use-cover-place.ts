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

/** The khatma or the daily wird the place is in, and what today asks of it: the home screen says it here, and nowhere else. */
export interface CoverGoal { plan: SequentialPlan; /** How far along it is, 0 to 1; null until known. */ share: number | null; /** Today's part, in words. */ today: string; done: boolean }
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
function todayOf(goal: SequentialPlan, index: PlanIndex, today: string, minute: number): { today: string; done: boolean } {
  if (goal.status === 'paused') return { today: t('home.reading.paused'), done: false };
  const next = nextPortion(goal, today, minute);
  if (next?.due) {
    const from = index.ayahs[next.start], to = index.ayahs[next.end - 1];
    const words = { amount: unitAmount('pages', to.pageNumber - from.pageNumber + 1), surah: index.surahNames[to.surahNumber], ayah: to.ayahNumber };
    return { today: next.date < today ? t('home.reading.overdue', words) : next.start > goal.cycle.sessions[next.slot].start ? t('home.reading.rest', words) : t('home.reading.today', words), done: false };
  }
  if (goalsOverview([goal], today, minute).completedToday) return { today: t('home.today.completed'), done: true };
  return { today: next ? t('home.reading.next', { date: shortDate(next.date) }) : '', done: false };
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
      gilded: goalShare(goal, index), goal: { plan: goal, share: goalShare(goal, index), ...todayOf(goal, index, today, minute) },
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
    ...(goal && finding ? { goal: { plan: goal, share: null, today: '', done: false } } : {}),
    name: finding || !left ? undefined : content?.data.quran.surahs.find((x) => x.number === left.surah)?.name,
    // The reader is under this page, as it was left.
    open: () => router.dismissTo('/'),
  };
}
