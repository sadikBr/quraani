package expo.modules.athan

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** An alarm's time, and the buttons of its notifications. */
class AlarmReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    when (intent.action) {
      AlarmClock.ACTION_FIRE -> AlarmClock.fire(context)
      AlarmClock.ACTION_STOP -> AlarmService.answer(context, snooze = false)
      AlarmClock.ACTION_SNOOZE -> AlarmService.answer(context, snooze = true)
      AlarmClock.ACTION_CANCEL -> AlarmClock.cancelWaiting(context)
    }
  }
}
