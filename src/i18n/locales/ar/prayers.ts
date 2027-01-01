/** Prayer times, their alerts and the athan. Times are shown as «05:04» (24-hour, Latin digits, like the app's time fields). */
export default {
  title: 'مواقيت الصلاة',
  storageError: 'تعذّر حفظ إعدادات المواقيت على جهازك. ستُعاد المحاولة تلقائيًا.',
  names: { fajr: 'الفجر', sunrise: 'الشروق', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' },
  /** The prayer with its noun, for sentences: «صلاة الظهر»; sunrise is not a prayer. */
  prayerOf: { fajr: 'صلاة الفجر', sunrise: 'الشروق', dhuhr: 'صلاة الظهر', asr: 'صلاة العصر', maghrib: 'صلاة المغرب', isha: 'صلاة العشاء' },
  location: {
    /** Above the place's name. */
    label: 'الموقع',
    change: 'تغيير',
    changeLabel: 'تغيير الموقع: {{place}}',
    /** A position found by GPS with no bundled city near. */
    current: 'موقعي الحالي',
    /** A position found by GPS outside the bundled cities: «قرب أكادير». */
    near: 'قرب {{city}}',
    emptyTitle: 'حدّد موقعك',
    emptyText: 'تُحسب المواقيت على هاتفك، ولا يرسل التطبيق موقعك إلى أي جهة.',
    useMine: 'استخدام موقعي',
    chooseCity: 'اختيار مدينة',
    locating: 'جارٍ تحديد موقعك…',
    denied: 'لم تمنح التطبيق إذن الوصول إلى موقعك. اختر مدينتك من القائمة أو فعّل الإذن من إعدادات الهاتف.',
    failed: 'تعذّر تحديد موقعك. أعد المحاولة، أو اختر مدينتك من القائمة.',
    sheetTitle: 'موقعك',
    sheetSubtitle: 'اختر مدينة أو استخدم موقعك الدقيق لحساب المواقيت.',
    searchLabel: 'البحث عن مدينة',
    searchPlaceholder: 'ابحث باسم المدينة أو الجماعة',
    empty: 'لم نعثر على مدينة بهذا الاسم. جرّب «استخدام موقعي».',
    morocco: 'المغرب',
    /** The smaller Moroccan towns, each with its province. */
    towns: 'بلدات أخرى في المغرب',
    others: 'مدن أخرى',
    /** Under the place's name when it came from the phone, and the button that takes it again. */
    fromPhone: 'بحسب موقع الهاتف',
    renew: 'تحديث موقعي',
    /** In place of `fromPhone` while the place follows the phone. */
    following: 'يتبع موقع هاتفك',
    /** The switch that has the place change by itself when the user travels. */
    follow: {
      title: 'تحديث الموقع تلقائيًا',
      about: 'تتغيّر المواقيت وحدها عندما تنتقل إلى مدينة أخرى.',
      /** On, and allowed only while the app is open. */
      open: 'تتغيّر المواقيت كلما فتحت التطبيق في مدينة أخرى. ولتتغيّر وهو مغلق، اختر «السماح طوال الوقت».',
      allow: 'السماح والتطبيق مغلق',
      /** On, and allowed always. */
      always: 'تتغيّر المواقيت والأذان والتنبيهات عندما تنتقل إلى مدينة أخرى، ولو كان التطبيق مغلقًا.',
      /** On, but the phone no longer lets the app know where it is. */
      none: 'لم يعد التطبيق يستطيع معرفة موقعك. اسمح له بذلك من إعدادات الهاتف.',
      settings: 'إعدادات الهاتف',
    },
  },
  next: {
    /** Above the next prayer's name. */
    label: 'الصلاة القادمة',
    sunriseLabel: 'الشروق القادم',
    /** Before the countdown «2:14:05». */
    in: 'بعد',
    /** Spoken: «العصر الساعة 15:33، بعد 2:14:05». */
    spoken: '{{prayer}} الساعة {{time}}، بعد {{countdown}}',
  },
  /** Browsing the times of other days, a week at a time. */
  week: {
    previous: 'الأسبوع السابق',
    next: 'الأسبوع التالي',
    /** Short weekday names over the day numbers, from Sunday (d0) to Saturday (d6). */
    days: { d0: 'أحد', d1: 'اثنين', d2: 'ثلاثاء', d3: 'أربعاء', d4: 'خميس', d5: 'جمعة', d6: 'سبت' },
    /** Spoken label of today's day: «اليوم، الأحد 11 أكتوبر». */
    todayLabel: 'اليوم، {{date}}',
    today: 'اليوم',
    backToToday: 'العودة إلى اليوم',
  },
  /** The last row of the prayer times, to their settings. */
  settingsLink: { title: 'إعدادات الصلاة', detail: 'التنبيهات والأذان وطريقة الحساب' },
  /** The qibla from the place of the prayer times: a compass whose rose turns under a mihrab. */
  qibla: {
    title: 'القبلة',
    /** Under «القبلة», on the row that opens its page. */
    link: 'نحو {{wind}}',
    /** At rest: where the qibla lies, by the eight winds. */
    towards: 'القبلة نحو {{wind}}',
    winds: {
      n: 'الشمال', ne: 'الشمال الشرقي', e: 'الشرق', se: 'الجنوب الشرقي',
      s: 'الجنوب', sw: 'الجنوب الغربي', w: 'الغرب', nw: 'الشمال الغربي',
    },
    /** Under the compass: its bearing from true north, and the distance to Makkah. */
    where: 'بزاوية ⁦{{bearing}}°⁩ من الشمال الجغرافي، وتبعد مكة المكرمة {{distance, number}} كم',
    /** Spoken for the compass at rest. */
    spoken: 'بوصلة القبلة. الاتجاه: {{wind}}، والزاوية بالدرجات من الشمال: {{bearing}}',
    /** The letters of the four winds on the rose. */
    letters: { n: 'ش', e: 'ق', s: 'ج', w: 'غ' },
    start: 'تشغيل البوصلة',
    stop: 'إيقاف البوصلة',
    starting: 'جارٍ تشغيل البوصلة…',
    /** With the compass on: which way to turn, and by how much. */
    right: 'استدر يمينًا ⁦{{degrees}}°⁩',
    left: 'استدر يسارًا ⁦{{degrees}}°⁩',
    facing: 'أنت متّجه إلى القبلة',
    /** With the compass on: where the phone's top points, to compare with another compass. */
    phone: 'يتجه هاتفك إلى ⁦{{degrees}}°⁩ ({{wind}})',
    how: 'شغّل البوصلة، ثم استدر حتى يصبح رمز الكعبة أسفل المحراب.',
    flat: 'أمسك هاتفك أفقيًا، بعيدًا عن المعادن والمغناطيس.',
    /** Where the phone cannot say whether its compass is calibrated. */
    flatCalibrate: 'أمسك هاتفك أفقيًا، بعيدًا عن المعادن والمغناطيس. إذا بدا الاتجاه غير صحيح، حرّك الهاتف في الهواء على شكل الرقم 8 لمعايرة البوصلة.',
    calibrate: 'تحتاج البوصلة إلى معايرة. حرّك هاتفك في الهواء على شكل الرقم 8.',
    /** On Android without the app's own compass (in Expo Go), Expo's works only with the location permission. */
    denied: 'تحتاج البوصلة إلى إذن الوصول إلى الموقع. فعّله من إعدادات الهاتف ثم أعد المحاولة.',
    settings: 'فتح إعدادات الهاتف',
    unavailable: 'تعذّر الحصول على قراءة من البوصلة. قد لا يتوفر في هاتفك مستشعر للاتجاه.',
    phoneOnly: 'البوصلة متوفرة في تطبيق الهاتف.',
  },
  today: {
    /** Spoken label of a row: «العصر 15:33، أذان قصير». */
    row: '{{prayer}} {{time}}، {{alert}}',
    current: 'الوقت الحالي',
    alertLabel: 'تنبيه {{prayer}}: {{alert}}',
    /** In a row's spoken label while alerts are turned off. */
    alertsOff: 'التنبيهات متوقفة',
  },
  /** «٢٨ ربيع الآخر ١٤٤٨ هـ»; the year comes formatted without a thousands separator. */
  hijri: '{{day, number}} {{month}} {{year}} هـ',
  /** Over «اليوم»: «الخميس، 22 رجب». */
  hijriDay: '{{weekday}}، {{day, number}} {{month}}',
  hijriMonths: {
    m1: 'محرم', m2: 'صفر', m3: 'ربيع الأول', m4: 'ربيع الآخر', m5: 'جمادى الأولى', m6: 'جمادى الآخرة',
    m7: 'رجب', m8: 'شعبان', m9: 'رمضان', m10: 'شوال', m11: 'ذو القعدة', m12: 'ذو الحجة',
  },
  alerts: {
    enable: 'التنبيه عند دخول الوقت',
    phoneOnly: 'التنبيهات متوفرة في تطبيق الهاتف.',
    permissionDenied: 'الإشعارات غير مفعّلة للتطبيق. فعّلها من إعدادات الهاتف ثم أعد المحاولة.',
    unavailable: 'تعذّر إعداد التنبيهات على هذا الجهاز.',
    syncFailed: 'تعذّر جدولة بعض التنبيهات. افتح هذه الصفحة لاحقًا لإعادة المحاولة.',
    noLocation: 'حدّد موقعك أولًا لتصلك التنبيهات.',
    kinds: { off: 'بلا تنبيه', notify: 'إشعار', takbir: 'تكبير', full: 'الأذان كاملًا' },
    /** The same over their columns, where every prayer's alert is set. */
    short: { off: 'بلا', notify: 'إشعار', takbir: 'تكبير', full: 'أذان' },
    details: {
      off: 'لن يصلك تنبيه عند دخول هذا الوقت.',
      notify: 'إشعار بنغمة الهاتف المعتادة.',
      takbir: 'إشعار بصوت التكبير: الله أكبر، الله أكبر.',
      full: 'يُشغَّل الأذان كاملًا وتظهر شاشته، ويمكنك إيقافه متى شئت.',
      /** Expo Go, iOS or the web: the whole athan needs the installed Android app. */
      fullFallback: 'يتطلب تطبيق أندرويد المثبّت. سيُشغَّل التكبير هنا بدلًا من الأذان الكامل.',
    },
    sheetTitle: 'تنبيه {{prayer}}',
    /** In a prayer's alert sheet while alerts are off. */
    offNote: 'التنبيهات متوقفة. اختيار تنبيه هنا يفعّل تنبيهات جميع الصلوات وفق إعداداتها.',
    voice: 'صوت الأذان كاملًا',
    takbirSound: 'صوت التكبير',
    /** Over the takbir's and the athan's sounds, the athan's screen and the reminder before. */
    sounds: 'الأذان والتذكير',
    /** A switch; once on, the lengths below it. */
    before: 'تذكير قبل الوقت',
    /** Spoken name of the lengths. */
    beforeLength: 'المدة بين التذكير ووقت الصلاة',
    /** A length of the reminder before: «١٠ دقائق». */
    beforeChip_zero: 'بلا تذكير',
    beforeChip_one: 'دقيقة',
    beforeChip_two: 'دقيقتان',
    beforeChip_few: '{{count, number}} دقائق',
    beforeChip_many: '{{count, number}} دقيقة',
    beforeChip_other: '{{count, number}} دقيقة',
    channels: { alerts: 'تنبيهات الصلاة', takbir: 'التكبير: {{voice}}', full: 'الأذان كاملًا' },
  },
  notification: {
    title: { fajr: 'حان وقت صلاة الفجر', sunrise: 'أشرقت الشمس', dhuhr: 'حان وقت صلاة الظهر', asr: 'حان وقت صلاة العصر', maghrib: 'حان وقت صلاة المغرب', isha: 'حان وقت صلاة العشاء' },
    /** «05:04 · الدار البيضاء». */
    body: '{{time}} · {{place}}',
    /** Sunrise ends the time of Fajr. */
    sunriseBody: 'انتهى وقت صلاة الفجر · {{time}}',
    before_zero: '{{prayer}} الآن',
    before_one: '{{prayer}} بعد دقيقة',
    before_two: '{{prayer}} بعد دقيقتين',
    before_few: '{{prayer}} بعد {{count, number}} دقائق',
    before_many: '{{prayer}} بعد {{count, number}} دقيقة',
    before_other: '{{prayer}} بعد {{count, number}} دقيقة',
    /** The button on the whole athan's notification. */
    stop: 'إيقاف الأذان',
    /** Sent a day before the scheduled alerts end, in an app not opened for weeks. */
    renewTitle: 'تنبيهات الصلاة توشك أن تتوقف',
    renewBody: 'افتح «قرآني» لتستمر تنبيهات الصلاة في الأيام القادمة.',
  },
  voices: {
    title: 'صوت الأذان كاملًا',
    subtitle: 'يُشغَّل هذا الصوت للصلوات التي اخترت لها «الأذان كاملًا». يمكنك الاستماع إلى بدايته هنا.',
    play: 'استماع',
    stop: 'إيقاف',
    playLabel: 'الاستماع إلى {{voice}}',
    stopLabel: 'إيقاف {{voice}}',
    playFailed: 'تعذّر تشغيل المقطع. أعد المحاولة.',
    /** A recording that does not come with the app: fetched once, when it is chosen. */
    download: {
      /** After the source, under a voice not on the phone yet. */
      absent: 'يُنزَّل عند اختياره',
      downloading: 'جارٍ التنزيل…',
      failed: 'لم يُنزَّل',
      note: 'جارٍ تنزيل الأذان. إلى أن يكتمل، يُشغَّل أذان مكة المكرمة.',
      failedNote: 'تعذّر تنزيل الأذان. تحقق من اتصالك ثم أعد المحاولة. إلى ذلك الحين يُشغَّل أذان مكة المكرمة.',
    },
    /** The voices in groups, the athans of the three mosques first. */
    groups: { mosques: 'الحرمان والأقصى', muezzins: 'بأصوات المؤذنين' },
    makkah: { name: 'المسجد الحرام', source: 'أذان مكة المكرمة · ثلاث دقائق ونصف' },
    madinah: { name: 'المسجد النبوي', source: 'أذان المدينة المنورة · ثلاث دقائق ونصف' },
    aqsa: { name: 'المسجد الأقصى', source: 'أذان القدس · أربع دقائق' },
    alafasy: { name: 'مشاري راشد العفاسي', source: 'الكويت · أربع دقائق' },
    alafasy2: { name: 'مشاري راشد العفاسي، أذان آخر', source: 'الكويت · ثلاث دقائق ونصف' },
    nufais: { name: 'أحمد النفيس', source: 'الكويت · ثلاث دقائق' },
    zahrani: { name: 'منصور الزهراني', source: 'السعودية · دقيقتان' },
    qatami: { name: 'ناصر القطامي', source: 'السعودية · دقيقتان' },
    dosari: { name: 'ياسر الدوسري', source: 'السعودية · ثلاث دقائق' },
    kurdi: { name: 'أحمد الكوردي', source: 'ثلاث دقائق' },
    abdulbasit: { name: 'عبد الباسط عبد الصمد', source: 'مصر · تسجيل قديم · ثلاث دقائق' },
    ozcan: { name: 'حافظ مصطفى أوزجان', source: 'تركيا · أربع دقائق' },
  },
  /** The takbir notification's sounds: «الله أكبر، الله أكبر» from each voice, and a single takbir. */
  takbirs: {
    title: 'صوت التكبير',
    subtitle: 'يُشغَّل مع إشعار «تكبير» عند دخول وقت الصلاة.',
    /** A takbir alone, before the voices. */
    single: { name: 'تكبيرة واحدة', source: '«الله أكبر» مرة واحدة · ست ثوانٍ' },
    makkah: { name: 'المسجد الحرام', source: 'من أذان مكة المكرمة' },
    madinah: { name: 'المسجد النبوي', source: 'من أذان المدينة المنورة' },
    aqsa: { name: 'المسجد الأقصى', source: 'من أذان القدس' },
    alafasy: { name: 'مشاري راشد العفاسي', source: 'الكويت' },
    alafasy2: { name: 'مشاري راشد العفاسي، أذان آخر', source: 'الكويت' },
    nufais: { name: 'أحمد النفيس', source: 'الكويت' },
    zahrani: { name: 'منصور الزهراني', source: 'السعودية' },
    qatami: { name: 'ناصر القطامي', source: 'السعودية' },
    dosari: { name: 'ياسر الدوسري', source: 'السعودية' },
    kurdi: { name: 'أحمد الكوردي', source: 'من أذانه' },
    abdulbasit: { name: 'عبد الباسط عبد الصمد', source: 'مصر' },
    ozcan: { name: 'حافظ مصطفى أوزجان', source: 'تركيا' },
  },
  /** Sending an alert now, to see and hear it without waiting for a prayer. */
  test: {
    heading: 'تجربة التنبيه',
    detail: 'يصلك التنبيه بعد {{seconds, number}} ثوانٍ كما يصل في وقت الصلاة.',
    /** With the Android app: the whole athan opens its screen on a locked phone. */
    detailScreen: 'يصلك التنبيه بعد {{seconds, number}} ثوانٍ كما يصل في وقت الصلاة. أقفل الشاشة لترى شاشة الأذان.',
    takbir: 'تجربة التكبير',
    /** iOS: alerts there are plain notifications. */
    notify: 'تجربة الإشعار',
    full: 'تجربة الأذان كاملًا',
    stop: 'إيقاف الأذان',
    sent: 'أُرسل التنبيه، ويصلك بعد {{seconds, number}} ثوانٍ.',
    failed: 'تعذّر إرسال التنبيه. تأكّد من السماح بالإشعارات ثم أعد المحاولة.',
    /** Title of a test notification: «تجربة: حان وقت صلاة العصر». */
    title: 'تجربة: {{title}}',
  },
  reliability: {
    exact: 'اسمح للتطبيق بضبط المنبّهات لتصلك التنبيهات في مواعيدها.',
    exactAction: 'السماح بالمنبّهات',
    screen: 'فعّل إشعارات ملء الشاشة لتظهر شاشة الأذان حتى عندما يكون الهاتف مقفلًا.',
    screenAction: 'السماح بالشاشة الكاملة',
    battery: 'قد يؤخّر وضع توفير البطارية التنبيهات أو يمنعها. استثنِ التطبيق من قيوده.',
    batteryAction: 'إعدادات البطارية',
    silent: 'في الوضع الصامت أو وضع «عدم الإزعاج»، يصلك إشعار دون تشغيل الأذان الكامل. أما عند تجربة التنبيه، فيُشغَّل الأذان حتى في هذين الوضعين.',
  },
  calculation: {
    title: 'طريقة الحساب',
    method: 'الطريقة',
    madhab: 'وقت العصر',
    madhabs: { shafi: 'الجمهور', hanafi: 'الحنفية' },
    madhabDetail: { shafi: 'إذا صار ظل الشيء مثله', hanafi: 'إذا صار ظل الشيء مثليه' },
    adjustments: 'تعديل الدقائق',
    adjustmentsNone: 'بلا تعديل',
    /** «الفجر +2، العشاء −1». */
    adjustmentItem: '{{prayer}} {{minutes}}',
    adjustmentsTitle: 'تعديل المواقيت',
    adjustmentsSubtitle: 'قدّم المواقيت أو أخّرها لتوافق توقيت مسجدك.',
    /** Signed minutes, kept left to right: «+2 د», «−1 د». */
    minutes: '{{minutes}} د',
    later: 'تأخير {{prayer}} دقيقة',
    earlier: 'تقديم {{prayer}} دقيقة',
    reset: 'إلغاء التعديلات',
    hijri: 'التاريخ الهجري',
    hijriDetail: 'يُحدَّد بالحساب، وقد يختلف بيوم عن التاريخ المعلن رسميًا.',
    hijriLater: 'زيادة يوم على التاريخ الهجري',
    hijriEarlier: 'إنقاص يوم من التاريخ الهجري',
    methodsTitle: 'طريقة الحساب',
  },
  methods: {
    habous: { name: 'وزارة الأوقاف المغربية', detail: 'الفجر ١٩°، العشاء ١٧°، مع تعديلات الوزارة' },
    algeria: { name: 'وزارة الشؤون الدينية الجزائرية', detail: 'الفجر ١٨°، العشاء ١٧°' },
    tunisia: { name: 'وزارة الشؤون الدينية التونسية', detail: 'الفجر ١٨°، العشاء ١٨°' },
    france: { name: 'اتحاد المنظمات الإسلامية في فرنسا', detail: 'الفجر ١٢°، العشاء ١٢°' },
    mwl: { name: 'رابطة العالم الإسلامي', detail: 'الفجر ١٨°، العشاء ١٧°' },
    egyptian: { name: 'الهيئة المصرية العامة للمساحة', detail: 'الفجر ١٩٫٥°، العشاء ١٧٫٥°' },
    ummAlQura: { name: 'أم القرى، مكة المكرمة', detail: 'الفجر ١٨٫٥°، العشاء بعد المغرب بـ٩٠ دقيقة' },
    dubai: { name: 'دبي', detail: 'الفجر ١٨٫٢°، العشاء ١٨٫٢°، مع تعديلات' },
    qatar: { name: 'قطر', detail: 'الفجر ١٨°، العشاء بعد المغرب بـ٩٠ دقيقة' },
    kuwait: { name: 'الكويت', detail: 'الفجر ١٨°، العشاء ١٧٫٥°' },
    karachi: { name: 'جامعة العلوم الإسلامية، كراتشي', detail: 'الفجر ١٨°، العشاء ١٨°' },
    turkey: { name: 'رئاسة الشؤون الدينية التركية', detail: 'الفجر ١٨°، العشاء ١٧°، مع تعديلات' },
    singapore: { name: 'سنغافورة وماليزيا وإندونيسيا', detail: 'الفجر ٢٠°، العشاء ١٨°' },
    northAmerica: { name: 'الجمعية الإسلامية لأمريكا الشمالية', detail: 'الفجر ١٥°، العشاء ١٥°' },
    moonsighting: { name: 'لجنة رؤية الهلال', detail: 'الفجر ١٨°، العشاء ١٨°، مع تعديلات فصلية' },
    tehran: { name: 'معهد الجيوفيزياء، جامعة طهران', detail: 'الفجر ١٧٫٧°، العشاء ١٤°، المغرب ٤٫٥°' },
  },
  /** The whole athan's screen over the lock screen, and the page that designs it. */
  screen: {
    /** The row in the alerts card, and the page's title. */
    title: 'شاشة الأذان',
    subtitle: 'تظهر عند تشغيل الأذان الكامل حتى والهاتف مقفل. اختر الخلفية وتأثير الحركة.',
    /** Above the prayer's name on the screen: «حان وقت صلاة / العصر». */
    heading: 'حان وقت صلاة',
    previewLabel: 'معاينة شاشة الأذان',
    preview: 'معاينة بملء الشاشة',
    previewHint: 'عاين شاشة الأذان كما ستظهر، دون تشغيل الصوت.',
    previewFailed: 'تعذّر فتح الشاشة. أعد المحاولة.',
    /** The button of the preview, which plays nothing. */
    close: 'إغلاق',
    background: 'الخلفية',
    backgrounds: {
      makkah_night: 'المسجد الحرام ليلًا',
      makkah_day: 'الكعبة المشرفة',
      madinah: 'المسجد النبوي',
      madinah_night: 'المسجد النبوي ليلًا',
      aqsa: 'قبة الصخرة',
      hassan2: 'مسجد الحسن الثاني',
      koutoubia: 'جامع الكتبية',
      green: 'أخضر',
      night: 'كحلي',
    },
    dim: 'تعتيم الخلفية',
    dims: { light: 'خفيف', medium: 'متوسط', strong: 'قوي' },
    motion: 'الحركة',
    motions: { pulse: 'نبض', glow: 'توهّج', none: 'بلا حركة' },
    date: 'التاريخ الهجري',
    dateDetail: 'تحت وقت الصلاة.',
    unavailable: 'تتوفر شاشة الأذان في تطبيق أندرويد المثبّت.',
  },
  /** The prayer times notification, always shown (Android app). */
  /** The prayer times widget on the phone's home screen (Android). */
  widget: {
    title: 'أدوات الشاشة الرئيسية',
    add: 'مواقيت الصلاة',
    detail: 'الصلاة القادمة والوقت المتبقي لها ومواقيت اليوم.',
    small: 'الصلاة القادمة',
    smallDetail: 'أداة صغيرة: الصلاة القادمة ووقتها والوقت المتبقي.',
    wird: 'ورد اليوم',
    wirdDetail: 'وردك من القرآن اليوم وأيام مواظبتك.',
    /** The wird widget's words (it is drawn by the phone: every word is given to it). */
    wirdWidget: {
      due: 'ورد اليوم',
      overdue: 'ورد فائت',
      done: 'أتممت ورد اليوم',
      doneTitle: 'تقبّل الله منك',
      /** Nothing is due on the day shown. */
      free: 'لا ورد مقرر اليوم',
      /** Under it, what comes next: «ختمتي · 15 نونبر». */
      next: '{{name}} · {{date}}',
    },
    /** When the launcher cannot be asked to add it. */
    manual: 'اضغط مطولًا على موضع فارغ في الشاشة الرئيسية، ثم اختر «الأدوات»، وابحث عن «قرآني».',
  },
  timesNotification: {
    title: 'إشعار المواقيت',
    label: 'المواقيت في الإشعارات',
    detail: 'إشعار ثابت يعرض مواقيت اليوم والصلاة القادمة والوقت المتبقي لها.',
    /** Without exact alarms, Android may refresh it up to ten minutes late, so it hides the countdown. */
    exact: 'اسمح للتطبيق بضبط المنبّهات ليُحدَّث الإشعار عند دخول كل وقت ويعرض الوقت المتبقي للصلاة القادمة.',
    /** Its notification channel, in the system settings. */
    channel: 'مواقيت الصلاة',
    /** Before the date, after Isha, when it shows the next day's times. */
    tomorrow: 'غدًا',
    /** The live countdown to the next prayer; %s is the time left, «1:23:45». */
    countdown: 'بعد %s',
  },
  countries: {
    MA: 'المغرب', SA: 'السعودية', EG: 'مصر', DZ: 'الجزائر', TN: 'تونس', LY: 'ليبيا', MR: 'موريتانيا', SN: 'السنغال',
    SD: 'السودان', PS: 'فلسطين', JO: 'الأردن', LB: 'لبنان', SY: 'سوريا', IQ: 'العراق', KW: 'الكويت', BH: 'البحرين',
    QA: 'قطر', AE: 'الإمارات', OM: 'عُمان', YE: 'اليمن', TR: 'تركيا', FR: 'فرنسا', BE: 'بلجيكا', NL: 'هولندا',
    ES: 'إسبانيا', IT: 'إيطاليا', CH: 'سويسرا', DE: 'ألمانيا', GB: 'المملكة المتحدة', SE: 'السويد', CA: 'كندا',
    US: 'الولايات المتحدة', ID: 'إندونيسيا', MY: 'ماليزيا',
  },
  cities: {
    casablanca: 'الدار البيضاء', rabat: 'الرباط', sale: 'سلا', temara: 'تمارة', skhirate: 'الصخيرات', tamesna: 'تامسنا', tamansourt: 'تامنصورت',
    kenitra: 'القنيطرة', mohammedia: 'المحمدية', bouznika: 'بوزنيقة', benslimane: 'بنسليمان', fes: 'فاس', meknes: 'مكناس',
    marrakesh: 'مراكش', tangier: 'طنجة', tetouan: 'تطوان', martil: 'مرتيل', mdiq: 'المضيق', fnideq: 'الفنيدق',
    asilah: 'أصيلة', larache: 'العرائش', ksarElKebir: 'القصر الكبير', chefchaouen: 'شفشاون', ouezzane: 'وزان',
    alHoceima: 'الحسيمة', imzouren: 'إمزورن', nador: 'الناظور', driouch: 'الدريوش', zaio: 'زايو', berkane: 'بركان',
    ahfir: 'أحفير', oujda: 'وجدة', jerada: 'جرادة', taourirt: 'تاوريرت', guercif: 'جرسيف', taza: 'تازة',
    taounate: 'تاونات', sefrou: 'صفرو', ifrane: 'إفران', azrou: 'أزرو', boulemane: 'بولمان', missour: 'ميسور',
    midelt: 'ميدلت', khenifra: 'خنيفرة', khemisset: 'الخميسات', tiflet: 'تيفلت', sidiKacem: 'سيدي قاسم',
    sidiSlimane: 'سيدي سليمان', soukElArbaa: 'سوق الأربعاء الغرب', settat: 'سطات', berrechid: 'برشيد',
    elJadida: 'الجديدة', sidiBennour: 'سيدي بنور', safi: 'آسفي', youssoufia: 'اليوسفية', benGuerir: 'ابن جرير',
    kelaaSraghna: 'قلعة السراغنة', khouribga: 'خريبكة', ouedZem: 'وادي زم', beniMellal: 'بني ملال',
    fquihBenSalah: 'الفقيه بن صالح', kasbaTadla: 'قصبة تادلة', azilal: 'أزيلال', chichaoua: 'شيشاوة',
    essaouira: 'الصويرة', agadir: 'أكادير', inezgane: 'إنزكان', aitMelloul: 'أيت ملول', taroudant: 'تارودانت',
    tiznit: 'تيزنيت', sidiIfni: 'سيدي إفني', guelmim: 'كلميم', tanTan: 'طانطان', assa: 'أسا', tata: 'طاطا',
    ouarzazate: 'ورزازات', zagora: 'زاكورة', tinghir: 'تنغير', errachidia: 'الرشيدية', figuig: 'فجيج',
    bouarfa: 'بوعرفة', laayoune: 'العيون', smara: 'السمارة', boujdour: 'بوجدور', dakhla: 'الداخلة',
    mecca: 'مكة المكرمة', medina: 'المدينة المنورة', riyadh: 'الرياض', jeddah: 'جدة', cairo: 'القاهرة',
    alexandria: 'الإسكندرية', algiers: 'الجزائر العاصمة', oran: 'وهران', constantine: 'قسنطينة', tunis: 'تونس العاصمة',
    sfax: 'صفاقس', tripoli: 'طرابلس', nouakchott: 'نواكشوط', dakar: 'داكار', khartoum: 'الخرطوم', jerusalem: 'القدس',
    gaza: 'غزة', amman: 'عمّان', beirut: 'بيروت', damascus: 'دمشق', baghdad: 'بغداد', kuwait: 'مدينة الكويت',
    manama: 'المنامة', doha: 'الدوحة', abuDhabi: 'أبوظبي', dubai: 'دبي', muscat: 'مسقط', sanaa: 'صنعاء',
    istanbul: 'إسطنبول', paris: 'باريس', marseille: 'مرسيليا', lyon: 'ليون', toulouse: 'تولوز', montpellier: 'مونبلييه',
    bordeaux: 'بوردو', lille: 'ليل', nice: 'نيس', strasbourg: 'ستراسبورغ', brussels: 'بروكسل', antwerp: 'أنتويرب',
    amsterdam: 'أمستردام', rotterdam: 'روتردام', madrid: 'مدريد', barcelona: 'برشلونة', valencia: 'فالنسيا',
    seville: 'إشبيلية', malaga: 'مالقة', granada: 'غرناطة', murcia: 'مرسية', rome: 'روما', milan: 'ميلانو',
    turin: 'تورينو', bologna: 'بولونيا', geneva: 'جنيف', berlin: 'برلين', frankfurt: 'فرانكفورت', london: 'لندن',
    stockholm: 'ستوكهولم', montreal: 'مونتريال', toronto: 'تورونتو', newYork: 'نيويورك', jakarta: 'جاكرتا',
    kualaLumpur: 'كوالالمبور',
  },
} as const;
