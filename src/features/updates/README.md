# Updates

The Android app updates itself from the repository's GitHub releases (how to publish one: the root
README).

- `manifest.ts` (pure, `tests/updates.test.js`): reads `update.json`, accepts only an APK from this
  repository's releases, and tells what changed since the version running, versions skipped included.
- `provider.tsx`: asks each time the app opens, and when it comes back after six hours; downloads when
  the user says so. After an update, what changed shows once (`changes.tsx`, `WhatsNew`), not on a first installation.
- `offer.tsx`: a newer version is offered as the app opens, over the mushaf or the home screen only (never
  over a recitation, an athan or anything else begun): update now, or later (asked again after a day, or
  at once for a newer version still). Hidden while it downloads, it goes on; the next opening offers to install it.
- `installer.ts`: the APK goes to the cache as a `.part`, is checked (size and MD5), then opened with
  Android's installer. Android asks the user, and refuses an APK signed with another key.
- `updates-screen.tsx` (`/updates`, from the foot of the settings and the home screen's card).
- The text of the changes: `src/i18n/locales/ar/changelog.ts`.
