package expo.modules.athan

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.os.Build
import android.os.PowerManager
import org.json.JSONArray
import org.json.JSONObject

/**
 * An alarm as the app set it. `name` and `detail` are its words on the ringing screen; `until` is the
 * line that says what is left before its prayer, with {left} for the time («0:28»), which comes
 * `lead` minutes after the alarm (0: none).
 */
internal data class AlarmEntry(
  val id: String,
  val since: Long,
  val times: AlarmTimes,
  val name: String,
  val detail: String,
  val until: String,
  val lead: Int,
  val sound: String,
  val vibrate: Boolean,
  val snooze: Int,
  /** The snooze button's words: "snooze for 10 minutes", in the app's language. */
  val snoozeLabel: String,
)

/** Text the app passes in its language: `snoozed` has {time}, when it rings again; `raise` says how to stop it on its screen, and `greeting` is said once it is, in the morning. */
internal data class AlarmLabels(val channel: String, val status: String, val stop: String, val snoozed: String, val cancel: String, val missed: String, val raise: String, val greeting: String, val url: String)

/**
 * The user's alarms: keeps those the app set, and arms one exact alarm for whichever comes first,
 * as an alarm clock (`setAlarmClock`), which no battery saving holds back. Each ring, a restart, an
 * update or a change of the clock arms the next one. A snooze, or a test, waits beside them.
 */
internal object AlarmClock {
  const val ACTION_FIRE = "expo.modules.athan.ALARM_FIRE"
  const val ACTION_STOP = "expo.modules.athan.ALARM_STOP"
  const val ACTION_SNOOZE = "expo.modules.athan.ALARM_SNOOZE"
  const val ACTION_CANCEL = "expo.modules.athan.ALARM_CANCEL"
  private const val PREFS = "expo.modules.athan.alarms"
  private const val KEY_ALARMS = "alarms"
  private const val KEY_LABELS = "labels"
  private const val KEY_FIRED = "fired"
  private const val KEY_WAITING = "waiting"
  private const val TEST_ID = "test"
  private const val REQUEST_ALARM = 7320
  private const val REQUEST_SHOW = 7321
  /** Alarms due this close together ring as one. */
  private const val TOGETHER_MS = 1500L

  private fun prefs(context: Context): SharedPreferences = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

  /** Writes at once: the process may end as soon as the receiver returns. */
  private fun put(context: Context, key: String, value: String?) {
    prefs(context).edit().putString(key, value).commit()
  }

  /** `{ "labels": {...}, "alarms": [{ "id", "since", "minute"?, "weekdays", "times", "repeats", ... }] }`. */
  fun replace(context: Context, json: String) {
    val root = JSONObject(json)
    val alarms = root.getJSONArray("alarms")
    // Read every entry before saving, so a malformed list fails here and not when an alarm is due.
    val ids = (0 until alarms.length()).map { parse(alarms.getJSONObject(it)).id }
    put(context, KEY_LABELS, root.getJSONObject("labels").toString())
    put(context, KEY_ALARMS, alarms.toString())
    // One turned off or deleted does not ring again after its snooze.
    waiting(context)?.let { if (it.entry.id != TEST_ID && it.entry.id !in ids) cancelWaiting(context) }
    arm(context)
  }

  fun parse(item: JSONObject): AlarmEntry {
    val weekdays = item.optJSONArray("weekdays") ?: JSONArray()
    val times = item.optJSONArray("times") ?: JSONArray()
    return AlarmEntry(
      id = item.getString("id"),
      since = item.optLong("since", 0L),
      times = AlarmTimes(
        minute = if (item.has("minute")) item.getInt("minute") else null,
        weekdays = (0 until weekdays.length()).map { weekdays.getInt(it) }.toSet(),
        times = (0 until times.length()).map { times.getLong(it) },
        repeats = item.optBoolean("repeats", false),
      ),
      name = item.optString("name", ""),
      detail = item.optString("detail", ""),
      until = item.optString("until", ""),
      lead = item.optInt("lead", 0),
      sound = item.optString("sound", "phone"),
      vibrate = item.optBoolean("vibrate", true),
      snooze = item.optInt("snooze", 10).coerceIn(1, 60),
      snoozeLabel = item.optString("snoozeLabel", "").ifEmpty { "Snooze" },
    )
  }

  private fun alarms(context: Context): List<Pair<AlarmEntry, JSONObject>> = try {
    val list = JSONArray(prefs(context).getString(KEY_ALARMS, null) ?: "[]")
    (0 until list.length()).map { list.getJSONObject(it).let { item -> parse(item) to item } }
  } catch (e: Exception) {
    // Nothing usable saved: no alarm.
    emptyList()
  }

  fun labels(context: Context): AlarmLabels {
    val saved = try {
      JSONObject(prefs(context).getString(KEY_LABELS, null) ?: "{}")
    } catch (e: Exception) {
      JSONObject()
    }
    return AlarmLabels(
      channel = saved.optString("channel", "Alarm").ifEmpty { "Alarm" },
      status = saved.optString("status", "Snoozed alarms").ifEmpty { "Snoozed alarms" },
      stop = saved.optString("stop", "Stop").ifEmpty { "Stop" },
      snoozed = saved.optString("snoozed", "{time}"),
      cancel = saved.optString("cancel", "Cancel").ifEmpty { "Cancel" },
      missed = saved.optString("missed", ""),
      raise = saved.optString("raise", ""),
      greeting = saved.optString("greeting", ""),
      url = saved.optString("url", ""),
    )
  }

  private fun fired(context: Context): JSONObject = try {
    JSONObject(prefs(context).getString(KEY_FIRED, null) ?: "{}")
  } catch (e: Exception) {
    JSONObject()
  }

