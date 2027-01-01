package expo.modules.athan

import android.animation.ValueAnimator
import android.app.Activity
import android.content.Context
import android.content.Intent
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.RadialGradient
import android.graphics.Shader
import android.graphics.Typeface
import android.graphics.drawable.ColorDrawable
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.StateListDrawable
import android.media.AudioManager
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.text.TextUtils
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.WindowInsets
import android.view.WindowManager
import android.view.animation.LinearInterpolator
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.max

/**
 * The screen of an alarm that rings, over the lock screen: the time, the alarm's name, what is left
 * before its prayer, and the two answers, far enough apart for a sleepy hand. Behind them the last
 * of the night, with a light growing at its foot. It closes itself once the alarm is answered.
 */
class AlarmActivity : Activity() {
  private val handler = Handler(Looper.getMainLooper())
  private var checks = 0
  private var sky: NightView? = null
  private var time: TextView? = null
  private var until: TextView? = null
  private val watch = object : Runnable {
    override fun run() {
      checks++
      // The service runs before its notification opens this screen; a few seconds' grace in any case.
      if (!AlarmService.ringing && checks > 4) {
        finish()
        return
      }
      tell()
      handler.postDelayed(this, 500)
    }
  }

  private fun dp(value: Float) = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, value, resources.displayMetrics)

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    // The volume keys turn the alarm's own sound up and down.
    volumeControlStream = AudioManager.STREAM_ALARM
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
      setShowWhenLocked(true)
      setTurnScreenOn(true)
    } else {
      @Suppress("DEPRECATION")
      window.addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON)
    }
    window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
    edgeToEdge()
    render()
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
    render()
  }

  private fun render() {
    handler.removeCallbacks(watch)
    sky?.stop()
    checks = 0
    setContentView(build())
    tell()
    handler.postDelayed(watch, 500)
  }

  @Suppress("DEPRECATION")
  private fun edgeToEdge() {
    window.setBackgroundDrawable(ColorDrawable(Color.BLACK))
    window.statusBarColor = Color.TRANSPARENT
    window.navigationBarColor = Color.TRANSPARENT
    window.decorView.systemUiVisibility = View.SYSTEM_UI_FLAG_LAYOUT_STABLE or
      View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN or
      View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
  }

  private fun barInsets(insets: WindowInsets): Pair<Int, Int> =
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      val bars = insets.getInsets(WindowInsets.Type.systemBars())
      bars.top to bars.bottom
    } else {
      @Suppress("DEPRECATION")
      (insets.systemWindowInsetTop to insets.systemWindowInsetBottom)
    }

  /** The time now, and what is left before the prayer. */
  private fun tell() {
    val now = System.currentTimeMillis()
    time?.text = AlarmService.clock(now)
    val target = intent.getLongExtra(EXTRA_TARGET, 0L)
    val words = intent.getStringExtra(EXTRA_UNTIL) ?: ""
    until?.let {
      val left = ((target - now + 59_999L) / 60_000L).toInt()
      it.visibility = if (words.isEmpty() || left <= 0) View.GONE else View.VISIBLE
      it.text = words.replace("{left}", "${left / 60}:${(left % 60).toString().padStart(2, '0')}")
    }
  }

  /** `fixed`: in dp, not scaled by the font size setting (the time, which must fit on one line). */
  private fun text(size: Float, color: Int, typeface: Typeface, fixed: Boolean = false): TextView {
    val view = TextView(this)
    view.setTextColor(color)
    view.setTextSize(if (fixed) TypedValue.COMPLEX_UNIT_DIP else TypedValue.COMPLEX_UNIT_SP, size)
    view.typeface = typeface
    view.gravity = Gravity.CENTER
    view.maxLines = 2
    view.ellipsize = TextUtils.TruncateAt.END
    return view
  }

  /** The app's Naskh, in which it writes every title. */
  private fun naskh(): Typeface = try {
    Typeface.createFromAsset(assets, "athan/naskh_bold.ttf")
  } catch (e: Exception) {
    Typeface.create("serif", Typeface.BOLD)
  }

  private fun button(label: String, size: Float, color: Int, background: StateListDrawable, snooze: Boolean): TextView {
    val view = text(size, color, naskh())
    view.text = label
    view.maxLines = 1
    view.isClickable = true
    view.isFocusable = true
    view.contentDescription = label
    view.background = background
    view.setOnClickListener {
      AlarmService.answer(this, snooze)
      finish()
    }
    return view
  }

  private fun build(): View {
    val match = FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
    val root = FrameLayout(this)
    root.layoutDirection = View.LAYOUT_DIRECTION_RTL
    val night = NightView(this)
    root.addView(night, match)
    sky = night

    val column = LinearLayout(this)
    column.orientation = LinearLayout.VERTICAL
    column.gravity = Gravity.CENTER_HORIZONTAL
    val wrap = { top: Float -> LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT).also { it.topMargin = dp(top).toInt() } }
    column.addView(View(this), LinearLayout.LayoutParams(0, 0, 0.9f))
    val name = text(32f, GOLD, naskh())
    name.text = intent.getStringExtra(EXTRA_NAME) ?: ""
    column.addView(name, wrap(0f))
    val clock = text(104f, Color.WHITE, Typeface.create("sans-serif-thin", Typeface.NORMAL), fixed = true)
    clock.maxLines = 1
    clock.includeFontPadding = false
    clock.textDirection = View.TEXT_DIRECTION_LTR
    clock.letterSpacing = -0.02f
    column.addView(clock, wrap(4f))
    time = clock
    val detail = text(18f, Color.argb(215, 255, 255, 255), Typeface.create("sans-serif", Typeface.NORMAL))
    detail.text = intent.getStringExtra(EXTRA_DETAIL) ?: ""
    detail.visibility = if (detail.text.isEmpty()) View.GONE else View.VISIBLE
    column.addView(detail, wrap(10f))
    val left = text(18f, GOLD, Typeface.create("sans-serif-medium", Typeface.NORMAL))
    column.addView(left, wrap(6f))
    until = left
    column.addView(View(this), LinearLayout.LayoutParams(0, 0, 1.3f))

    val wide = { height: Float, top: Float -> LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(height).toInt()).also { it.topMargin = dp(top).toInt() } }
    column.addView(button(intent.getStringExtra(EXTRA_SNOOZE) ?: "Snooze", 21f, Color.WHITE, plate(Color.argb(36, 255, 255, 255), Color.argb(80, 255, 255, 255), Color.argb(90, 255, 255, 255)), snooze = true), wide(68f, 0f))
    column.addView(button(intent.getStringExtra(EXTRA_STOP) ?: "Stop", 23f, Color.rgb(43, 29, 6), plate(GOLD, Color.rgb(247, 222, 150), Color.rgb(255, 236, 184)), snooze = false), wide(68f, 20f))
    root.addView(column, match)

    val side = dp(28f).toInt()
    root.setOnApplyWindowInsetsListener { _, insets ->
      val (top, bottom) = barInsets(insets)
      column.setPadding(side, top + dp(16f).toInt(), side, bottom + dp(32f).toInt())
      insets
    }
    night.start()
    return root
  }

  private fun plate(fill: Int, pressed: Int, edge: Int): StateListDrawable {
    fun shape(color: Int) = GradientDrawable().also {
      it.cornerRadius = dp(20f)
      it.setColor(color)
      it.setStroke(dp(1f).toInt(), edge)
    }
    val states = StateListDrawable()
    states.addState(intArrayOf(android.R.attr.state_pressed), shape(pressed))
    states.addState(intArrayOf(), shape(fill))
    return states
  }

  override fun onDestroy() {
    handler.removeCallbacks(watch)
    sky?.stop()
    super.onDestroy()
  }

  /** The end of the night: a dark green sky, a few stars, and at its foot a golden light that swells and sinks like a breath. */
  private class NightView(context: Context) : View(context) {
    private var phase = 0f
    private val density = context.resources.displayMetrics.density
    private val sky = Paint()
    private val light = Paint(Paint.ANTI_ALIAS_FLAG)
    private val star = Paint(Paint.ANTI_ALIAS_FLAG).also { it.color = Color.WHITE }
    private val animator = ValueAnimator.ofFloat(0f, 1f).also {
      it.duration = 7_000L
      it.repeatCount = ValueAnimator.INFINITE
      it.interpolator = LinearInterpolator()
      it.addUpdateListener { a ->
        phase = a.animatedValue as Float
        invalidate()
      }
    }

    fun start() = animator.start()
    fun stop() = animator.cancel()

    override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) {
      super.onSizeChanged(w, h, oldw, oldh)
      if (w == 0 || h == 0) return
      sky.shader = LinearGradient(0f, 0f, 0f, h.toFloat(), intArrayOf(Color.rgb(3, 12, 14), Color.rgb(5, 27, 25), Color.rgb(13, 54, 44)), floatArrayOf(0f, 0.55f, 1f), Shader.TileMode.CLAMP)
      light.shader = RadialGradient(w / 2f, h * 1.06f, max(w, h) * 0.62f,
        intArrayOf(Color.argb(190, 232, 190, 96), Color.argb(84, 201, 150, 62), Color.argb(0, 201, 150, 62)), floatArrayOf(0f, 0.42f, 1f), Shader.TileMode.CLAMP)
    }

    override fun onDraw(canvas: Canvas) {
      canvas.drawRect(0f, 0f, width.toFloat(), height.toFloat(), sky)
      val breath = ((1 - cos(phase * 2 * PI)) / 2).toFloat()
      light.alpha = (120 + 110 * breath).toInt()
      canvas.drawRect(0f, 0f, width.toFloat(), height.toFloat(), light)
      STARS.forEachIndexed { i, (x, y, r) ->
        // Each one glimmers in its own time.
        star.alpha = (70 + 110 * (1 + cos((phase + i * 0.37f) * 2 * PI)) / 2).toInt()
        canvas.drawCircle(x * width, y * height, r * density, star)
      }
    }
  }

  companion object {
    private val GOLD = Color.rgb(236, 199, 112)
    /** Where the stars are, as shares of the screen, and their size. */
    private val STARS = listOf(
      Triple(0.12f, 0.08f, 1.2f), Triple(0.27f, 0.16f, 0.8f), Triple(0.44f, 0.06f, 1f), Triple(0.63f, 0.13f, 0.8f), Triple(0.81f, 0.07f, 1.3f), Triple(0.91f, 0.19f, 0.9f),
      Triple(0.07f, 0.27f, 0.9f), Triple(0.2f, 0.37f, 0.7f), Triple(0.88f, 0.34f, 0.8f), Triple(0.73f, 0.24f, 0.7f), Triple(0.35f, 0.25f, 0.7f), Triple(0.95f, 0.47f, 0.8f), Triple(0.05f, 0.48f, 0.7f),
    )
    private const val EXTRA_NAME = "expo.modules.athan.ALARM_NAME"
    private const val EXTRA_DETAIL = "expo.modules.athan.ALARM_DETAIL"
    private const val EXTRA_UNTIL = "expo.modules.athan.ALARM_UNTIL"
    private const val EXTRA_TARGET = "expo.modules.athan.ALARM_TARGET"
    private const val EXTRA_STOP = "expo.modules.athan.ALARM_STOP_LABEL"
    private const val EXTRA_SNOOZE = "expo.modules.athan.ALARM_SNOOZE_LABEL"

    internal fun intent(context: Context, entry: AlarmEntry, target: Long, labels: AlarmLabels): Intent =
      Intent(context, AlarmActivity::class.java)
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_USER_ACTION)
        .putExtra(EXTRA_NAME, entry.name)
        .putExtra(EXTRA_DETAIL, entry.detail)
        .putExtra(EXTRA_UNTIL, entry.until)
        .putExtra(EXTRA_TARGET, target)
        .putExtra(EXTRA_STOP, labels.stop)
        .putExtra(EXTRA_SNOOZE, entry.snoozeLabel)
  }
}
