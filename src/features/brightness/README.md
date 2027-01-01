# Brightness of the app alone

A brightness for the app's own window, apart from the phone's (Android, by `expo-brightness`; it needs
no permission: the one Expo adds for it, to change the phone's settings, is blocked in `app.json`). Leaving the app gives the
phone its own back at once. `level.ts` is pure; `store.ts` keeps the level (`brightness:v1`, on this
phone only), lights the window as it is dragged and again on each return; `brightness-column.tsx` is the
control among the reader's tools (`reader-tools.tsx`), upright; `brightness-rail.tsx` the one in the
appearance settings. Until it is first set the app is as bright as the phone. Not shown where an app
has no brightness of its own (`brightnessSupported`).
