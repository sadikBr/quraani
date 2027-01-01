package expo.modules.athan

import android.animation.Animator
import android.animation.AnimatorListenerAdapter
import android.animation.ValueAnimator
import android.annotation.SuppressLint
import android.app.Activity
import android.content.Context
import android.content.Intent
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.ColorDrawable
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.StateListDrawable
import android.media.AudioManager
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.text.TextUtils
import android.util.TypedValue
import android.view.Gravity
import android.view.HapticFeedbackConstants
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.view.WindowInsets
import android.view.WindowManager
import android.view.animation.AccelerateInterpolator
import android.view.animation.DecelerateInterpolator
import android.view.animation.OvershootInterpolator
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import java.util.Calendar
import kotlin.math.abs
import kotlin.math.min

/**
 * The screen of an alarm that rings, over the lock screen: a town by the sea at the end of the night
 * (`AlarmScene`), the time and the alarm's name in its sky. Pulling the sun up out of the sea stops
 * the alarm and brings the morning; the button under it snoozes, and the sun sinks again. It closes
 * itself once the alarm is answered.
 */
class AlarmActivity : Activity() {
  private val handler = Handler(Looper.getMainLooper())
  private var checks = 0
  private var answered = false
  private var scene: SceneView? = null
  private var time: TextView? = null
  private var until: TextView? = null
  private val watch = object : Runnable {
    override fun run() {
      if (answered) return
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
    handler.removeCallbacksAndMessages(null)
    scene?.stop()
    checks = 0
    answered = false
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
    // White on a morning sky, too.
    view.setShadowLayer(dp(10f), 0f, dp(1f), Color.argb(90, 6, 24, 40))
    return view
  }

  /** One of the app's own faces: its Naskh, in which it writes every title, or its digits. */
  private fun face(file: String, otherwise: Typeface): Typeface = try {
    Typeface.createFromAsset(assets, "athan/$file.ttf")
  } catch (e: Exception) {
    otherwise
  }

  private fun build(): View {
    val match = FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
    val naskh = face("naskh_bold", Typeface.create("serif", Typeface.BOLD))
    val root = FrameLayout(this)
    root.layoutDirection = View.LAYOUT_DIRECTION_RTL

    val sky = SceneView(this, baseNow())
    sky.contentDescription = intent.getStringExtra(EXTRA_STOP) ?: "Stop"
    root.addView(sky, match)
    scene = sky

    val wrap = { top: Float -> LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT).also { it.topMargin = dp(top).toInt() } }
    val words = LinearLayout(this)
    words.orientation = LinearLayout.VERTICAL
    words.gravity = Gravity.CENTER_HORIZONTAL
    val name = text(30f, Color.rgb(255, 224, 150), naskh)
    name.text = intent.getStringExtra(EXTRA_NAME) ?: ""
    words.addView(name, wrap(0f))
    val clock = text(92f, Color.WHITE, face("digits", Typeface.create("sans-serif-medium", Typeface.NORMAL)), fixed = true)
    clock.maxLines = 1
    clock.includeFontPadding = false
    clock.textDirection = View.TEXT_DIRECTION_LTR
    clock.letterSpacing = -0.03f
    words.addView(clock, wrap(0f))
    time = clock
    val lines = LinearLayout(this)
    lines.orientation = LinearLayout.VERTICAL
    lines.gravity = Gravity.CENTER_HORIZONTAL
    val detail = text(17f, Color.argb(225, 255, 255, 255), Typeface.create("sans-serif", Typeface.NORMAL))
    detail.text = intent.getStringExtra(EXTRA_DETAIL) ?: ""
    detail.visibility = if (detail.text.isEmpty()) View.GONE else View.VISIBLE
    lines.addView(detail, wrap(6f))
    val left = text(18f, Color.rgb(255, 224, 150), Typeface.create("sans-serif-medium", Typeface.NORMAL))
    lines.addView(left, wrap(4f))
    until = left
    words.addView(lines, wrap(0f))
    root.addView(words, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.TOP))

