package expo.modules.athan

import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RadialGradient
import android.graphics.Shader
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.sin
import kotlin.random.Random

/**
 * What an alarm wakes to: a small town by the sea at the end of the night, its minaret and palms, a
 * cat on a wall, a boat, and the sun waiting half under the horizon. Raised (`lift`, 0 to 1), it
 * brings the morning with it: the stars go out, the sky warms, the birds take off. Everything is
 * drawn from numbers, without a picture; lengths are in `u`, a 390th of the width.
 */
internal class AlarmScene {
  private var w = 0f
  private var h = 0f
  private var u = 1f
  /** Where the sea meets the sky. */
  var horizon = 0f
    private set
  val sunRadius get() = 37f * u
  /** How far the sun travels from the horizon to the top of its way. */
  val travel get() = h * 0.33f
  /** The middle of the sun at `lift`. */
  fun sunY(lift: Float) = horizon - 7f * u - lift * travel

  private val fill = Paint(Paint.ANTI_ALIAS_FLAG)
  private val line = Paint(Paint.ANTI_ALIAS_FLAG).also {
    it.style = Paint.Style.STROKE
    it.strokeCap = Paint.Cap.ROUND
    it.strokeJoin = Paint.Join.ROUND
  }
  private val shaded = Paint(Paint.ANTI_ALIAS_FLAG)
  private val path = Path()

  private class Star(val x: Float, val y: Float, val r: Float, val pace: Float, val from: Float)
  private val stars: List<Star>
  private class Glint(val x: Float, val y: Float, val length: Float, val from: Float)
  private val glints: List<Glint>

  init {
    val random = Random(18)
    stars = List(70) { Star(random.nextFloat(), random.nextFloat().pow(1.3f) * 0.62f, 0.5f + random.nextFloat() * 1.1f, 0.6f + random.nextFloat() * 1.6f, random.nextFloat() * 6.28f) }
    glints = List(54) { Glint(random.nextFloat(), random.nextFloat(), 6f + random.nextFloat() * 22f, random.nextFloat() * 6.28f) }
  }

  private val glow = RadialGradient(0f, 0f, 1f, intArrayOf(Color.argb(235, 255, 226, 150), Color.argb(110, 255, 190, 96), Color.argb(34, 255, 168, 90), Color.argb(0, 255, 160, 90)), floatArrayOf(0f, 0.28f, 0.6f, 1f), Shader.TileMode.CLAMP)
  private val disc = RadialGradient(-0.25f, -0.3f, 1.35f, intArrayOf(Color.rgb(255, 250, 222), Color.rgb(255, 220, 122), Color.rgb(246, 170, 62)), floatArrayOf(0f, 0.5f, 1f), Shader.TileMode.CLAMP)
  private val halo = RadialGradient(0f, 0f, 1f, intArrayOf(Color.argb(120, 226, 240, 255), Color.argb(26, 200, 226, 255), Color.argb(0, 200, 226, 255)), floatArrayOf(0f, 0.45f, 1f), Shader.TileMode.CLAMP)
  private val lamp = RadialGradient(0f, 0f, 1f, intArrayOf(Color.argb(210, 255, 214, 130), Color.argb(50, 255, 190, 90), Color.argb(0, 255, 190, 90)), floatArrayOf(0f, 0.4f, 1f), Shader.TileMode.CLAMP)

  fun resize(width: Int, height: Int) {
    w = width.toFloat()
    h = height.toFloat()
    u = w / 390f
    horizon = h * 0.685f
    shadedFor = -1f
  }

  // Colours go from the night, through the dawn, to the morning.
  private fun mix(a: Int, b: Int, t: Float): Int {
    val k = t.coerceIn(0f, 1f)
    fun one(x: Int, y: Int) = (x + (y - x) * k).toInt()
    return Color.argb(one(Color.alpha(a), Color.alpha(b)), one(Color.red(a), Color.red(b)), one(Color.green(a), Color.green(b)), one(Color.blue(a), Color.blue(b)))
  }
  private fun tone(night: Int, dawn: Int, day: Int, d: Float) = if (d < 0.5f) mix(night, dawn, d * 2) else mix(dawn, day, d * 2 - 1)
  private fun faded(color: Int, alpha: Float) = Color.argb((Color.alpha(color) * alpha.coerceIn(0f, 1f)).toInt(), Color.red(color), Color.green(color), Color.blue(color))

