package expo.modules.athan

import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.os.VibrationEffect
import android.os.Vibrator
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * Rings in the foreground until it is stopped or snoozed, on the alarm stream (heard when the phone
 * is silenced, as an alarm clock is), from quiet to loud. Left unanswered, it snoozes itself a few
 * times, then gives up with a notification.
 */
class AlarmService : Service() {
  private var player: MediaPlayer? = null
  /** An AudioFocusRequest (Android 8+), kept untyped so older versions never load the class. */
  private var focus: Any? = null
  private var alarm = ""
  private var entry: AlarmEntry? = null
  private var count = 0
  private var target = 0L
  private val handler = Handler(Looper.getMainLooper())
  private val unanswered = Runnable { end(if (count < UNANSWERED_LIMIT) Answer.NONE else Answer.MISSED) }
  private var startedAt = 0L
  private val louder = object : Runnable {
    override fun run() {
      val playing = player ?: return
      val share = ((System.currentTimeMillis() - startedAt).toFloat() / RISE_MS).coerceIn(0f, 1f)
      // Under a call it stays a murmur.
      val volume = if (inCall()) QUIET else QUIET + (1 - QUIET) * share * share
      try {
        playing.setVolume(volume, volume)
      } catch (e: IllegalStateException) {
        return
      }
      handler.postDelayed(this, 500)
    }
  }

  private enum class Answer { STOP, SNOOZE, NONE, MISSED }

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    // An alarm coming while another rings takes its place.
    release()
    alarm = intent?.getStringExtra(EXTRA_ALARM) ?: "{}"
    count = intent?.getIntExtra(EXTRA_COUNT, 0) ?: 0
    target = intent?.getLongExtra(EXTRA_TARGET, 0L) ?: 0L
    val parsed = try {
      AlarmClock.parse(JSONObject(alarm))
    } catch (e: Exception) {
      null
    }
    val ringing = parsed ?: AlarmEntry("", 0L, AlarmTimes(null, emptySet(), emptyList(), false), "", "", "", 0, "phone", true, 10, "Snooze")
    entry = ringing
    // startForeground must come first: a service started for the foreground that stops without it crashes the app.
    val notification = AlarmNotifications.ringing(this, ringing, target)
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        startForeground(AlarmNotifications.RINGING_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK)
      } else {
        startForeground(AlarmNotifications.RINGING_ID, notification)
      }
    } catch (e: Exception) {
      AlarmNotifications.fallback(this, ringing)
      stopSelf()
      return START_NOT_STICKY
    }
    if (parsed == null) {
      stopSelf()
      return START_NOT_STICKY
    }
    current = this
    startedAt = System.currentTimeMillis()
    play(ringing.sound)
    // Without a sound that plays, it vibrates whatever was chosen.
    if (ringing.vibrate || player == null) vibrate()
    handler.postDelayed(unanswered, RING_MS)
    return START_NOT_STICKY
  }

  private fun inCall(): Boolean = (getSystemService(Context.AUDIO_SERVICE) as AudioManager).mode.let {
    it == AudioManager.MODE_IN_CALL || it == AudioManager.MODE_IN_COMMUNICATION
  }

  private fun play(sound: String) {
    val audio = getSystemService(Context.AUDIO_SERVICE) as AudioManager
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      // What plays makes way; whatever asks for the sound after that, the alarm goes on.
      val request = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT).setAudioAttributes(attributes()).setOnAudioFocusChangeListener {}.build()
      audio.requestAudioFocus(request)
      focus = request
    }
    val created = AlarmSound.player(this, sound) ?: return
    created.setWakeMode(applicationContext, PowerManager.PARTIAL_WAKE_LOCK)
    created.setVolume(QUIET, QUIET)
    created.setOnErrorListener { _, _, _ ->
      // The phone's sound can be a file that went missing: one of the app's then.
      if (sound != AlarmSound.SURE) {
        player?.release()
        player = null
        handler.post { play(AlarmSound.SURE) }
      }
      true
    }
    player = created
    created.start()
    handler.post(louder)
  }

  @Suppress("DEPRECATION")
  private fun vibrate() {
    val vibrator = getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator ?: return
    val pattern = longArrayOf(0, 600, 900)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      vibrator.vibrate(VibrationEffect.createWaveform(pattern, 0), attributes())
    } else {
      vibrator.vibrate(pattern, 0, attributes())
    }
  }

  private fun release() {
    handler.removeCallbacksAndMessages(null)
    AlarmSound.stop(player)
    player = null
    @Suppress("DEPRECATION")
    (getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator)?.cancel()
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      (focus as? AudioFocusRequest)?.let { (getSystemService(Context.AUDIO_SERVICE) as AudioManager).abandonAudioFocusRequest(it) }
    }
    focus = null
  }

  private fun end(answer: Answer) {
    if (current !== this) return
    current = null
    release()
    stopForeground(STOP_FOREGROUND_REMOVE)
    entry?.let {
      when (answer) {
        Answer.STOP -> {}
        Answer.MISSED -> AlarmNotifications.missed(this, it)
        else -> AlarmNotifications.snoozed(this, it, AlarmClock.snooze(this, alarm, if (answer == Answer.NONE) count + 1 else 0, target))
      }
    }
    stopSelf()
  }

  override fun onDestroy() {
    if (current === this) current = null
    release()
    (getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).cancel(AlarmNotifications.RINGING_ID)
    super.onDestroy()
  }

  companion object {
    const val ACTION_RING = "expo.modules.athan.ALARM_RING"
    const val EXTRA_ALARM = "expo.modules.athan.ALARM"
    const val EXTRA_COUNT = "expo.modules.athan.ALARM_COUNT"
    const val EXTRA_TARGET = "expo.modules.athan.ALARM_TARGET"
    /** How long it rings, and how many times it then snoozes itself before giving up. */
    private const val RING_MS = 5 * 60 * 1000L
    private const val UNANSWERED_LIMIT = 3
    /** From `QUIET` to full in this long. */
    private const val RISE_MS = 40_000L
    private const val QUIET = 0.08f

    /** The service while it rings; only the main thread changes it. */
    @Volatile
    private var current: AlarmService? = null

    val ringing: Boolean get() = current != null

    /** Stops or snoozes what rings. */
    fun answer(context: Context, snooze: Boolean) {
      val service = current
      if (service == null) {
        // Nothing rings: a button left on the screen by a process that ended.
        (context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).cancel(AlarmNotifications.RINGING_ID)
        return
      }
      service.end(if (snooze) Answer.SNOOZE else Answer.STOP)
    }

    fun attributes(): AudioAttributes = AudioAttributes.Builder()
      .setUsage(AudioAttributes.USAGE_ALARM)
      .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
      .build()

    /** «04:40», in the digits of the app's own times. */
    fun clock(at: Long): String = SimpleDateFormat("HH:mm", Locale.US).format(Date(at))
  }
}

