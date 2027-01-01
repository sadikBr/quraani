/** The user's own alarms: with a prayer («30 دقيقة قبل الفجر»), or at an hour. They ring as an alarm clock does. */
export default {
  title: 'المنبّه',
  /** What an alarm without a name is called, on its screen and its notification. */
  defaultName: 'منبّه',
  storageError: 'تعذّر تسجيل المنبّهات على جهازك. ستُعاد المحاولة تلقائيًا.',
  phoneOnly: 'المنبّه متوفر في تطبيق أندرويد.',
  /** The line on the prayers' page that opens the alarms. */
  link: { none: 'منبّه يتبع مواقيت الصلاة، أو في ساعة محددة', next: '{{time}}، {{when}}' },
  /** «30 دقيقة قبل الفجر». */
  before: '{{duration}} قبل {{prayer}}', after: '{{duration}} بعد {{prayer}}', at: 'عند {{prayer}}',
  /** A length of time; `plain` stands on its own, `after` comes after «بعد» (the dual changes). */
  duration: {
    plain: {
      hours_zero: '{{count, number}} ساعة', hours_one: 'ساعة', hours_two: 'ساعتان', hours_few: '{{count, number}} ساعات', hours_many: '{{count, number}} ساعة', hours_other: '{{count, number}} ساعة',
      minutes_zero: '{{count, number}} دقيقة', minutes_one: 'دقيقة', minutes_two: 'دقيقتان', minutes_few: '{{count, number}} دقائق', minutes_many: '{{count, number}} دقيقة', minutes_other: '{{count, number}} دقيقة',
    },
    after: {
      days_zero: '{{count, number}} يوم', days_one: 'يوم', days_two: 'يومين', days_few: '{{count, number}} أيام', days_many: '{{count, number}} يومًا', days_other: '{{count, number}} يوم',
      hours_zero: '{{count, number}} ساعة', hours_one: 'ساعة', hours_two: 'ساعتين', hours_few: '{{count, number}} ساعات', hours_many: '{{count, number}} ساعة', hours_other: '{{count, number}} ساعة',
      minutes_zero: '{{count, number}} دقيقة', minutes_one: 'دقيقة', minutes_two: 'دقيقتين', minutes_few: '{{count, number}} دقائق', minutes_many: '{{count, number}} دقيقة', minutes_other: '{{count, number}} دقيقة',
    },
    /** «ساعة و15 دقيقة». */
    both: '{{hours}} و{{minutes}}',
  },
  in: 'بعد {{duration}}',
  workdays: 'من الاثنين إلى الجمعة',
  once: 'مرة واحدة', onceOn: 'مرة واحدة، {{day}}',
  next: {
    /** Over the time of the alarm that rings first, and what stands there when none is on. */
    label: 'المنبّه القادم', none: 'لا منبّه قادم', noneDetail: 'أضف منبّهًا، أو فعّل أحد منبّهاتك.',
  },
  add: 'منبّه جديد',
  list: 'منبّهاتك',
  /** Before the first alarm: two to begin with. */
  ideas: {
    title: 'ابدأ بأحدهما',
    fajr: { name: 'قبل الفجر', detail: '30 دقيقة قبل أذان الفجر، ويتغيّر الوقت مع الفجر كل يوم.' },
    work: { name: 'العمل', detail: 'في الساعة 8 صباحًا، من الاثنين إلى الجمعة.' },
  },
  form: {
    newTitle: 'منبّه جديد', editTitle: 'تعديل المنبّه',
    save: 'ضبط المنبّه',
    withPrayer: 'مع الصلاة', atHour: 'في ساعة محددة',
    prayer: 'الصلاة', side: 'قبل الصلاة أو بعدها',
    sideBefore: 'قبلها', sideAfter: 'بعدها',
    earlier: 'تقليل المدة', later: 'زيادة المدة',
    /** In place of the length when it is nothing: the alarm rings with the prayer. */
    exactly: 'عند الأذان', exactlySunrise: 'عند الشروق',
    hour: 'الساعة', days: 'الأيام',
    /** Under the days when none is chosen. */
    once: 'يرنّ مرة واحدة ثم يتوقف.',
    name: 'الاسم', sound: 'الصوت',
    soundNote: 'يبدأ الصوت خافتًا ثم يرتفع، ويُسمع حتى في الوضع الصامت.',
    vibrate: 'الاهتزاز',
    snooze: 'مدة الغفوة',
    remove: 'حذف المنبّه',
    passed: 'اختر وقتًا لم يمضِ بعد.',
  },
  sounds: {
    title: 'صوت المنبّه', subtitle: 'اضغط على الصوت لتسمعه.',
    groups: { yours: 'من هاتفك ومن الأذان', nature: 'من الطبيعة', tones: 'نغمات' },
    phone: { name: 'نغمة هاتفك', detail: 'نغمة المنبّه المضبوطة في إعدادات هاتفك' },
    /** {{name}} is the takbir chosen in the prayer settings: «المسجد الحرام». */
    takbir: { name: 'التكبير', detail: '{{name}}، من إعدادات الصلاة' },
    birds: { name: 'العصافير', detail: 'زقزقة مسجّلة في الطبيعة' },
    rooster: { name: 'الديك', detail: 'صياح ديك، يتكرّر كل 5 ثوانٍ' },
    waves: { name: 'أمواج البحر', detail: 'موج على شاطئ من الحصى' },
    stream: { name: 'الجدول', detail: 'ماء جارٍ في غابة، وهو أهدأ الأصوات' },
    /** Android's own open alarm tones, named here for how they go. */
    rising: { name: 'صاعدة', detail: 'نغمات ترتفع درجة بعد درجة' },
    calm: { name: 'هادئة', detail: 'ثلاث نغمات طويلة بطيئة' },
    warm: { name: 'دافئة', detail: 'نغمات منخفضة ناعمة' },
    lively: { name: 'نشيطة', detail: 'نغمات سريعة متلاحقة' },
    strong: { name: 'قوية', detail: 'لأصحاب النوم الثقيل' },
  },
  sure: {
    title: 'لتطمئن أنه سيوقظك',
    test: 'جرّب المنبّه بعد 10 ثوانٍ',
    tested: 'أقفل هاتفك الآن، وسيرنّ المنبّه بعد لحظات.',
    permission: 'الإشعارات غير مفعّلة، ولا تظهر شاشة المنبّه من دونها. فعّلها من إعدادات الهاتف.',
    volume: 'صوت المنبّهات منخفض في هاتفك. ارفعه حتى تسمع المنبّه.',
    volumeAction: 'إعدادات الصوت',
    screen: 'فعّل إشعارات ملء الشاشة لتظهر شاشة المنبّه والهاتف مقفل.',
    battery: 'قد يمنع توفير البطارية المنبّه من الرنين. استثنِ التطبيق من قيوده.',
    advice: 'أبقِ منبّه هاتفك مفعّلًا في الأيام الأولى، حتى تتأكد أن هذا المنبّه يوقظك.',
  },
  /** On the page while an alarm rings. */
  ringing: { title: 'المنبّه يرنّ الآن', stop: 'إيقاف المنبّه' },
  /** On the alarm's own screen over the lock screen, and its notifications. */
  screen: {
    stop: 'إيقاف',
    /** On its screen, a sun waits on the horizon: pulling it up stops the alarm. Then the greeting, in the morning. */
    raise: 'ارفع الشمس لإيقاف المنبّه', greeting: 'صباح الخير',
    /** The snooze button. */
    snooze_zero: 'غفوة {{count, number}} دقيقة', snooze_one: 'غفوة دقيقة', snooze_two: 'غفوة دقيقتين', snooze_few: 'غفوة {{count, number}} دقائق', snooze_many: 'غفوة {{count, number}} دقيقة', snooze_other: 'غفوة {{count, number}} دقيقة',
    /** What is left before the alarm's prayer. {left} is replaced on the phone: «0:28». */
    until: 'بقي على {{prayer}} {left}',
    /** {time} is replaced on the phone: «04:40». */
    snoozed: 'غفوة حتى {time}', cancel: 'إلغاء الغفوة',
    missed: 'رنّ المنبّه دون أن توقفه.',
    channel: 'المنبّه', status: 'الغفوة والمنبّهات الفائتة',
  },
} as const;