  private var shadedFor = -1f
  private var sky: LinearGradient? = null
  private var sea: LinearGradient? = null
  private fun shade(d: Float) {
    if (abs(d - shadedFor) < 0.002f && sky != null) return
    shadedFor = d
    val low = tone(Color.rgb(44, 92, 104), Color.rgb(240, 150, 108), Color.rgb(253, 226, 176), d)
    val foot = tone(Color.rgb(160, 122, 96), Color.rgb(255, 205, 124), Color.rgb(255, 244, 212), d)
    val high = tone(Color.rgb(13, 44, 62), Color.rgb(104, 104, 150), Color.rgb(140, 203, 236), d)
    sky = LinearGradient(0f, 0f, 0f, horizon, intArrayOf(tone(Color.rgb(3, 11, 24), Color.rgb(28, 46, 92), Color.rgb(54, 142, 206), d), high, low, foot), floatArrayOf(0f, 0.5f, 0.86f, 1f), Shader.TileMode.CLAMP)
    sea = LinearGradient(0f, horizon, 0f, h, intArrayOf(mix(foot, tone(Color.rgb(16, 62, 72), Color.rgb(86, 96, 130), Color.rgb(84, 176, 200), d), 0.55f), tone(Color.rgb(8, 38, 48), Color.rgb(44, 62, 100), Color.rgb(36, 130, 164), d), tone(Color.rgb(3, 14, 22), Color.rgb(16, 30, 58), Color.rgb(12, 82, 112), d)), floatArrayOf(0f, 0.3f, 1f), Shader.TileMode.CLAMP)
  }

  /**
   * One moment of it: `t` seconds after it began, the sun raised to `lift`. `base`: how far the
   * morning has come before anything is raised (0 in the night, about a half at dawn). `cheer`, 0 to
   * 1: the sparks once the sun is up. Below 0, `lift` sinks the sun into the sea (a snooze).
   */
  fun draw(c: Canvas, t: Float, lift: Float, base: Float, cheer: Float) {
    if (w == 0f) return
    val up = lift.coerceIn(0f, 1f)
    val d = base + (1f - base) * (up * up * (3 - 2 * up))
    shade(d)
    shaded.alpha = 255
    shaded.shader = sky
    c.drawRect(0f, 0f, w, horizon + 1, shaded)
    stars(c, t, d)
    moon(c, t, d)
    clouds(c, t, d)
    sun(c, t, up, min(lift, up), d)
    hills(c, d)
    birds(c, t, up, d)
    sea(c, t, up, d)
    boat(c, t, d)
    west(c, t, d)
    east(c, t, d)
    if (cheer > 0f) sparks(c, t, up, cheer)
  }

  private fun stars(c: Canvas, t: Float, d: Float) {
    val seen = 1f - d * 1.9f
    if (seen <= 0f) return
    for (s in stars) {
      val a = 0.35f + 0.65f * (0.5f + 0.5f * sin(t * s.pace + s.from))
      fill.color = faded(Color.rgb(255, 250, 232), a * seen)
      c.drawCircle(s.x * w, s.y * horizon * 1.25f, s.r * u, fill)
      if (s.r > 1.35f) {
        line.color = faded(Color.rgb(255, 250, 232), a * seen * 0.5f)
        line.strokeWidth = 0.6f * u
        val arm = s.r * 3.4f * u * a
        c.drawLine(s.x * w - arm, s.y * horizon * 1.25f, s.x * w + arm, s.y * horizon * 1.25f, line)
        c.drawLine(s.x * w, s.y * horizon * 1.25f - arm, s.x * w, s.y * horizon * 1.25f + arm, line)
      }
    }
    // A shooting star now and then, each time elsewhere.
    val turn = (t / 6.5f).toInt()
    val k = (t - turn * 6.5f - 1.6f) / 0.9f
    if (k in 0f..1f) {
      val x = w * (0.25f + 0.6f * ((turn * 37 % 100) / 100f)) - k * 120f * u
      val y = horizon * (0.08f + 0.2f * ((turn * 53 % 100) / 100f)) + k * 62f * u
      for (i in 0 until 8) {
        line.color = faded(Color.WHITE, seen * sin(k * PI.toFloat()) * (1 - i / 8f))
        line.strokeWidth = (2f - i * 0.2f) * u
        c.drawLine(x + i * 7f * u, y - i * 3.6f * u, x + (i + 1) * 7f * u, y - (i + 1) * 3.6f * u, line)
      }
    }
  }

