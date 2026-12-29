# Ramadan

What the app adds during the month, and only then (`ramadanDay`: the app's tabular Hijri date,
with the shift the user set in the prayer settings, so it follows the announced month).

- `ramadan-card.tsx`, on the home screen under the prayer times: the day of the month, the fast's
  two times at the user's place (it stops at Fajr and is broken at Maghrib, from the prayer times'
  own calculation), the time left to the one that comes next, and «ختمة رمضان».
- «ختمة رمضان» opens the new goal form filled in (`/plans/new?type=wird&preset=ramadan`): a daily
  wird of one juz', thirty of them. With a khatma or daily wird already under way (there is one at
  a time), the card opens that goal instead.

`ramadan.ts` is pure (`tests/ramadan.test.js`).

## The user's log

`log.ts` keeps each day's fast, wird and tarawih by calendar date (shifting the Hijri date loses nothing), and the days made up since, by Hijri year. The wird also counts from a khatma's or daily wird's goal. The home card shows from `PREPARE_DAYS` before the month, during it, and after it while days are left to make up. Synced as `ramadan:v1`.

In the gilding design the page opens with `MonthRing` (`components/gilding/pieces.tsx`): thirty rosettes round a crescent, the leather gilded over the `PREPARE_DAYS` before the month, then a rosette for each of its days as it comes. Each day of the log is a rosette too, a third of it gilded for each of the fast, the wird and tarawih.
