# Alarms

«المنبّه» (`/alarms`, opened from the prayers' page): the user's own alarms, which ring as an alarm
clock does. Each is either with a prayer, so many minutes before or after it (30 minutes before
Fajr), and then follows its time every day; or at an hour. Android app only (`alarmsSupported`).

- `alarms.ts`: an alarm, when it rings next, what the phone is given. `weekdays` are those of its
  prayer; without any it rings once, on `day`, and is then off. `since` is when it was last set:
  nothing before that is owed, so an alarm set just after today's time waits for tomorrow's.
- `labels.ts`: what it says of itself. `form-state.ts`: what a new one begins from.
- `provider.tsx`: kept under `alarms:v1` on this phone alone, neither synced nor in the backup
  (another phone would ring too). The phone is given them again on each change of theirs or of the
  prayer times, each day and on each return to the app; never after a failed read.
  `AlarmRingingObserver` brings whoever opens the app while one rings to the page that stops it.
- `phone.ts`: their times and words for the module.

## On the phone (`modules/athan`, `Alarm*.kt`)

- `AlarmRules`: an hour is worked out on the phone; an alarm with a prayer comes with 90 days of
  times, and goes on by the last one's hour if the app is not opened for longer, rather than stay
  silent. A late alarm (the phone was off) still rings within half an hour.
- `AlarmClock`: one exact alarm for whichever is first, by `setAlarmClock`, which battery saving
  does not hold back and the phone shows as its next alarm. `USE_EXACT_ALARM` gives exact alarms
  without asking from Android 13. Armed again after each ring, a restart, an update or a change of
  the clock. A snooze and a test wait beside the alarms.
- `AlarmService`: rings on the alarm stream (heard on silent), from quiet to full in 40 seconds,
  until answered. After 5 minutes it snoozes itself, three times at most, then leaves a notification.
  The athan does not speak while it rings, and it takes the athan's place.
- `AlarmActivity`: its screen over the lock screen: the time, its name, what is left before the
  prayer. Pulling the sun up stops the alarm (a screen reader's double tap does too, and so does the
  notification's button); under it, snooze. Swiping the notification away snoozes.
- `AlarmScene`: what it is drawn on, a town by the sea from the night to the morning, out of numbers
  alone. It uses only `android.graphics`, so it can be run, and looked at, without a phone.
- Sounds: the phone's alarm sound, `alarm_tone.ogg` (made for the app: plain tones), the takbir
  chosen in the prayer settings. Whatever cannot be read gives way to the tone.