  private fun moon(c: Canvas, t: Float, d: Float) {
    val seen = 1f - d * 1.5f
    if (seen <= 0f) return
    val x = w * 0.81f
    val y = h * 0.095f - d * 30f * u + sin(t * 0.5f) * 2f * u
    val r = 19f * u
    c.save()
    c.translate(x, y)
    c.save()
    c.scale(r * 4.4f, r * 4.4f)
    shaded.shader = halo
    shaded.alpha = (255 * seen).toInt()
    c.drawCircle(0f, 0f, 1f, shaded)
    c.restore()
    c.rotate(-24f)
    path.reset()
    for (i in 0..40) {
      val a = PI.toFloat() * (0.5f + i / 40f)
      if (i == 0) path.moveTo(r * cos(a), r * sin(a)) else path.lineTo(r * cos(a), r * sin(a))
    }
    for (i in 0..40) {
      val a = PI.toFloat() * (1.5f - i / 40f)
      path.lineTo(r * 0.52f * cos(a), r * sin(a))
    }
    path.close()
    fill.color = faded(Color.rgb(255, 246, 214), seen)
    c.drawPath(path, fill)
    c.restore()
  }

  private fun clouds(c: Canvas, t: Float, d: Float) {
    val color = tone(Color.argb(30, 150, 190, 205), Color.argb(120, 255, 190, 160), Color.argb(215, 255, 255, 255), d)
    for ((i, cloud) in CLOUDS.withIndex()) {
      val (x0, y0, size) = cloud
      val span = w + 260f * u
      val x = ((x0 * span + t * (3.5f + i * 1.6f) * u) % span) - 130f * u
      val y = y0 * horizon + sin(t * 0.3f + i) * 2f * u
      val s = size * u
      fill.color = color
      path.reset()
      path.moveTo(x - 46 * s, y + 12 * s)
      path.cubicTo(x - 62 * s, y + 12 * s, x - 58 * s, y - 8 * s, x - 38 * s, y - 6 * s)
      path.cubicTo(x - 36 * s, y - 26 * s, x - 6 * s, y - 28 * s, x - 1 * s, y - 13 * s)
      path.cubicTo(x + 10 * s, y - 25 * s, x + 34 * s, y - 18 * s, x + 32 * s, y - 3 * s)
      path.cubicTo(x + 54 * s, y - 8 * s, x + 60 * s, y + 12 * s, x + 42 * s, y + 12 * s)
      path.close()
      c.drawPath(path, fill)
    }
  }

  private fun sun(c: Canvas, t: Float, up: Float, lift: Float, d: Float) {
    val x = w / 2
    val y = sunY(lift)
    val beat = 0.5f + 0.5f * sin(t * 3.2f)
    c.save()
    c.translate(x, y)
    // Its light on the sky, wider as it climbs.
    val reach = (150f + 110f * up + 10f * beat) * u
    c.save()
    c.scale(reach, reach)
    shaded.shader = glow
    shaded.alpha = (150 + 90 * max(up, d * 0.6f)).toInt()
    c.drawCircle(0f, 0f, 1f, shaded)
    c.restore()
    // The alarm itself: rings leaving it while it waits.
    line.style = Paint.Style.STROKE
    for (i in 0 until 3) {
      val k = (t * 0.55f + i / 3f) % 1f
      line.strokeWidth = (2.4f - 1.6f * k) * u
      line.color = faded(Color.rgb(255, 226, 158), (1 - k).pow(1.6f) * 0.75f * (1 - up))
      c.drawCircle(0f, 0f, sunRadius + k * 74f * u, line)
    }
    // Its rays turn, long and short.
    c.save()
    c.rotate(t * 9f)
    for (i in 0 until 16) {
      val long = i % 2 == 0
      val from = sunRadius + 7f * u
      val to = from + ((if (long) 17f else 9f) + 5f * sin(t * 2.6f + i * 1.3f) + 7f * up) * u
      line.strokeWidth = (if (long) 3.2f else 2.2f) * u
      line.color = faded(Color.rgb(255, 222, 140), 0.55f + 0.4f * up)
      c.drawLine(0f, -from, 0f, -to, line)
      c.rotate(22.5f)
    }
    c.restore()
    val r = sunRadius * (1f + 0.035f * beat)
    c.save()
    c.scale(r, r)
    shaded.shader = disc
    shaded.alpha = 255
    c.drawCircle(0f, 0f, 1f, shaded)
    c.restore()
    c.restore()
  }

