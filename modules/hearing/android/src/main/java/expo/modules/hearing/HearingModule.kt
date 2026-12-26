package expo.modules.hearing

import android.Manifest
import android.annotation.SuppressLint
import android.content.pm.PackageManager
import android.media.AudioFormat
import android.media.AudioRecord
import android.media.MediaRecorder
import android.os.SystemClock
import com.k2fsa.sherpa.onnx.OfflineModelConfig
import com.k2fsa.sherpa.onnx.OfflineRecognizer
import com.k2fsa.sherpa.onnx.OfflineRecognizerConfig
import com.k2fsa.sherpa.onnx.OfflineZipformerCtcModelConfig
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.DataInputStream
import java.io.File
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicBoolean

private const val HEARD_EVENT = "onHeard"
private const val LEVEL_EVENT = "onLevel"
private const val PROBLEM_EVENT = "onProblem"
/** How often the stretch still being recited is read, to show the words as they come. */
private const val PREVIEW_MS = 1200L

class HearingException(code: String, message: String) : CodedException(code, message, null)

/**
 * Listens to a recitation on the phone itself: the microphone, cut at the reciter's pauses
 * (`Cutter`), read by the speech model the app downloaded. Nothing is recorded to a file or sent
 * anywhere; the audio is let go as soon as it is read. One listening at a time; it stops when the
 * app is left.
 */
class HearingModule : Module() {
  /** One listening, from start to stop: what comes late from an earlier one is dropped. */
  private class Listening { val on = AtomicBoolean(true) }

  private val reader = Executors.newSingleThreadExecutor()
  private var recognizer: OfflineRecognizer? = null
  private var loaded: String? = null
  @Volatile private var current: Listening? = null

  override fun definition() = ModuleDefinition {
    Name("Hearing")

    Events(HEARD_EVENT, LEVEL_EVENT, PROBLEM_EVENT)

    /** Makes the model ready (a moment, the first time). `folder`: where its two files are. */
    AsyncFunction("load") { folder: String ->
      reader.submit { load(folder.removePrefix("file://").trimEnd('/')) }.get()
    }

    /** Starts listening; the words come in `onHeard`, a stretch at a time (`final`) and as it goes. */
    AsyncFunction("start") { start() }

    /** Stops listening; done once what was still being heard has been read (and sent). */
    AsyncFunction("stop") {
      current?.on?.set(false)
      // The capture thread hands over what it held before the reader reaches this.
      capture?.join(1500)
      reader.submit {}.get()
      current = null
    }

    /** Stops at once, whatever was still to be read left aside. */
    Function("cancel") { cancel() }

    /** Lets go of the model. */
    AsyncFunction("unload") {
      cancel()
      reader.submit { recognizer?.release(); recognizer = null; loaded = null }.get()
    }

    OnActivityEntersBackground {
      if (current != null) { cancel(); sendEvent(PROBLEM_EVENT, mapOf("problem" to "left")) }
    }

    OnDestroy {
      cancel()
      reader.execute { recognizer?.release(); recognizer = null }
      reader.shutdown()
    }
  }

  @Volatile private var capture: Thread? = null

  private fun cancel() {
    current?.on?.set(false)
    current = null
  }

  private fun load(folder: String) {
    if (loaded == folder && recognizer != null) return
    recognizer?.release()
    recognizer = null
    recognizer = OfflineRecognizer(
      null,
      OfflineRecognizerConfig(
        modelConfig = OfflineModelConfig(
          zipformerCtc = OfflineZipformerCtcModelConfig(model = "$folder/model.int8.onnx"),
          tokens = "$folder/tokens.txt",
          numThreads = 2,
        ),
      ),
    )
    loaded = folder
  }

  private fun read(samples: FloatArray): String {
    val engine = recognizer ?: return ""
    val stream = engine.createStream()
    return try {
      stream.acceptWaveform(samples, Cutter.RATE)
      engine.decode(stream)
      engine.getResult(stream).text.trim()
    } finally {
      stream.release()
    }
  }

  @SuppressLint("MissingPermission") // Checked first.
  private fun start() {
    val context = appContext.reactContext ?: throw HearingException("ERR_HEARING", "No context")
    if (context.checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) throw HearingException("ERR_PERMISSION", "The microphone is not allowed")
    if (recognizer == null) throw HearingException("ERR_MODEL", "The model is not ready")
    cancel()
    val least = AudioRecord.getMinBufferSize(Cutter.RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT)
    val microphone = AudioRecord(MediaRecorder.AudioSource.VOICE_RECOGNITION, Cutter.RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, maxOf(least, Cutter.FRAME * 8))
    if (microphone.state != AudioRecord.STATE_INITIALIZED) { microphone.release(); throw HearingException("ERR_MICROPHONE", "The microphone could not be opened") }
    try {
      microphone.startRecording()
      if (microphone.recordingState != AudioRecord.RECORDSTATE_RECORDING) throw IllegalStateException("not recording")
    } catch (error: Exception) { microphone.release(); throw HearingException("ERR_MICROPHONE", "The microphone is in use") }
    val listening = Listening()
    current = listening
    capture = Thread({ listen(listening, microphone) }, "hearing").apply { priority = Thread.MAX_PRIORITY; start() }
  }

  /**
   * A recording to hear in place of the microphone: raw 16 kHz samples that tools/voice-check/emulator.py
   * leaves beside the model (the app's own folder, which nothing else can write to).
   */
  private fun rehearsal(): DataInputStream? = File("${loaded}/rehearsal.pcm").takeIf { it.exists() }?.let { DataInputStream(it.inputStream().buffered()) }

  private fun listen(listening: Listening, microphone: AudioRecord) {
    val cutter = Cutter()
    val raw = ShortArray(Cutter.FRAME)
    val recording = rehearsal()
    val previewing = AtomicBoolean(false)
    var previewed = SystemClock.elapsedRealtime()
    val hear = { samples: FloatArray, final: Boolean ->
      reader.execute {
        // A preview that comes after its stretch was finished, or after a cancel, says nothing.
        if (current === listening) {
          val text = try { read(samples) } catch (error: Exception) { "" }
          if (current === listening) sendEvent(HEARD_EVENT, mapOf("text" to text, "final" to final))
        }
        if (!final) previewing.set(false)
      }
    }
    try {
      while (listening.on.get()) {
        var filled = 0
        while (filled < raw.size) {
          val got = microphone.read(raw, filled, raw.size - filled)
          if (got <= 0) {
            if (current === listening) { cancel(); sendEvent(PROBLEM_EVENT, mapOf("problem" to "microphone")) }
            return
          }
          filled += got
        }
        if (recording != null) for (i in raw.indices) raw[i] = if (recording.available() >= 2) java.lang.Short.reverseBytes(recording.readShort()) else 0
        val stretch = cutter.push(FloatArray(raw.size) { raw[it] / 32768f })
        if (current === listening) sendEvent(LEVEL_EVENT, mapOf("level" to cutter.level))
        val now = SystemClock.elapsedRealtime()
        if (stretch != null) { hear(stretch, true); previewed = now }
        else if (now - previewed >= PREVIEW_MS && previewing.compareAndSet(false, true)) {
          previewed = now
          val held = cutter.held(10)
          if (held != null) hear(held, false) else previewing.set(false)
        }
      }
      cutter.held()?.let { hear(it, true) }
    } finally {
      recording?.close()
      try { microphone.stop() } catch (_: IllegalStateException) { }
      microphone.release()
    }
  }
}
