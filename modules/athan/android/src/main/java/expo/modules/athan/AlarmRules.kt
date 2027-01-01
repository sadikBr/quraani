package expo.modules.athan

import java.util.Calendar

/**
 * When an alarm rings: at a clock time (`minute` of the day) on its weekdays (0 is Sunday, as in the
 * app), or at the `times` the app worked out from the prayers, some months ahead. Kept free of
 * Android, so that it can be tested on its own.
 */
internal data class AlarmTimes(val minute: Int?, val weekdays: Set<Int>, val times: List<Long>, val repeats: Boolean) {
  /** The first time after `after`, or null when there is none left. */
  fun next(after: Long): Long? {
    if (minute != null && repeats) return atClock(minute, after)
    times.firstOrNull { it > after }?.let { return it }
    // The app was not opened for so long that its times ran out: the last one's hour, which the
    // prayer has moved little from, rather than an alarm that says nothing.
    val last = times.lastOrNull() ?: return null
    return if (repeats) atClock(Calendar.getInstance().run { timeInMillis = last; get(Calendar.HOUR_OF_DAY) * 60 + get(Calendar.MINUTE) }, maxOf(after, last)) else null
  }

  private fun atClock(minute: Int, after: Long): Long? {
    for (ahead in 0..8) {
      val day = Calendar.getInstance()
      day.timeInMillis = after
      day.add(Calendar.DAY_OF_YEAR, ahead)
      day.set(Calendar.HOUR_OF_DAY, minute / 60)
      day.set(Calendar.MINUTE, minute % 60)
      day.set(Calendar.SECOND, 0)
      day.set(Calendar.MILLISECOND, 0)
      if (day.timeInMillis > after && (day.get(Calendar.DAY_OF_WEEK) - 1) in weekdays) return day.timeInMillis
    }
    return null
  }
}

internal object AlarmRules {
  /** An alarm this late still rings (a phone restarted, or off, at that moment); later, it waits for its next time. */
  const val LATE_LIMIT_MS = 30 * 60 * 1000L
  /** Times this close to the last ring are that ring's own, moved a little when the prayer times were worked out again. */
  private const val SAME_RING_MS = 10 * 60 * 1000L

  /**
   * The next time to ring at, which may have just passed. `since`: when the alarm was last set or
   * changed, before which nothing of it is owed; `fired`: when it last rang.
   */
  fun due(times: AlarmTimes, since: Long, fired: Long, now: Long): Long? =
    times.next(maxOf(now - LATE_LIMIT_MS, since, if (fired > since) fired + SAME_RING_MS else 0L))
}