  /** Where to drag it: three chevrons climbing over the sun, until it follows the finger. */
  fun hint(c: Canvas, t: Float, lift: Float) {
    val seen = 1f - lift * 7f
    if (seen <= 0f) return
    val top = sunY(lift) - sunRadius - 34f * u
    for (i in 0 until 3) {
      val k = ((t * 0.9f - i * 0.18f) % 1f + 1f) % 1f
      val a = if (k < 0.6f) sin(k / 0.6f * PI.toFloat()) else 0f
      val y = top - i * 13f * u - k * 5f * u
      line.color = faded(Color.WHITE, seen * (0.25f + 0.75f * a))
      line.strokeWidth = 3.2f * u
      c.drawLine(w / 2 - 11f * u, y, w / 2, y - 8f * u, line)
      c.drawLine(w / 2, y - 8f * u, w / 2 + 11f * u, y, line)
    }
  }

  private fun hills(c: Canvas, d: Float) {
    fun range(points: FloatArray, color: Int) {
      path.reset()
      path.moveTo(0f, horizon + 1)
      for (i in points.indices step 2) path.lineTo(points[i] * w, horizon - points[i + 1] * u)
      path.lineTo(w, horizon + 1)
      path.close()
      fill.color = color
      c.drawPath(path, fill)
    }
    range(FAR, tone(Color.argb(150, 38, 84, 98), Color.argb(170, 190, 128, 128), Color.argb(190, 158, 196, 206), d))
  }

  /** Gulls and swallows: a few glide in the night's end, and more take off as the sun goes up. */
  private fun birds(c: Canvas, t: Float, up: Float, d: Float) {
    val count = 4 + (up * 11).toInt()
    for (i in 0 until count) {
      val joined = if (i < 4) 1f else ((up * 11) - (i - 4)).coerceIn(0f, 1f)
      val pace = 15f + (i * 7 % 5) * 5f
      val span = w + 120f * u
      val x = span - ((i * 83f * u + t * pace * u) % span) - 60f * u
      val y = horizon * (0.5f + 0.34f * ((i * 29 % 17) / 17f)) - up * (i % 5) * 22f * u + sin(t * 1.1f + i * 2f) * 7f * u
      val size = (6f + (i * 3 % 4) * 1.5f) * u
      // Three beats, then a glide.
      val cycle = (t * 1.1f + i * 0.37f) % 2f
      val wing = if (cycle < 1.2f) sin(cycle / 1.2f * 6 * PI.toFloat()) else 0.25f
      line.color = faded(tone(Color.rgb(190, 215, 220), Color.rgb(70, 46, 66), Color.rgb(38, 62, 78), d), joined * (0.55f + 0.45f * d))
      line.strokeWidth = 1.7f * u
      path.reset()
      path.moveTo(x - size, y - size * 0.55f * wing)
      path.quadTo(x - size * 0.45f, y - size * 0.75f * wing - size * 0.2f, x, y)
      path.quadTo(x + size * 0.45f, y - size * 0.75f * wing - size * 0.2f, x + size, y - size * 0.55f * wing)
      c.drawPath(path, line)
    }
  }

  private fun sea(c: Canvas, t: Float, up: Float, d: Float) {
    shaded.shader = sea
    shaded.alpha = 255
    c.drawRect(0f, horizon, w, h, shaded)
    val deep = h - horizon
    // The light it catches, near lines longer than far ones.
    for (g in glints) {
      val near = g.y * g.y
      val a = max(0f, sin(t * 1.3f + g.from))
      line.color = faded(tone(Color.rgb(120, 190, 196), Color.rgb(255, 206, 164), Color.rgb(235, 250, 255), d), a * 0.34f)
      line.strokeWidth = (0.8f + near * 1.1f) * u
      val x = g.x * w + sin(t * 0.5f + g.from) * 8f * u
      val half = g.length * (0.35f + near) * u
      val y = horizon + 5f * u + near * deep
      c.drawLine(x - half, y, x + half, y, line)
    }
    // The sun's path on the water, trembling.
    val bright = 0.55f + 0.45f * max(up, d)
    for (i in 0 until 15) {
      val k = i / 14f
      val y = horizon + (3f + 142f * k * k) * u
      if (y > h) break
      val half = (30f - 14f * k + 20f * k * k + 9f * sin(t * 2.4f + i * 1.7f)) * u * (0.9f + 0.35f * up)
      val x = w / 2 + sin(t * 1.5f + i * 0.9f) * (2f + 7f * k) * u
      line.color = faded(Color.rgb(255, 218, 132), (1f - k * 0.8f) * bright)
      line.strokeWidth = (2.6f + 1.6f * k) * u
      c.drawLine(x - half, y, x + half, y, line)
    }
  }

