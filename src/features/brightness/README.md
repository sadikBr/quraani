# Brightness of the app alone

A brightness for the app's own window, apart from the phone's (Android, by `expo-brightness`; it needs
no permission: the one Expo adds for it, to change the phone's settings, is blocked in `app.json`). Leaving the app gives the
phone its own back at once. `level.ts` is pure; `store.ts` keeps the level (`brightness:v1`, on this
phone only), lights the window as it is dragged and again on each return; `brightness-rail.tsx` is the
control, under the reader's top bar (opened from its sun) and in the appearance settings. Not shown where an app has no
brightness of its own (`brightnessSupported`).