    // Said under the sun once it is up.
    val greeting = text(44f, Color.rgb(20, 66, 96), naskh)
    greeting.setShadowLayer(dp(14f), 0f, 0f, Color.argb(190, 255, 246, 220))
    greeting.text = if (Calendar.getInstance().get(Calendar.HOUR_OF_DAY) in 3..11) intent.getStringExtra(EXTRA_GREETING) ?: "" else ""
    greeting.alpha = 0f
    root.addView(greeting, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.TOP))

    val foot = LinearLayout(this)
    foot.orientation = LinearLayout.VERTICAL
    foot.gravity = Gravity.CENTER_HORIZONTAL
    val raise = text(17f, Color.WHITE, Typeface.create("sans-serif-medium", Typeface.NORMAL))
    raise.text = intent.getStringExtra(EXTRA_RAISE) ?: ""
    raise.importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
    foot.addView(raise, wrap(0f))
    val snooze = text(21f, Color.WHITE, naskh)
    snooze.text = intent.getStringExtra(EXTRA_SNOOZE) ?: "Snooze"
    snooze.maxLines = 1
    snooze.isClickable = true
    snooze.isFocusable = true
    snooze.contentDescription = snooze.text
    snooze.background = glass()
    foot.addView(snooze, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(66f).toInt()).also { it.topMargin = dp(22f).toInt() })
    root.addView(foot, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM))

    sky.onLift = { lift ->
      // The words make way for the sun, which climbs to where they are.
      lines.alpha = (1f - lift * 2.4f).coerceIn(0f, 1f)
      raise.alpha = (1f - lift * 5f).coerceIn(0f, 1f)
      snooze.alpha = (1f - lift * 1.6f).coerceIn(0f, 1f)
    }
    sky.onRaised = {
      // The sound stops at once; the morning takes a moment longer.
      answered = true
      snooze.isClickable = false
      AlarmService.answer(this, snooze = false)
      greeting.scaleX = 0.8f
      greeting.scaleY = 0.8f
      greeting.animate().alpha(1f).scaleX(1f).scaleY(1f).setStartDelay(150L).setDuration(600L).setInterpolator(OvershootInterpolator(1.6f)).start()
      handler.postDelayed({ finish() }, MORNING_MS)
    }
    snooze.setOnClickListener {
      if (!answered) {
        answered = true
        AlarmService.answer(this, snooze = true)
        foot.animate().alpha(0f).setDuration(300L).start()
        sky.sink { finish() }
      }
    }

    val side = dp(28f).toInt()
    root.setOnApplyWindowInsetsListener { _, insets ->
      val (top, bottom) = barInsets(insets)
      words.setPadding(side, top + dp(54f).toInt(), side, 0)
      foot.setPadding(side, 0, side, bottom + dp(28f).toInt())
      insets
    }
    root.addOnLayoutChangeListener { _, _, _, _, bottom, _, _, _, _ -> greeting.translationY = bottom * 0.47f }
    sky.start()
    return root
  }

  private fun glass(): StateListDrawable {
    fun shape(fill: Int) = GradientDrawable().also {
      it.cornerRadius = dp(33f)
      it.setColor(Color.argb(fill, 255, 255, 255))
      it.setStroke(dp(1.2f).toInt(), Color.argb(130, 255, 255, 255))
    }
    val states = StateListDrawable()
    states.addState(intArrayOf(android.R.attr.state_pressed), shape(96))
    states.addState(intArrayOf(), shape(46))
    return states
  }

  override fun onDestroy() {
    handler.removeCallbacksAndMessages(null)
    scene?.stop()
    super.onDestroy()
  }

  /** The scene, alive: its time goes by itself, and the sun follows the finger. */
  @SuppressLint("ViewConstructor")
  private class SceneView(context: Context, private val base: Float) : View(context) {
    var onLift: (Float) -> Unit = {}
    var onRaised: () -> Unit = {}
    private val scene = AlarmScene()
    private val began = SystemClock.uptimeMillis()
    private var running = false
    private var lift = 0f
    private var cheer = 0f
    private var raised = false
    private var held = false
    private var heldAt = 0f
    private var liftAt = 0f
    private var mover: ValueAnimator? = null

    init {
      isClickable = true
      isFocusable = true
      // A screen reader's double tap.
      setOnClickListener { raise() }
    }

    fun start() {
      running = true
      invalidate()
    }

    fun stop() {
      running = false
      mover?.cancel()
    }

    override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) {
      super.onSizeChanged(w, h, oldw, oldh)
      scene.resize(w, h)
    }

    override fun onDraw(canvas: Canvas) {
      val t = (SystemClock.uptimeMillis() - began) / 1000f
      // Left alone, the night thins little by little.
      val now = min(0.6f, base + 0.1f * min(1f, t / 90f))
      scene.draw(canvas, t, lift, now, cheer)
      if (!raised && lift >= 0f) scene.hint(canvas, t, lift)
      if (running) postInvalidateOnAnimation()
    }

    private fun lifted(value: Float) {
      lift = value
      onLift(value.coerceIn(0f, 1f))
    }

    private fun move(to: Float, ms: Long, then: () -> Unit = {}) {
      mover?.cancel()
      mover = ValueAnimator.ofFloat(lift, to).also { animator ->
        animator.duration = ms
        animator.interpolator = if (to < 0f) AccelerateInterpolator() else DecelerateInterpolator(1.6f)
        animator.addUpdateListener { lifted(it.animatedValue as Float) }
        animator.addListener(object : AnimatorListenerAdapter() {
          private var cancelled = false
          override fun onAnimationCancel(animation: Animator) { cancelled = true }
          override fun onAnimationEnd(animation: Animator) { if (!cancelled) then() }
        })
        animator.start()
      }
    }

    /** All the way up: the alarm is over. */
    private fun raise() {
      if (raised) return
      raised = true
      held = false
      performHapticFeedback(HapticFeedbackConstants.LONG_PRESS)
      move(1f, 420L)
      ValueAnimator.ofFloat(0f, 1f).also {
        it.duration = 1500L
        it.addUpdateListener { a -> cheer = a.animatedValue as Float }
        it.start()
      }
      onRaised()
    }

    fun sink(then: () -> Unit) {
      raised = true
      held = false
      move(-0.28f, 700L, then)
    }

    @SuppressLint("ClickableViewAccessibility")
    override fun onTouchEvent(event: MotionEvent): Boolean {
      if (raised) return true
      when (event.actionMasked) {
        MotionEvent.ACTION_DOWN -> {
          // A sleepy finger need not find the sun exactly.
          val near = scene.sunRadius * 3.2f
          if (abs(event.x - width / 2f) > near || abs(event.y - scene.sunY(lift)) > near) return true
          mover?.cancel()
          held = true
          heldAt = event.y
          liftAt = lift
        }
        MotionEvent.ACTION_MOVE -> if (held) {
          lifted((liftAt + (heldAt - event.y) / scene.travel).coerceIn(0f, 1f))
          if (lift > 0.9f) raise()
        }
        MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> if (held) {
          held = false
          when {
            lift > 0.55f && event.actionMasked == MotionEvent.ACTION_UP -> raise()
            // Only touched: it jumps a little, to show the way.
            lift < 0.03f -> move(0.16f, 220L) { move(0f, 420L) }
            else -> move(0f, 380L)
          }
        }
      }
      return true
    }
  }

  companion object {
    /** How long the morning stays once the alarm is stopped. */
    private const val MORNING_MS = 2600L
    private const val EXTRA_NAME = "expo.modules.athan.ALARM_NAME"
    private const val EXTRA_DETAIL = "expo.modules.athan.ALARM_DETAIL"
    private const val EXTRA_UNTIL = "expo.modules.athan.ALARM_UNTIL"
    private const val EXTRA_TARGET = "expo.modules.athan.ALARM_TARGET"
    private const val EXTRA_STOP = "expo.modules.athan.ALARM_STOP_LABEL"
    private const val EXTRA_SNOOZE = "expo.modules.athan.ALARM_SNOOZE_LABEL"
    private const val EXTRA_RAISE = "expo.modules.athan.ALARM_RAISE_LABEL"
    private const val EXTRA_GREETING = "expo.modules.athan.ALARM_GREETING"

    /** How light it is outside by the hour: night, then dawn, and dusk again. */
    private fun baseNow(): Float {
      val hour = Calendar.getInstance().run { get(Calendar.HOUR_OF_DAY) + get(Calendar.MINUTE) / 60f }
      return when {
        hour < 5.75f || hour >= 19.5f -> 0f
        hour < 7.5f -> 0.5f * (hour - 5.75f) / 1.75f
        hour < 17.5f -> 0.5f
        else -> 0.5f * (19.5f - hour) / 2f
      }
    }

    internal fun intent(context: Context, entry: AlarmEntry, target: Long, labels: AlarmLabels): Intent =
      Intent(context, AlarmActivity::class.java)
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_USER_ACTION)
        .putExtra(EXTRA_NAME, entry.name)
        .putExtra(EXTRA_DETAIL, entry.detail)
        .putExtra(EXTRA_UNTIL, entry.until)
        .putExtra(EXTRA_TARGET, target)
        .putExtra(EXTRA_STOP, labels.stop)
        .putExtra(EXTRA_SNOOZE, entry.snoozeLabel)
        .putExtra(EXTRA_RAISE, labels.raise)
        .putExtra(EXTRA_GREETING, labels.greeting)
  }
}