  private fun boat(c: Canvas, t: Float, d: Float) {
    val x = w * 0.325f + sin(t * 0.12f) * 9f * u
    val y = horizon + 25f * u + sin(t * 1.25f) * 1.6f * u
    c.save()
    c.translate(x, y)
    c.rotate(sin(t * 1.05f) * 3.2f)
    c.scale(u * 0.95f, u * 0.95f)
    fill.color = tone(Color.rgb(222, 214, 190), Color.rgb(255, 232, 206), Color.rgb(255, 255, 250), d)
    path.reset()
    path.moveTo(1f, -34f)
    path.quadTo(17f, -18f, 15f, -5f)
    path.lineTo(1f, -5f)
    path.close()
    c.drawPath(path, fill)
    fill.color = tone(Color.rgb(176, 84, 62), Color.rgb(222, 104, 76), Color.rgb(226, 92, 66), d)
    path.reset()
    path.moveTo(-2f, -27f)
    path.quadTo(-11f, -14f, -12f, -5f)
    path.lineTo(-2f, -5f)
    path.close()
    c.drawPath(path, fill)
    line.color = tone(Color.rgb(40, 32, 30), Color.rgb(74, 46, 42), Color.rgb(96, 62, 44), d)
    line.strokeWidth = 1.4f
    c.drawLine(-0.5f, -37f, -0.5f, -3f, line)
    fill.color = tone(Color.rgb(20, 62, 72), Color.rgb(36, 74, 112), Color.rgb(28, 112, 156), d)
    path.reset()
    path.moveTo(-19f, -4f)
    path.lineTo(20f, -4f)
    path.quadTo(15f, 5f, 8f, 5f)
    path.lineTo(-10f, 5f)
    path.quadTo(-17f, 4f, -19f, -4f)
    path.close()
    c.drawPath(path, fill)
    fill.color = tone(Color.rgb(222, 184, 104), Color.rgb(246, 206, 124), Color.WHITE, d)
    c.drawRect(-18.4f, -3.6f, 19.4f, -1.9f, fill)
    // Its lantern, while the night lasts.
    light(c, -13f, -7f, 9f, (1 - d * 1.5f) * (0.8f + 0.2f * sin(t * 7f)))
    c.restore()
  }

  private fun light(c: Canvas, x: Float, y: Float, r: Float, a: Float) {
    if (a <= 0f) return
    c.save()
    c.translate(x, y)
    c.scale(r, r)
    shaded.shader = lamp
    shaded.alpha = (255 * a.coerceIn(0f, 1f)).toInt()
    c.drawCircle(0f, 0f, 1f, shaded)
    c.restore()
  }

