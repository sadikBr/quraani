# Prayer times (مواقيت الصلاة)

The five prayers and sunrise at the user's place, the next one with a countdown, and alerts at
each time: a notification, the takbir, or the whole athan. Route: `/prayers`.

The screen (`prayers-screen.tsx`) keeps to the times: the place (in the page's head,
tapped to change it), then the next prayer with a ticking countdown, in the day's arch (`DayArch`),
whose gold goes round with the day, a rosette for each of its six times, all of it gilded from Isha
to midnight.
Then any day's times: its two dates, a strip of its week (Monday to Sunday, as Morocco's calendars; the
chosen day underlined) with arrows to the previous and next week, up to 52 weeks either way, and its six
times in rows, each with its alert's bell and opening it; the next one is in gold, and on today those
past are dimmed. «اليوم» comes back to today. At the foot, the ways to the qibla (`/qibla`,
`qibla-screen.tsx`), to Ramadan when it is near, and to the prayer settings.

Everything else is in the prayer settings (`prayer-settings.tsx`), on a page of their own
(`/prayer-settings`) and in the settings' «الصلاة» tab: the alerts and the athan (with its test, and
Android's conditions while one is not met), the calculation, the prayer times notification and the
widgets. The six alerts are set
on one board: a row for each prayer, a column for each kind, a tap to choose.

The home screen shows this screen in place, without its own header, as its «الصلاة» tab.

## Times (`times.ts`, pure)

