# Brightness of the app alone

How dark the app is, apart from the phone's brightness, which it neither reads nor changes: a black
shade over everything, clear at first (the rail full), and 80% black at the foot of the rail, so that
the page is never lost (`level.ts`, pure). `store.ts` keeps the level (`shade:v1`, on this phone only);
the splash screen waits for it, or the app would open bright in the dark.

`shade.tsx` has the shade twice, to the same effect. `Shade` is a layer over the app's own window, last
in the root layout, which lets every touch through. A sheet or a dialog stands in another window, over
that layer: `Shaded` darkens what is drawn there, by a `brightness` filter and not a second layer, as
the page seen behind the sheet would be darkened twice. Every sheet has it by taking its `Modal` from
`components/app-modal.tsx`; lint refuses React Native's own. The athan and alarm screens are apart from
the app and keep the phone's brightness, and so do the signs in Android's status bar.

`brightness-column.tsx` is the control among the reader's tools (`reader-tools.tsx`), upright;
`brightness-rail.tsx` the one in the appearance settings.