  private fun box(c: Canvas, x: Float, top: Float, width: Float, bottom: Float, color: Int) {
    fill.color = color
    c.drawRect(x, -top, x + width, bottom, fill)
  }
  /** The stepped teeth along the top of a wall. */
  private fun teeth(c: Canvas, x: Float, top: Float, width: Float, count: Int, color: Int, size: Float = 3.4f) {
    fill.color = color
    val step = width / count
    for (i in 0 until count) {
      c.drawRect(x + i * step + step * 0.14f, -top - size * 0.55f, x + (i + 1) * step - step * 0.14f, -top + 0.5f, fill)
      c.drawRect(x + i * step + step * 0.32f, -top - size, x + (i + 1) * step - step * 0.32f, -top, fill)
    }
  }
  /** An arched window or door, lit from inside while it is dark. */
  private fun window(c: Canvas, x: Float, y: Float, width: Float, height: Float, t: Float, d: Float, from: Float) {
    val lit = (1f - d * 1.15f).coerceIn(0f, 1f)
    val a = lit * (0.82f + 0.18f * sin(t * 2.1f + from) * sin(t * 3.7f + from * 2))
    light(c, x, -y - height * 0.5f, max(width, height) * 1.7f, a * 0.5f)
    fill.color = mix(tone(Color.rgb(8, 30, 36), Color.rgb(74, 52, 74), Color.rgb(96, 84, 82), d), Color.rgb(255, 214, 124), a)
    val r = width / 2
    path.reset()
    path.moveTo(x - r, -y)
    path.lineTo(x - r, -y - height + r)
    path.cubicTo(x - r, -y - height + r * 0.3f, x - r * 0.35f, -y - height, x, -y - height - r * 0.35f)
    path.cubicTo(x + r * 0.35f, -y - height, x + r, -y - height + r * 0.3f, x + r, -y - height + r)
    path.lineTo(x + r, -y)
    path.close()
    c.drawPath(path, fill)
  }
  private fun dome(c: Canvas, x: Float, y: Float, r: Float, color: Int, gold: Int) {
    fill.color = color
    path.reset()
    path.moveTo(x - r, -y)
    path.cubicTo(x - r * 1.12f, -y - r * 0.9f, x - r * 0.35f, -y - r * 1.15f, x, -y - r * 1.5f)
    path.cubicTo(x + r * 0.35f, -y - r * 1.15f, x + r * 1.12f, -y - r * 0.9f, x + r, -y)
    path.close()
    c.drawPath(path, fill)
    finial(c, x, y + r * 1.45f, r * 0.055f + 0.55f, gold)
  }
  /** The three gilded balls that end a minaret or a dome. */
  private fun finial(c: Canvas, x: Float, y: Float, s: Float, gold: Int) {
    line.color = gold
    line.strokeWidth = s
    c.drawLine(x, -y, x, -y - 13f * s, line)
    fill.color = gold
    c.drawCircle(x, -y - 3f * s, 2.5f * s, fill)
    c.drawCircle(x, -y - 7.4f * s, 1.9f * s, fill)
    c.drawCircle(x, -y - 11f * s, 1.3f * s, fill)
  }
  private fun land(c: Canvas, color: Int, points: FloatArray) {
    fill.color = color
    path.reset()
    path.moveTo(points[0], points[1])
    for (i in 2 until points.size step 6) path.cubicTo(points[i], points[i + 1], points[i + 2], points[i + 3], points[i + 4], points[i + 5])
    path.close()
    c.drawPath(path, fill)
  }

  private fun wall(d: Float) = tone(Color.rgb(18, 58, 66), Color.rgb(150, 92, 92), Color.rgb(240, 214, 180), d)
  private fun shade2(d: Float) = tone(Color.rgb(12, 44, 52), Color.rgb(112, 66, 78), Color.rgb(214, 178, 144), d)
  private fun white(d: Float) = tone(Color.rgb(34, 82, 90), Color.rgb(206, 148, 134), Color.rgb(255, 250, 240), d)
  private fun green(d: Float) = tone(Color.rgb(14, 74, 66), Color.rgb(48, 98, 88), Color.rgb(36, 138, 110), d)
  private fun gold(d: Float) = tone(Color.rgb(214, 168, 84), Color.rgb(255, 208, 112), Color.rgb(246, 190, 70), d)
  private fun ground(d: Float) = tone(Color.rgb(6, 26, 30), Color.rgb(58, 38, 52), Color.rgb(74, 112, 82), d)

