import { PLAN_REMINDER_LIMIT } from '@/features/plans/reminder-schedule';

/** The one reminder this feature schedules. */
export const RENEWAL_ID = 'quranni-renewal';
const DAY = 24 * 60 * 60_000;
/** A goal whose last scheduled reminder comes sooner than this simply ends then: its reminders don't run out. */
const PLANS_HORIZON = 22 * DAY;

/**
 * Reminders are scheduled some days ahead and topped up whenever the app opens; in an app left
 * closed they would end without a word. This is when to ask the user to open it: a day before the
 * first kind of reminder runs out. Undefined when none does, or when the prayer alerts' own
 * reminder to open the app (`prayers`) comes by then: opening it tops up everything.
 */
export function remindersRenewal({ plans, adhkar, tajweed = [], halaqat, prayers }: { plans: readonly Date[]; adhkar: readonly Date[]; tajweed?: readonly Date[]; halaqat: readonly Date[]; prayers?: Date }, now: Date): Date | undefined {
  const last = (dates: readonly Date[]) => Math.max(...dates.map((d) => d.getTime()));
  const ends: number[] = [];
  // The adhkar, the lessons and the halaqat go on for as long as they are on.
  if (adhkar.length) ends.push(last(adhkar));
  if (tajweed.length) ends.push(last(tajweed));
  if (halaqat.length) ends.push(last(halaqat));
  if (plans.length && (plans.length >= PLAN_REMINDER_LIMIT || last(plans) - now.getTime() > PLANS_HORIZON)) ends.push(last(plans));
  if (!ends.length) return undefined;
  const at = Math.min(...ends) - DAY;
  if (at <= now.getTime() || (prayers && prayers.getTime() <= at + DAY)) return undefined;
  return new Date(at);
}
