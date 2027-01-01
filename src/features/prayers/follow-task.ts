import { isRunningInExpoGo } from 'expo';
import * as TaskManager from 'expo-task-manager';
import { ALARMS_KEY, decodeAlarms } from '@/features/alarms/alarms';
import { alarmsSupported, syncAlarms } from '@/features/alarms/phone';
import { syncPlanReminders } from '@/features/plans/notifications';
import { decodePlans, PLANS_KEY } from '@/features/plans/repository';
import { contentStorage } from '@/features/quran-reader/storage/content-storage';
import { dayClock, setDayClock } from './day-clock';
import { follow, followed, livePrayers, type Seen } from './follow';
import { FOLLOW_TASK } from './location';
import { syncPrayerAlerts } from './notifications';
import { applyPrayers, decodePrayers, PRAYERS_KEY, type PrayerState } from './settings';
import { syncTimesNotification } from './times-notification';

/** One thing that fails does not keep the others from the new times. */
const attempt = async (work: () => unknown) => { try { await work(); } catch { /* Done again when the app opens. */ } };

/** Takes the position into what is saved; the settings then, if it changed them. */
async function save(seen: Seen): Promise<PrayerState | undefined> {
  const state = decodePrayers(await contentStorage.getItem(PRAYERS_KEY)), change = followed(state, seen);
  if (!change) return undefined;
  const next = applyPrayers(state, change);
  await contentStorage.setItem(PRAYERS_KEY, JSON.stringify(next));
  return next;
}

/**
 * The phone moved while nobody looks at the app: the times there, given to all that runs on them.
 * The quickest first (the widget and the notification, the alarms, the athans), for the phone
 * allows some fifteen seconds.
 */
async function moved(seen: Seen) {
  const live = livePrayers(), state = live ? follow(live, seen) : await save(seen);
  if (!state) return;
  await attempt(() => syncTimesNotification(state));
  await attempt(async () => { if (alarmsSupported) syncAlarms(decodeAlarms(await contentStorage.getItem(ALARMS_KEY)).alarms, new Date(), dayClock(state), state.takbir); });
  await attempt(() => syncPrayerAlerts(state));
  // The open app's goals hear of the new clock by themselves.
  setDayClock(state);
  if (!live) await attempt(async () => syncPlanReminders(decodePlans(await contentStorage.getItem(PLANS_KEY))));
}

if (!isRunningInExpoGo()) {
  TaskManager.defineTask<{ locations?: { coords: { latitude: number; longitude: number; accuracy: number | null }; timestamp: number }[] }>(FOLLOW_TASK, async ({ data, error }) => {
    const last = error ? undefined : data?.locations?.filter(({ coords }) => (coords.accuracy ?? 0) <= 5000).at(-1);
    if (last) await attempt(() => moved({ latitude: last.coords.latitude, longitude: last.coords.longitude, at: last.timestamp }));
  });
}
