/** What the app adds for Ramadan: getting ready for it, the fast's two times, and the user's own log of the month. */
export default {
  /** The card's title: «رمضان · اليوم ١٢». */
  title: 'رمضان',
  day: 'اليوم {{day, number}}',
  /** Spoken name of the card. */
  label: 'رمضان، اليوم {{day, number}}',
  imsak: 'الإمساك',
  iftar: 'الإفطار',
  /** Over the time left, while fasting and after the fast is broken. */
  untilIftar: 'بقي على الإفطار',
  untilImsak: 'بقي على الإمساك',
  /** Without a place, the times cannot be shown. */
  noPlace: 'حدّد موقعك في مواقيت الصلاة لعرض وقتي الإمساك والإفطار.',
  note: 'الإمساك عند أذان الفجر، والإفطار عند أذان المغرب.',
  khatma: {
    /** The goal's name, filled in for the user. */
    name: 'ختمة رمضان',
    title: 'اختم القرآن في رمضان',
    detail: 'جزء واحد كل يوم يتمّ الختمة في ثلاثين يومًا.',
    action: 'إنشاء ختمة رمضان',
    /** In place of the invitation when a khatma or daily wird is already under way. */
    open: 'متابعة وردك',
  },
  /** Before the month. */
  before: {
    title: 'رمضان {{year}}',
    /** «بقي على رمضان ٤٤ يومًا». */
    left_zero: 'رمضان غدًا',
    left_one: 'بقي على رمضان يوم واحد',
    left_two: 'بقي على رمضان يومان',
    left_few: 'بقيت على رمضان {{count, number}} أيام',
    left_many: 'بقي على رمضان {{count, number}} يومًا',
    left_other: 'بقي على رمضان {{count, number}} يوم',
    /** Under the number of days left, written large: «٤٢ يومًا على رمضان». */
    leftCaption_zero: 'يومًا على رمضان',
    leftCaption_one: 'يوم على رمضان',
    leftCaption_two: 'يومان على رمضان',
    leftCaption_few: 'أيام على رمضان',
    leftCaption_many: 'يومًا على رمضان',
    leftCaption_other: 'يوم على رمضان',
    starts: 'يبدأ حسابيًا في {{date}}، وقد يختلف بيوم بحسب رؤية الهلال.',
    prepare: 'استعد لرمضان',
    khatmaDetail: 'أنشئ ختمتك الآن لتبدأ مع أول أيام الشهر.',
    logDetail: 'عند دخول الشهر تسجّل هنا صيامك ووردك وصلاة التراويح يومًا بيوم.',
  },
  log: {
    title: 'يومياتك في رمضان',
    open: 'سجلّ رمضان',
    today: 'اليوم',
    fast: 'الصيام',
    kept: 'صمته',
    missed: 'عليّ قضاؤه',
    wird: 'قرأت الورد',
    wirdFromGoal: 'سُجّل من هدفك',
    tarawih: 'صلّيت التراويح',
    /** Totals of the month. */
    totals: { fasted: 'أيام الصيام', wird: 'أيام الورد', tarawih: 'ليالي التراويح' },
    /** A day of the calendar, spoken: «اليوم ٣، صيام، ورد». */
    dayLabel: 'اليوم {{day, number}}',
    nothing: 'لم يُسجَّل شيء',
    future: 'لم يأتِ بعد',
    /** Under the day of the month, written large in the medallion: «١٢ من رمضان». */
    ofMonth: 'من رمضان',
    /** In the gilding design: what the stars of the days say. */
    starsKey: 'النجمة الذهبية ليوم صمته، والمفرّغة ليوم عليك قضاؤه، والزهرتان تحتها للورد والتراويح.',
    key: 'لون اليوم للصيام، والنقطتان للورد والتراويح.',
    storageError: 'تعذّر حفظ يومياتك على جهازك. ستُعاد المحاولة تلقائيًا.',
  },
  makeUp: {
    title: 'أيام القضاء',
    left_zero: 'قضيت أيامك كلها، تقبّل الله منك',
    left_one: 'بقي عليك يوم واحد',
    left_two: 'بقي عليك يومان',
    left_few: 'بقيت عليك {{count, number}} أيام',
    left_many: 'بقي عليك {{count, number}} يومًا',
    left_other: 'بقي عليك {{count, number}} يوم',
    /** Of which year: «من رمضان ١٤٤٨». */
    of: 'من رمضان {{year}}',
    done: 'قضيت يومًا',
    undo: 'تراجع',
  },
} as const;
