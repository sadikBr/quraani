import * as Application from 'expo-application';
import { Platform } from 'react-native';

export const appVersion = () => Application.nativeApplicationVersion ?? '';
export const appBuild = () => Application.nativeBuildVersion ?? '';

/** The version, and the kind of phone, as a crash report says them. */
export function facts() {
  const base = { version: appVersion(), build: appBuild(), platform: Platform.OS as string };
  if (Platform.OS === 'android') {
    const { Manufacturer, Model, Release } = Platform.constants;
    return { ...base, os: `Android ${Release}`, device: [Manufacturer, Model].filter(Boolean).join(' ') };
  }
  return { ...base, os: `${Platform.OS} ${Platform.Version}`, device: '' };
}
