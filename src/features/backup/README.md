# Copies of the user's progress

For whoever has no account: a copy of their data in a folder of the phone, outside the app, made by
itself. Android only. `/backup`, from the account's page and the settings' «دون اتصال» tab; from the
welcome, to put a copy back on a new installation.

- **Turned on once** (`turnOn`): Android's folder picker (`Directory.pickDirectoryAsync`) opens on
  «Documents»; the leave to write there lasts until the app is removed, and the files stay after it.
  A new installation asks for the folder again. The home screen offers it once to someone signed out
  with three days of progress (`BackupCard`).
- **When** (`observer.tsx`): 20 seconds after the app opens, a minute after the last change, and when
  the app is left; each time only if something changed. There is no work in the background: nothing
  changes while the app is closed.
- **What** (`format.ts`): the datasets registered for the account's sync (`account/registry.ts`) and
  the halaqat, as one JSON file, not encrypted. Not the prayer settings (the phone's location), nor
  the session. Nothing is copied before all of it is read, nor from a phone with no progress yet.
- **Which are kept**: `quraani-2026-12-28-210733.json`; the last of each of seven days, and of each
  of three months. A copy is read back before older ones are removed; other files are not touched.
- **Failing** (the folder gone, no room): shown where the copies are, and on the home screen after a day.
- **Putting one back** (`restore`): all of it is read with each store's own decoder first, so one from
  a newer version changes nothing; what the phone had is kept inside the app, to undo it. An empty
  part of a copy never replaces something. Signed in, a halaqa already on the phone stays as it is.

The copies survive the app's removal, not the phone's loss: «إرسال نسخة» sends one elsewhere.