  /** On the right: the mosque and its minaret among the houses. */
  private fun east(c: Canvas, t: Float, d: Float) {
    c.save()
    c.translate(w, horizon)
    c.scale(u, u)
    box(c, -46f, 44f, 50f, 20f, shade2(d))
    teeth(c, -46f, 44f, 50f, 7, shade2(d))
    window(c, -14f, 22f, 7f, 11f, t, d, 1f)
    window(c, -34f, 24f, 7f, 11f, t, d, 2.4f)
    // The minaret: a square tower, its lantern and its gilded balls.
    box(c, -92f, 148f, 33f, 20f, wall(d))
    fill.color = shade2(d)
    c.drawRect(-67f, -148f, -59f, 20f, fill)
    teeth(c, -93.5f, 148f, 36f, 6, wall(d), 4.6f)
    fill.color = green(d)
    c.drawRect(-92f, -137f, -59f, -127f, fill)
    line.color = gold(d)
    line.strokeWidth = 1f
    c.drawLine(-92f, -139f, -59f, -139f, line)
    c.drawLine(-92f, -125f, -59f, -125f, line)
    for (i in 0 until 4) {
      fill.color = gold(d)
      c.save()
      c.translate(-87.6f + i * 8.1f, -132f)
      c.rotate(45f)
      c.drawRect(-1.9f, -1.9f, 1.9f, 1.9f, fill)
      c.restore()
    }
    window(c, -82f, 92f, 7f, 20f, t, d, 0.4f)
    window(c, -71f, 92f, 7f, 20f, t, d, 0.9f)
    window(c, -76.5f, 52f, 9f, 17f, t, d, 3.1f)
    box(c, -84f, 176f, 17f, -148f, wall(d))
    teeth(c, -85f, 176f, 19f, 4, wall(d), 3.4f)
    window(c, -75.5f, 155f, 6f, 13f, t, d, 5f)
    dome(c, -75.5f, 176f, 7f, green(d), gold(d))
    // Its lamp, which breathes.
    light(c, -75.5f, -166f, 40f, (1 - d * 1.3f) * (0.55f + 0.25f * sin(t * 1.7f)))
    // The prayer hall under its green roof.
    box(c, -142f, 40f, 62f, 4f, white(d))
    fill.color = green(d)
    path.reset()
    path.moveTo(-147f, -40f)
    path.lineTo(-132f, -62f)
    path.lineTo(-92f, -62f)
    path.lineTo(-78f, -40f)
    path.close()
    c.drawPath(path, fill)
    line.color = faded(gold(d), 0.55f)
    line.strokeWidth = 0.9f
    for (i in 0 until 8) c.drawLine(-142f + i * 8.4f, -42f, -130f + i * 5.2f, -60f, line)
    line.color = gold(d)
    c.drawLine(-147f, -40f, -78f, -40f, line)
    for (i in 0 until 3) window(c, -131f + i * 19.5f, 0f, 11f, 23f, t, d, 1.6f + i)
    land(c, ground(d), floatArrayOf(4f, -3f, -40f, -10f, -96f, -7f, -150f, -1f, -172f, 4f, -176f, 12f, -150f, 16f, -96f, 22f, -60f, 30f, 4f, 46f))
    palm(c, -24f, 2f, 62f, t, 0.7f, d)
    c.restore()
  }

  /** On the left: houses, a shrine's dome, two palms, and the cat. */
  private fun west(c: Canvas, t: Float, d: Float) {
    c.save()
    c.translate(0f, horizon)
    c.scale(u, u)
    palm(c, 78f, 0f, 84f, t, 2.2f, d)
    box(c, -4f, 62f, 32f, 20f, shade2(d))
    teeth(c, -4f, 62f, 32f, 5, shade2(d))
    window(c, 12f, 38f, 7f, 12f, t, d, 0.2f)
    box(c, 22f, 38f, 38f, 20f, white(d))
    dome(c, 41f, 38f, 14f, wall(d), gold(d))
    window(c, 41f, 0f, 10f, 20f, t, d, 2f)
    window(c, 28.5f, 18f, 5f, 9f, t, d, 4.2f)
    window(c, 53.5f, 18f, 5f, 9f, t, d, 3.3f)
    box(c, 60f, 17f, 42f, 2f, wall(d))
    teeth(c, 60f, 17f, 42f, 6, wall(d), 3f)
    cat(c, 88f, 20.4f, t, d)
    land(c, ground(d), floatArrayOf(-4f, -3f, 34f, -9f, 74f, -8f, 106f, -3f, 126f, 4f, 130f, 12f, 108f, 16f, 70f, 22f, 36f, 30f, -4f, 44f))
    palm(c, 10f, 6f, 56f, t, 0f, d)
    c.restore()
  }

  /** A palm that the sea's wind sways. */
  private fun palm(c: Canvas, x: Float, y: Float, height: Float, t: Float, from: Float, d: Float) {
    val lean = height * 0.12f + sin(t * 0.9f + from) * 2.6f
    line.color = tone(Color.rgb(10, 34, 36), Color.rgb(74, 46, 52), Color.rgb(132, 96, 66), d)
    line.strokeWidth = 3.6f
    path.reset()
    path.moveTo(x, y)
    path.quadTo(x + lean * 0.1f, y - height * 0.55f, x + lean, y - height)
    c.drawPath(path, line)
    for (i in 0 until 9) {
      val spread = (i - 4) / 4f
      val a = -PI.toFloat() / 2 + spread * 1.75f + sin(t * 1.5f + from + i * 0.7f) * 0.07f
      val length = height * (0.37f + 0.05f * (i % 2)) + 6f
      val px = x + lean
      val py = y - height
      val mx = px + cos(a) * length * 0.62f
      val my = py + sin(a) * length * 0.62f - 5f
      val ex = px + cos(a) * length
      val ey = py + sin(a) * length * 0.72f + abs(spread) * length * 0.3f + 2f
      fill.color = tone(Color.rgb(12, 52, 48), Color.rgb(52, 66, 62), Color.rgb(44, 128, 80), d).let { if (i % 2 == 0) it else mix(it, Color.BLACK, 0.16f) }
      path.reset()
      path.moveTo(px, py)
      path.quadTo(mx, my - 3.4f, ex, ey)
      path.quadTo(mx, my + 4.6f, px, py)
      path.close()
      c.drawPath(path, fill)
    }
    fill.color = tone(Color.rgb(150, 92, 40), Color.rgb(226, 132, 60), Color.rgb(232, 140, 48), d)
    for (i in 0 until 4) c.drawCircle(x + lean - 3.6f + i * 2.4f, y - height + 3.4f + (i % 2) * 2f, 1.7f, fill)
  }

