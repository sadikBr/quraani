# Voluntary fasting (صيام التطوع)

The days it is recommended to fast, the days fasted, and the days of Ramadan to make up.

- `days.ts` (pure): which fasts fall on a day, by the app's tabular Hijri date with the user's shift.
  Never on the two Eids, the three days after al-Adha, or in Ramadan (which has its own log). The six
  of Shawwal are told of on the 2nd to the 7th, though any days of the month will do.
- `log.ts` (pure): what the user chose, the reminder, the days marked (`own`, or `made` for a day of
  Ramadan made up, with its year). Kept and synced as `fasting:v1`; two phones' copies
  keep the latest of each part. What is owed is never asked for: it is the days Ramadan's own log
  (`ramadan/log.ts`) says were missed, less those made up; a new one goes to the oldest Ramadan owed.
  The calendar shows and changes the days of a past Ramadan in that same log.
- Reminders: the evening before, at most `REMINDER_LIMIT` at a time within a year, so that a fast that
  comes once a year is scheduled too.
- `fasting-rows.tsx`: the line on «الصلاة», and the one on «اليوم», only for days the user chose
  (from five in the afternoon, tomorrow's).

Tested in `tests/fasting.test.js`.
