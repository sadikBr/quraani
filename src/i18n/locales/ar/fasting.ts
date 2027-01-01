/** Voluntary fasting («صيام التطوع»): the recommended days, the days fasted, and the days of Ramadan to make up. */
export default {
  title: 'صيام التطوع',
  /** At the head of the page, over the day's name: «الصيام القادم», then «الخميس», then when. */
  next: 'الصيام القادم',
  today: 'اليوم',
  /** Under the day's name. */
  when_zero: 'اليوم',
  when_one: 'غدًا',
  when_two: 'بعد يومين',
  when_few: 'بعد {{count, number}} أيام',
  when_many: 'بعد {{count, number}} يومًا',
  when_other: 'بعد {{count, number}} يوم',
  /** The clasp under it, on the day itself. */
  mark: 'صمت اليوم',
  marked: 'سُجّل صيامك اليوم، تقبّل الله منك.',
  undo: 'تراجع',
  /** Why a day is fasted; listed after its name: «الخميس، من الأيام البيض». */
  why: {
    weekly: 'تُعرض فيه الأعمال',
    white: 'من الأيام البيض',
    shawwal: 'من الست من شوال',
    dhulHijjah: 'من عشر ذي الحجة',
    arafah: 'يوم عرفة',
    ashura: 'يوم عاشوراء',
    tasua: 'اليوم الذي قبل عاشوراء',
  },
  choose: {
    title: 'الأيام التي تصومها',
    detail: 'اختر ما تريد أن تصومه. تظهر أيامه في صفحة اليوم وفي هذا التقويم، ويصلك تذكير بها إن شئت.',
    /** Each kind of day: its name, which days they are, and the hadith about it. */
    weekly: { name: 'الاثنين والخميس', detail: 'قال النبي ﷺ: «تُعرض الأعمال يوم الاثنين والخميس، فأحب أن يُعرض عملي وأنا صائم». رواه الترمذي.' },
    white: { name: 'الأيام البيض', detail: 'الثالث عشر والرابع عشر والخامس عشر من كل شهر هجري. أوصى النبي ﷺ أبا ذر بصيامها. رواه الترمذي.' },
    shawwal: { name: 'الست من شوال', detail: 'قال النبي ﷺ: «من صام رمضان ثم أتبعه ستًا من شوال كان كصيام الدهر». رواه مسلم. تصومها متتابعة أو متفرقة في الشهر.' },
    dhulHijjah: { name: 'أول ذي الحجة', detail: 'الأيام الثمانية الأولى. قال النبي ﷺ: «ما من أيام العمل الصالح فيهن أحب إلى الله من هذه الأيام العشر». رواه الترمذي.' },
    arafah: { name: 'يوم عرفة', detail: 'التاسع من ذي الحجة، لغير الحاج. قال النبي ﷺ: «أحتسب على الله أن يكفّر السنة التي قبله والسنة التي بعده». رواه مسلم.' },
    ashura: { name: 'عاشوراء ويوم قبله', detail: 'التاسع والعاشر من المحرم. قال النبي ﷺ في صيام عاشوراء: «أحتسب على الله أن يكفّر السنة التي قبله». رواه مسلم.' },
  },
  reminder: {
    title: 'التذكير',
    detail: 'يصلك مساء اليوم السابق، لتنوي الصيام وتتسحّر.',
    /** While no days are chosen. */
    chooseFirst: 'اختر أولًا الأيام التي تصومها.',
    time: 'وقت التذكير',
    phoneOnly: 'التذكير متوفر في تطبيق الهاتف.',
    /** Name of the Android notification channel. */
    channel: 'تذكير صيام التطوع',
    /** On the evening before: «غدًا الخميس», then why it is fasted. */
    notification: 'غدًا {{day}}',
    body: 'يُستحب صيامه: {{why}}.',
  },
  calendar: {
    /** «رجب ١٤٤٨»; the year comes formatted. */
    month: '{{month}} {{year}}',
    previous: 'الشهر السابق',
    next: 'الشهر التالي',
    /** Under the month's name, in Ramadan. */
    ramadan: 'صيامه في سجلّ رمضان',
    /** Under the month's name, otherwise. */
    count_zero: 'لم تسجّل فيه صيامًا',
    count_one: 'صمت فيه يومًا واحدًا',
    count_two: 'صمت فيه يومين',
    count_few: 'صمت فيه {{count, number}} أيام',
    count_many: 'صمت فيه {{count, number}} يومًا',
    count_other: 'صمت فيه {{count, number}} يوم',
    /** Under the days. */
    ramadanKey: 'النجمة الذهبية يوم صمته، والنجمة المفرغة يوم عليك قضاؤه.',
    key: 'النجمة الذهبية يوم صمته، والنجمة المفرغة يوم يُستحب صيامه.',
    /** A day, spoken: «الخميس ٢١ رجب، صمته». */
    day: '{{weekday}} {{day, number}} {{month}}',
    /** «٢١ رجب». */
    date: '{{day, number}} {{month}}',
    fasted: 'صمته',
    recommended: 'يُستحب صيامه',
  },
  day: {
    label: 'صيام اليوم',
    own: 'صمته تطوعًا',
    made: 'صمته قضاءً',
    future: 'لم يأتِ بعد',
    ramadan: 'من أيام رمضان',
    eid: 'يوم عيد، لا يُصام.',
    tashriq: 'من أيام التشريق، لا تُصام.',
  },
  owed: {
    title: 'أيام القضاء',
    /** Under how many are left. */
    how: 'عددها من سجلّ رمضان. إذا قضيت يومًا فاختره في التقويم واضغط «صمته قضاءً».',
    left_zero: 'قضيت أيامك كلها، تقبّل الله منك',
    left_one: 'بقي عليك يوم واحد',
    left_two: 'بقي عليك يومان',
    left_few: 'بقيت عليك {{count, number}} أيام',
    left_many: 'بقي عليك {{count, number}} يومًا',
    left_other: 'بقي عليك {{count, number}} يوم',
  },
  /** The days fasted since the Hijri year began. */
  year_zero: 'لم تسجّل صيامًا هذه السنة الهجرية.',
  year_one: 'صمت يومًا واحدًا في سنة {{year}}.',
  year_two: 'صمت يومين في سنة {{year}}.',
  year_few: 'صمت {{count, number}} أيام في سنة {{year}}.',
  year_many: 'صمت {{count, number}} يومًا في سنة {{year}}.',
  year_other: 'صمت {{count, number}} يوم في سنة {{year}}.',
  note: 'تُحسب الأيام بالتاريخ الهجري، وقد يختلف بيوم عن المعلن في بلدك.',
  noteAction: 'تعديل التاريخ الهجري',
  storageError: 'تعذّر تسجيل صيامك على جهازك. ستُعاد المحاولة تلقائيًا.',
  /** The line on «الصلاة» that opens the page, and on «اليوم»: «غدًا الخميس». */
  link: {
    empty: 'اختر الأيام التي تصومها وسجّل صيامك',
    next: '{{day}}، {{when}}',
  },
  row: {
    today: 'صيام اليوم',
    tomorrow: 'صيام الغد',
    done: 'صمت هذا اليوم',
  },
} as const;