  /** The cat on the wall: its tail swings, its ears turn, and it blinks. */
  private fun cat(c: Canvas, x: Float, y: Float, t: Float, d: Float) {
    c.save()
    c.translate(x, -y)
    c.scale(1.12f, 1.12f)
    val fur = tone(Color.rgb(5, 18, 22), Color.rgb(44, 26, 38), Color.rgb(62, 50, 56), d)
    line.color = fur
    line.strokeWidth = 2.6f
    val swing = sin(t * 1.9f) * 5f
    path.reset()
    path.moveTo(7f, -1f)
    path.cubicTo(13f, 1f, 12f + swing * 0.4f, 9f, 15f + swing, 13f)
    c.drawPath(path, line)
    fill.color = fur
    path.reset()
    path.moveTo(-6f, 0f)
    path.cubicTo(-7f, -9f, -3f, -14f, 0.5f, -14f)
    path.cubicTo(6f, -13f, 9f, -6f, 8.4f, 0f)
    path.close()
    c.drawPath(path, fill)
    val nod = sin(t * 0.8f) * 0.6f
    c.drawCircle(-1.6f, -17f + nod, 5.2f, fill)
    val ear = if (t % 3.4f < 0.25f) 1.2f else 0f
    path.reset()
    path.moveTo(-6.6f, -18f + nod)
    path.lineTo(-6.4f - ear, -25f + nod)
    path.lineTo(-2.2f, -21.4f + nod)
    path.moveTo(3.2f, -18f + nod)
    path.lineTo(3.2f, -25f + nod)
    path.lineTo(-1f, -21.4f + nod)
    c.drawPath(path, fill)
    if (t % 4.3f > 0.16f) {
      fill.color = tone(Color.rgb(255, 214, 110), Color.rgb(255, 222, 130), Color.rgb(206, 232, 120), d)
      c.drawCircle(-3.7f, -17.4f + nod, 1.1f, fill)
      c.drawCircle(0.5f, -17.4f + nod, 1.1f, fill)
    }
    c.restore()
  }

  /** The sun is up: sparks fly from it and fall. */
  private fun sparks(c: Canvas, t: Float, up: Float, cheer: Float) {
    val y = sunY(up)
    for (i in 0 until 34) {
      val a = i * 2.39996f
      val reach = (60f + (i * 37 % 60) * 2.1f) * u * (1 - (1 - cheer).pow(2.4f))
      val x1 = w / 2 + cos(a) * reach
      val y1 = y + sin(a) * reach + cheer * cheer * 54f * u
      val size = (2.2f + i % 3) * u * (1 - cheer * 0.7f)
      fill.color = faded(if (i % 3 == 0) Color.WHITE else Color.rgb(255, 214, 110), min(1f, (1 - cheer) * 1.8f))
      c.save()
      c.translate(x1, y1)
      c.rotate(45f + t * 120f + i * 20f)
      c.drawRect(-size, -size * 0.35f, size, size * 0.35f, fill)
      c.drawRect(-size * 0.35f, -size, size * 0.35f, size, fill)
      c.restore()
    }
  }

  private companion object {
    /** Where each cloud starts, over the sky, and its size. */
    val CLOUDS = listOf(Triple(0.08f, 0.6f, 0.95f), Triple(0.42f, 0.46f, 0.7f), Triple(0.72f, 0.7f, 1.05f), Triple(0.93f, 0.3f, 0.8f))
    /** The far mountains, along the width: how far across, how high. */
    val FAR = floatArrayOf(0f, 30f, 0.08f, 44f, 0.17f, 33f, 0.26f, 52f, 0.33f, 30f, 0.4f, 17f, 0.47f, 9f, 0.54f, 8f, 0.6f, 19f, 0.68f, 38f, 0.75f, 27f, 0.83f, 50f, 0.91f, 34f, 1f, 46f)
  }
}
