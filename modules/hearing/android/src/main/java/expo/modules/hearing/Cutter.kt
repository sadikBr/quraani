package expo.modules.hearing

import kotlin.math.sqrt

/**
 * Cuts the recitation where the reciter pauses: after half a second quiet beside their voice, or,
 * past 18 seconds without one, at the quietest moment of the last six. Fed tenths of a second.
 * The same as `Cutter` in tools/voice-check/hear.py, which the comparison was tuned with.
 */
internal class Cutter {
  companion object {
    const val RATE = 16000
    const val FRAME = 1600
    private const val QUIET = 5
    private const val LEAST = 15
    private const val MOST = 180
    private const val MEMORY = 150
  }

  private val frames = ArrayList<FloatArray>()
  private val loudness = ArrayList<Float>()
  private val recent = ArrayDeque<Float>()

  /** The loudness of the last frame, 0 to 1. */
  var level = 0f
    private set

  /** Takes a frame in; gives the stretch it completes, if it does. */
  fun push(frame: FloatArray): FloatArray? {
    var sum = 0.0
    for (x in frame) sum += x * x
    val now = sqrt(sum / frame.size).toFloat()
    level = now
    frames.add(frame)
    loudness.add(now)
    recent.addLast(now)
    if (recent.size > MEMORY) recent.removeFirst()
    val sorted = recent.sorted()
    val low = sorted[(sorted.size - 1) / 10]
    val high = sorted[(sorted.size - 1) * 9 / 10]
    val quiet = low + 0.15f * (high - low)
    val paused = frames.size >= LEAST && high > 2.5f * low && loudness.takeLast(QUIET).all { it < quiet } && loudness.max() > quiet
    val cut = when {
      paused -> frames.size - QUIET / 2
      frames.size >= MOST -> {
        val from = frames.size - 60
        (from + 1 until frames.size).minBy { loudness[it] + loudness[it - 1] }
      }
      else -> return null
    }
    val stretch = join(cut)
    frames.subList(0, cut).clear()
    loudness.subList(0, cut).clear()
    return stretch
  }

  /** What is held since the last cut, when it is long enough to say something. */
  fun held(least: Int = 5): FloatArray? = if (frames.size < least) null else join(frames.size)

  private fun join(count: Int): FloatArray {
    val all = FloatArray(count * FRAME)
    for (i in 0 until count) frames[i].copyInto(all, i * FRAME)
    return all
  }
}