- Computed on the phone with [Adhan](https://github.com/batoulapps/adhan-js) (MIT). Nothing is
  fetched, so they work offline.
- **Methods**: `habous` by default (Morocco's Ministry of Habous and Islamic Affairs: Fajr 19°,
  Isha 17°, sunrise −3 min, Dhuhr and Maghrib +5 min), then Algeria, Tunisia, France (UOIF) and
  Adhan's built-in methods. The Habous preset also carries a few seconds per prayer so that the
  minutes round like the published tables: `tests/prayers.test.js` checks Casablanca and Oujda for
  October 2026, 371 of 372 times equal (one sunrise falls exactly on the half minute).
- **Asr**: «الجمهور» (shadow equal to the object) or «الحنفية» (twice). High latitudes use Adhan's
  recommended rule. Each prayer can be moved by up to 30 minutes, to match a mosque.
- **Days** are calendar days in the phone's time zone; times are instants shown in that zone.
- **Hijri date**: the tabular calendar (Kuwaiti algorithm), which can differ by a day from the
  announced one, so it can be shifted by up to two days.

## The place (`location.ts`, `cities.ts`)

- «استخدام موقعي» asks for the location once (`expo-location`), takes a recent
  known position or a low-accuracy fix, rounds it to about 100 m, and names it (`placeAt`) after the
  town it is in, else the rural commune around it, else «قرب …» the nearest within 150 km, else
  «موقعي الحالي». There is no reverse geocoding: the app stores the position on the phone and sends
  it nowhere. The name is worked out again each time the settings are read, so it follows the list.
- «تحديث الموقع تلقائيًا» (`follow`, off at first) has a place found by the phone change with it
  (`follow.ts`): another town from 500 m on, or 5 km within the same. With the app open, it looks each
  day and on each return (`lookAround`). With the app closed, once the user has allowed the location
  «طوال الوقت», Android wakes a task when the phone has gone 3 km (`followClosed`, `follow-task.ts`,
  by `expo-task-manager`; by the network, every 15 minutes at most, no foreground service). The task
  saves the place and gives the new times to the widget, the notification, the alarms, the athans, the
  alerts and the goals' reminders. It is registered in the app's entry, `index.js`, since the phone
  can start the app for it without any screen. Choosing a city ends the following.
- Or a city from the list: the main Moroccan cities and 60 others where Arabic speakers live
  (`CITY_DATA`; coordinates from GeoNames, CC BY 4.0; names in `prayers.cities`), then Morocco's
  other towns. The search also finds every smaller commune.
- `morocco-communes.json` is every other Moroccan commune, by its census code: names in Arabic and
  French and town population (HCP, 2024 census, CC BY 4.0), centre and extent (OpenStreetMap, ODbL
  1.0, under which this file is shared). `scripts/cities/build-communes.py` writes it, leaving out
  those in `CITY_DATA`, for which it keeps only the extent.

## Settings (`settings.ts`, key `prayers:v1`)

`normalizePrayers` checks every field of saved or changed data; a change is just the fields it
sets. Alerts are off until the user turns them on (which asks for notifications); each prayer then
has «بلا تنبيه», «إشعار», «تكبير» or «الأذان كاملًا» (sunrise only the first two), plus an
optional reminder 5–30 minutes before. The takbir's sound (`takbir`, 9) and the whole athan's voice
(`voice`, 7) are chosen apart. «أذان قصير» (`short`) saved by the first version reads as «تكبير».

## Alerts (`notifications.ts`, `athan-native.ts`)

`prayerAlerts` lists what to schedule; `syncPrayerAlerts` applies it after every change, each day
and each return to the app:

- **Notifications** (expo-notifications) for two weeks (two days on iOS, which keeps few), with ids
  starting `quranni-prayer:`. Their data records whether exact alarms were allowed; when that
  changes they are scheduled again, since Android does not upgrade alarms already set. «تكبير» uses
  a channel per takbir whose sound is that takbir (`assets/athan/takbir_<id>.ogg`, added by the
  `expo-notifications` plugin; a channel keeps the sound it was made with). The first version's
  channels (`prayer-athan-<voice>`) are deleted once their notifications are cancelled. While the
  app is open, prayer notifications keep their sound (the shared handler in
  `plans/notifications.ts`).
- **A reminder to open the app** (`alertsRenewal`) is scheduled a day before the first of these
  runs out (the notifications after two weeks, the athans after a month): in an app left closed
  the alerts would otherwise end without a word. Opening the app tops them up and moves it on.
- **The whole athan** is played by the app's own Android module (`modules/athan`), given a month
  of times. It keeps them, arms one alarm at a time (exact when allowed, re-armed after a reboot,
  an update or a clock change; an athan up to 10 minutes late still plays, and none plays twice),
  and at the time starts a foreground service that plays
  `res/raw/athan_full_<voice>.ogg` on the alarm stream, with a notification to stop it. That
  notification's full-screen intent opens `AthanActivity` over the lock screen when the phone is
  locked or its screen off (otherwise Android shows it as a heads-up notification): the prayer, the
  place and a stop button; it closes when the athan ends. Android 14+ asks the user to allow
  full-screen notifications. The athan stays silent when the phone is silenced, in «عدم الإزعاج»,
  or in a call, and shows the notification only; if Android refuses the service (an inexact alarm
  on Android 12+), the takbir notification comes instead. Without the module (Expo Go),
  «الأذان كاملًا» acts as «تكبير».
- **The recordings** (`athan-voices.ts`): `makkah` and `madinah` come with the app; the other
  voices are fetched the first time they are chosen (about 1.5 MB each, from the repository's
  `assets/athan/full/`), saved under `documents/athan/`, and found there by the module. The voice
  sheet says which are not on the phone yet, and that the Makkah athan plays until a fetch is
  done; a fetch that failed is tried again on each return to the app.
- **Test** («تجربة التنبيه», alerts on): sends the next prayer's takbir, or its whole athan, in
  10 seconds by the same path as at prayer time (an expo notification on the takbir's channel; the
  module's alarm, `AthanModule.test`), so the user can lock the phone and see the athan's screen.
  The test athan plays even when the phone is silenced, and never touches the scheduled ones.
- **Reliability** (Android app, alerts on): the settings ask for exact alarms («المنبّهات
  والتذكيرات», not granted at install on Android 14+; without them every alert can be late), for
  full-screen notifications when a whole athan is chosen, and to be exempt from battery
  optimisation.
- On iOS, which cannot play the Ogg clips, alerts are plain notifications.

## The prayer times notification (`times-notification.ts`, `AthanTimes.kt`)

«المواقيت في الإشعارات» (in the settings' «الصلاة» tab; Android app only, setting `timesNotification`) keeps
a quiet notification (channel `prayer-times`, low importance) that is always there:

- **Collapsed:** the next prayer in colour, its time, the time left, then the next two times of
  that day (or the date when none are left).
- **Expanded:** the same line, the Hijri and Gregorian date, a hairline, and the six times as a
  list: the next one in colour and bold, those past dimmed. After Isha it shows the next day,
  marked «غدًا». Tapping it opens the prayer times (`quranmobile://prayers`).

It is drawn natively with `DecoratedCustomViewStyle` and two layouts
(`modules/athan/android/src/main/res/layout/athan_times_*.xml`). Each row has its normal, next and
past versions in the layout, switched with `setViewVisibility`, so every colour comes from resources
(`values` and `values-night`) and follows the system's light or dark shade; the rest of the text
uses the system's notification text styles. The countdown is a `Chronometer` running in the
notification. Unlike the app, the layouts are not forced right to left: they follow the phone's
direction like the system's header around them (icon and arrow), so on a phone in English the next
prayer sits by the icon and the times run left to right; each line still reads as Arabic.

The app sends 30 days of times (and their date labels) after every change, each day and each return
to the app, debounced; the module keeps them, writes the clock times in the phone's zone, and
refreshes the notification at each prayer and at midnight with a non-waking alarm (exact when
allowed; it never uses the athan's "while idle" quota), on the athan's own alarm, and after a
restart, an update or a change of the clock. Without exact alarms the refresh can be up to ten
minutes late, so the countdown is hidden and the switch offers the permission. Android 14+ lets
the user swipe it away; it comes back at the next refresh. Turning it off removes it and its alarm.

## The home-screen widgets (`PrayerWidget.kt`, `WirdWidget.kt`, `res/layout/*_widget*.xml`)

Three widgets for the launcher (Android app), drawn natively in the app's green and gold (the
same in light and dark), always right to left:

- **«مواقيت الصلاة»** (four cells by two): the next prayer in gold with its time, the time left
  in a pill, the place and the date, and the day's six times in a row (the next one in a lit box,
  those past dimmed); after Isha it shows the next day. Its layout follows its height
  (`OPTION_APPWIDGET_MAX_HEIGHT`): from 180 dp (Xiaomi's launcher gives two tall rows) the next
  prayer is set large and centred to fill it (`athan_widget_tall.xml`), below that on one line
  (`athan_widget.xml`).
- **«الصلاة القادمة»** (two by two, `athan_widget_small.xml`): the next prayer, its time and the
  time left.
- **«ورد اليوم»** (two by two, `wird_widget.xml`): what is due today in the user's goals (or that
  it is done), the portion, the goal, and the run of days. The app writes every word
  (`src/features/widgets/wird-widget.tsx`, `setWirdWidget`): today's, and those of the days after
  for as long as the app is not opened again; the module shows the right ones and redraws at
  midnight.

The app gives the prayer widgets the same 30 days of times as the notification (`setWidgetTimes`,
whenever there is a place, whether or not the notification is on), and the module redraws them at
each prayer and at midnight with a non-waking alarm of its own, on the athan's alarm, and after a
restart, an update or a change of the clock. Without times (no place yet, or the app not opened
for a month) they say to open the app. A tap opens the prayer times, or the goal. «أدوات الشاشة
الرئيسية» in the prayer settings asks the launcher to add each (`pinWidget`, Android 8+); where
the launcher cannot be asked, the settings tell how to add one by hand.

## The athan's screen (`AthanActivity.kt`, `athan-screen-designer.tsx`)

When a whole athan plays on a locked phone, its notification's full-screen intent opens a screen
over the lock screen: a photo of a mosque drifting slowly (or a plain colour), darkened for the
text, rings pulsing out around the prayer and its time (or a breathing glow), «حان وقت صلاة», the
prayer's name, its time, the Hijri date and the place, and a frosted «إيقاف الأذان» button. It is
drawn natively, edge to edge, and closes when the athan ends.

«شاشة الأذان» (`/athan-screen`, from the alerts card in the settings) designs it: background (seven photos, see
`modules/athan/PHOTOS.md`, or green or navy), darkening, movement (pulse, glow, none) and the date,
with a live miniature drawn in React Native to the same proportions (keep the two in step), and a
button that opens the real screen silently (`previewScreen`; it closes when left). The look is
saved in `prayers:v1` (`screen`) and sent to the module (`setScreenStyle`), which reads it when the
screen opens. Each athan carries its screen text (`name`, `time`, `date`, `place`); athans saved
by an earlier version show their notification's text instead.

## The qibla (`qibla.ts`, `heading.ts`, `qibla-compass.tsx`, `CompassModule.kt`)

The qibla is the great circle's bearing from the prayer times' place to the Kaaba (adhan's
`Qibla`), with the distance to Makkah. Its page (`/qibla`) shows it as a compass under a mihrab:
at rest, north up and the qibla in words; with the compass on, the rose turns with the phone until
the Kaaba stands under the mihrab, which lights up (within 3°, held until 6°). It runs only while
the page is seen (the screen focused, the home tab shown, the app in front).

The heading comes, in the Android app, from the module's `CompassModule` (`QiblaCompass`):
Android's rotation vector (or the accelerometer and magnetometer), true north from the
declination at the prayer times' place, so no permission is needed, and the magnetometer's
calibration as Android reports it: when it is low, the page asks for the figure-8 movement.
Elsewhere (iOS, Expo Go) it comes from `expo-location`'s `watchHeadingAsync`, which on Android
needs the location permission and reports the accuracy of whichever sensor changed last (usually
the accelerometer, always high), so it cannot tell that the compass needs calibrating; the page
then always mentions the figure 8.

## Credits

The recordings, how they were cut and their licences are in `assets/athan/README.md`. The
settings end with a link to the app's credits page (`/credits`, `features/credits`), which lists every
recording, Adhan and GeoNames with the rest of what the app uses: title, author, source and
licence links, and the changes.

## Native module notes

`modules/athan` is a local Expo module (autolinked from `modules/`, Android only). It is built with
the app (EAS or `expo run:android`) and is absent from Expo Go. Kotlin, platform APIs only
(no AndroidX); `AthanModule.schedule(json)` replaces the list, `test(json, seconds)` arms a test,
`showTimes(json)` and `hideTimes()` drive the prayer times notification,
`stop()`, and the permission checks and settings shortcuts the screen uses. `AthanActivity` is
built in code (no layout resources) and declared with `showWhenLocked` and `turnScreenOn`.
