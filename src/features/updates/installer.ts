import { Platform } from 'react-native';
import { isRunningInExpoGo } from 'expo';
import { Directory, File, Paths } from 'expo-file-system';
import * as IntentLauncher from 'expo-intent-launcher';
import { appBuild } from '@/features/crash/device';
import type { UpdateManifest } from './manifest';

/** The app updates itself from its GitHub releases: the Android app only, not Expo Go nor a development build. */
export const updatesSupported = Platform.OS === 'android' && !__DEV__ && !isRunningInExpoGo();
export const installedBuild = () => Number(appBuild()) || 0;

const folder = () => new Directory(Paths.cache, 'updates');
const apkOf = (manifest: UpdateManifest) => new File(folder(), `quraani-${manifest.build}.apk`);
/** Whole and as published. (Android itself refuses an APK not signed with the app's own key.) */
function intact(file: File, manifest: UpdateManifest) {
  try { return file.exists && file.size === manifest.size && file.info({ md5: true }).md5?.toLowerCase() === manifest.md5; } catch { return false; }
}

/** Whether the version is already downloaded; anything else kept from other versions is removed. */
export function downloaded(manifest: UpdateManifest | null): boolean {
  try {
    const dir = folder();
    if (!dir.exists) return false;
    const wanted = manifest && manifest.build > installedBuild() ? apkOf(manifest) : null;
    for (const entry of dir.list()) if (!wanted || entry.name !== wanted.name) entry.delete();
    return !!wanted && !!manifest && intact(wanted, manifest);
  } catch { return false; }
}

export class UpdateError extends Error {
  constructor(readonly issue: 'network' | 'storage' | 'damaged' | 'install') { super(issue); }
}

export async function download(manifest: UpdateManifest, onProgress: (share: number) => void, signal: AbortSignal): Promise<void> {
  const dir = folder(), part = new File(dir, `quraani-${manifest.build}.part`), file = apkOf(manifest);
  try {
    if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
    if (part.exists) part.delete();
    if (file.exists) file.delete();
    if (Paths.availableDiskSpace < manifest.size * 2) throw new UpdateError('storage');
  } catch { throw new UpdateError('storage'); }
  try {
    await File.createDownloadTask(manifest.url, part, { signal, onProgress: ({ bytesWritten }) => onProgress(Math.min(1, bytesWritten / manifest.size)) }).downloadAsync();
  } catch (error) {
    if (signal.aborted) throw error;
    throw new UpdateError('network');
  }
  if (!intact(part, manifest)) { try { part.delete(); } catch { /* Written over next time. */ } throw new UpdateError('damaged'); }
  try { part.moveSync(file); } catch { throw new UpdateError('storage'); }
}

const GRANT_READ = 1;
/** Hands the APK to Android, which asks the user to install it (and, the first time, to let the app install). */
export async function install(manifest: UpdateManifest): Promise<void> {
  try {
    await IntentLauncher.startActivityAsync('android.intent.action.VIEW', { data: apkOf(manifest).contentUri, type: 'application/vnd.android.package-archive', flags: GRANT_READ });
  } catch { throw new UpdateError('install'); }
}