/** The sounds an alarm can have: the phone's own (`phone`), one of those that come with the app (`alarm_<sound>`), or the takbir chosen in the prayer settings (`takbir:<id>`). */
internal object AlarmSound {
  /** What rings when the one chosen cannot be read. */
  const val SURE = "strong"
  private var trying: MediaPlayer? = null

  private fun resource(context: Context, sound: String): Int? {
    val name = if (sound.startsWith("takbir:")) "takbir_" + sound.removePrefix("takbir:") else "alarm_$sound"
    return context.resources.getIdentifier(name, "raw", context.packageName).takeIf { it != 0 }
  }

  /** A player ready to start, repeating; the surest one when what was chosen cannot be read. */
  fun player(context: Context, sound: String): MediaPlayer? {
    val uris = ArrayList<Uri>()
    resource(context, sound)?.let { uris.add(raw(context, it)) }
    if (sound == "phone") {
      listOf(RingtoneManager.getActualDefaultRingtoneUri(context, RingtoneManager.TYPE_ALARM), RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)).forEach { uri -> uri?.let { uris.add(it) } }
    }
    uris.add(raw(context, R.raw.alarm_strong))
    for (uri in uris) {
      val player = MediaPlayer()
      try {
        player.setAudioAttributes(AlarmService.attributes())
        player.setDataSource(context, uri)
        player.isLooping = true
        player.prepare()
        return player
      } catch (e: Exception) {
        player.release()
      }
    }
    return null
  }

  private fun raw(context: Context, id: Int): Uri = Uri.parse("android.resource://${context.packageName}/$id")

  fun stop(player: MediaPlayer?) {
    try {
      player?.stop()
    } catch (e: IllegalStateException) {
      // Not started yet.
    }
    player?.release()
  }

  /** Plays a sound in the app, to choose it, until `hush`. */
  fun tryOut(context: Context, sound: String) {
    hush()
    trying = player(context, sound)?.also { it.start() }
  }

  fun hush() {
    stop(trying)
    trying = null
  }
}