  /** What rings once more at `at`: an alarm snoozed (`count` times on its own, unanswered), or a test. `target`: its prayer's moment. */
  private class Waiting(val entry: AlarmEntry, val json: JSONObject, val at: Long, val count: Int, val target: Long)

  private fun waiting(context: Context): Waiting? = try {
    prefs(context).getString(KEY_WAITING, null)?.let { saved ->
      val item = JSONObject(saved)
      val json = item.getJSONObject("alarm")
      Waiting(parse(json), json, item.getLong("at"), item.optInt("count", 0), item.optLong("target", 0L))
    }
  } catch (e: Exception) {
    null
  }

  private fun wait(context: Context, alarm: JSONObject, at: Long, count: Int, target: Long) {
    put(context, KEY_WAITING, JSONObject().put("alarm", alarm).put("at", at).put("count", count).put("target", target).toString())
    arm(context)
  }

  /** The alarm rings again in its snooze's minutes. */
  fun snooze(context: Context, alarm: String, count: Int, target: Long): Long {
    val json = JSONObject(alarm)
    val at = System.currentTimeMillis() + parse(json).snooze * 60_000L
    wait(context, json, at, count, target)
    return at
  }

  fun cancelWaiting(context: Context) {
    put(context, KEY_WAITING, null)
    AlarmNotifications.clearStatus(context)
    arm(context)
  }

  /** An alarm by its own path in `seconds`, so the user can lock the phone and see what comes: `{ "labels": {...}, "alarm": {...} }`. */
  fun test(context: Context, json: String, seconds: Int) {
    val root = JSONObject(json)
    put(context, KEY_LABELS, root.getJSONObject("labels").toString())
    val alarm = root.getJSONObject("alarm").put("id", TEST_ID)
    val at = System.currentTimeMillis() + seconds * 1000L
    wait(context, alarm, at, 0, target(parse(alarm), at))
  }

  private fun target(entry: AlarmEntry, at: Long): Long = if (entry.lead > 0) at + entry.lead * 60_000L else 0L

  private fun due(context: Context, now: Long): List<Triple<AlarmEntry, JSONObject, Long>> {
    val fired = fired(context)
    return alarms(context).mapNotNull { (entry, json) ->
      AlarmRules.due(entry.times, entry.since, fired.optLong(entry.id, 0L), now)?.let { Triple(entry, json, it) }
    }
  }

  private fun alarmIntent(context: Context, flags: Int): PendingIntent? =
    PendingIntent.getBroadcast(context, REQUEST_ALARM, Intent(context, AlarmReceiver::class.java).setAction(ACTION_FIRE), flags or PendingIntent.FLAG_IMMUTABLE)

  /** Opens the app on the alarms: from the phone's own "next alarm", and the notifications. */
  fun openApp(context: Context): PendingIntent? = AthanTimes.openTimes(context, labels(context).url, REQUEST_SHOW)

  /** Arms the alarm for whichever comes first, in place of any armed before. */
  fun arm(context: Context) {
    val alarms = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    alarmIntent(context, PendingIntent.FLAG_NO_CREATE)?.let { alarms.cancel(it) }
    val now = System.currentTimeMillis()
    val next = (due(context, now).map { it.third } + listOfNotNull(waiting(context)?.at)).minOrNull() ?: return
    val pending = alarmIntent(context, PendingIntent.FLAG_UPDATE_CURRENT) ?: return
    val at = maxOf(next, now)
    try {
      if (AthanScheduler.canScheduleExact(context)) {
        alarms.setAlarmClock(AlarmManager.AlarmClockInfo(at, openApp(context)), pending)
        return
      }
    } catch (e: SecurityException) {
      // The exact-alarm permission was withdrawn in between.
    }
    alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending)
  }

  /** What is due now rings; then the next is armed. */
  fun fire(context: Context) {
    val now = System.currentTimeMillis()
    val due = due(context, now).filter { it.third <= now + TOGETHER_MS }.sortedBy { it.third }
    if (due.isNotEmpty()) {
      val fired = fired(context)
      // All of them, so that two alarms set for the same minute do not ring one after the other.
      due.forEach { (entry, _, at) -> fired.put(entry.id, at) }
      put(context, KEY_FIRED, fired.toString())
    }
    val waiting = waiting(context)?.takeIf { it.at <= now + TOGETHER_MS }
    if (waiting != null) put(context, KEY_WAITING, null)
    val first = due.firstOrNull()
    when {
      first != null -> ring(context, first.first, first.second, 0, target(first.first, first.third))
      // A snooze left behind by a phone that was off.
      waiting != null && now - waiting.at <= AlarmRules.LATE_LIMIT_MS -> ring(context, waiting.entry, waiting.json, waiting.count, waiting.target)
    }
    arm(context)
  }

  private fun ring(context: Context, entry: AlarmEntry, json: JSONObject, count: Int, target: Long) {
    AlarmNotifications.clearStatus(context)
    // Keeps the phone awake from the alarm until the player holds its own wake lock.
    (context.getSystemService(Context.POWER_SERVICE) as PowerManager)
      .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "quraani:alarm")
      .acquire(15_000L)
    val intent = Intent(context, AlarmService::class.java).setAction(AlarmService.ACTION_RING)
      .putExtra(AlarmService.EXTRA_ALARM, json.toString())
      .putExtra(AlarmService.EXTRA_COUNT, count)
      .putExtra(AlarmService.EXTRA_TARGET, target)
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) context.startForegroundService(intent) else context.startService(intent)
    } catch (e: Exception) {
      // Android 12+ refuses a foreground service from an inexact alarm: the phone's own alarm sound, once, on a notification.
      AlarmNotifications.fallback(context, entry)
    }
  }
}
