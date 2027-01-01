package expo.modules.athan

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.graphics.drawable.Icon
import android.media.AudioAttributes
import android.media.RingtoneManager
import android.os.Build

/** An alarm's notifications: while it rings, while it is snoozed, and when it rang unanswered. */
internal object AlarmNotifications {
  const val RINGING_ID = 7330
  private const val STATUS_ID = 7331
  private const val RINGING = "alarm-ringing"
  private const val FALLBACK = "alarm-fallback"
  private const val STATUS = "alarm-status"
  private const val REQUEST_STOP = 7332
  private const val REQUEST_SNOOZE = 7333
  private const val REQUEST_CANCEL = 7334
  private const val REQUEST_SCREEN = 7335

  private fun manager(context: Context) = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

  private fun channel(context: Context, id: String): String {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val labels = AlarmClock.labels(context)
      val status = id == STATUS
      val channel = NotificationChannel(id, if (status) labels.status else labels.channel, if (status) NotificationManager.IMPORTANCE_LOW else NotificationManager.IMPORTANCE_HIGH)
      // While it rings, the sound is the service's own.
      if (id == FALLBACK) {
        channel.setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM), AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build())
      } else {
        channel.setSound(null, null)
        channel.enableVibration(false)
      }
      channel.lockscreenVisibility = Notification.VISIBILITY_PUBLIC
      manager(context).createNotificationChannel(channel)
    }
    return id
  }

  private fun send(context: Context, action: String, request: Int): PendingIntent =
    PendingIntent.getBroadcast(context, request, Intent(context, AlarmReceiver::class.java).setAction(action), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)

  private fun button(context: Context, label: String, action: String, request: Int): Notification.Action =
    Notification.Action.Builder(Icon.createWithResource(context, AthanNotifications.smallIcon(context)), label, send(context, action, request)).build()

  private fun builder(context: Context, channel: String, title: String, body: String): Notification.Builder {
    val builder = AthanNotifications.builder(context, channel(context, channel), title, body, Notification.CATEGORY_ALARM)
    AlarmClock.openApp(context)?.let { builder.setContentIntent(it) }
    return builder
  }

  /** Opens the alarm's screen over the lock screen; swiped away, the alarm is snoozed, not stopped. */
  fun ringing(context: Context, entry: AlarmEntry, target: Long): Notification {
    val labels = AlarmClock.labels(context)
    val open = PendingIntent.getActivity(context, REQUEST_SCREEN, AlarmActivity.intent(context, entry, target, labels), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    return builder(context, RINGING, entry.name, entry.detail)
      .setOngoing(true)
      .setDeleteIntent(send(context, AlarmClock.ACTION_SNOOZE, REQUEST_SNOOZE))
      .addAction(button(context, entry.snoozeLabel, AlarmClock.ACTION_SNOOZE, REQUEST_SNOOZE))
      .addAction(button(context, labels.stop, AlarmClock.ACTION_STOP, REQUEST_STOP))
      .setContentIntent(open)
      .setFullScreenIntent(open, true)
      .build()
  }

  private fun show(context: Context, notification: Notification) {
    try {
      manager(context).notify(STATUS_ID, notification)
    } catch (e: SecurityException) {
      // Notifications are not allowed: nothing to show.
    }
  }

  fun snoozed(context: Context, entry: AlarmEntry, at: Long) {
    val labels = AlarmClock.labels(context)
    show(context, builder(context, STATUS, entry.name, labels.snoozed.replace("{time}", AlarmService.clock(at)))
      .setOngoing(true)
      .addAction(button(context, labels.cancel, AlarmClock.ACTION_CANCEL, REQUEST_CANCEL))
      .build())
  }

  fun missed(context: Context, entry: AlarmEntry) {
    show(context, builder(context, STATUS, entry.name, AlarmClock.labels(context).missed).setAutoCancel(true).build())
  }

  fun fallback(context: Context, entry: AlarmEntry) {
    show(context, builder(context, FALLBACK, entry.name, entry.detail).setAutoCancel(true).build())
  }

  fun clearStatus(context: Context) = manager(context).cancel(STATUS_ID)
}
