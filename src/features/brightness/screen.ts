import { Platform } from 'react-native';
import { getSystemBrightnessAsync, restoreSystemBrightnessAsync, setBrightnessAsync } from 'expo-brightness';

/** Only Android gives an app's own window a brightness; an iPhone has one for everything. */
export const brightnessSupported = Platform.OS === 'android';
/** Lights the app's window so, or as the phone (null). It takes no permission, and nothing outside the app changes. */
export const lightScreen = (screen: number | null) => screen === null ? restoreSystemBrightnessAsync() : setBrightnessAsync(screen);
/** The phone's own brightness, as near as Android tells it. */
export const phoneBrightness = () => getSystemBrightnessAsync();
