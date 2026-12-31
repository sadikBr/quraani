/** Week schedules, session lists and the goal bar inside the reader. */
export default {
  /** Weekly schedule of a khatma or daily wird. */
  plan: {
    /** Number of portions in the schedule, beside its title. */
    total_zero: 'لا أوراد',
    total_one: 'ورد واحد',
    total_two: 'وردان',
    total_few: '{{count, number}} أوراد',
    total_many: '{{count, number}} وردًا',
    total_other: '{{count, number}} ورد',
    khatmaTitle: 'جدول الختمة',
    wirdTitle: 'جدول الورد',
  },
  /** A goal's schedule, by the calendar's weeks. */
  weekly: {
    /** The week shown: the last, this one, the next, or its first and last day («5 – 11 يناير»). */
    lastWeek: 'الأسبوع الماضي', thisWeek: 'هذا الأسبوع', nextWeek: 'الأسبوع القادم', range: '{{from}} – {{to}}',
    /** A day's portion in one surah: «سورة البقرة، الآيات 3 – 11». */
    within: '{{surah}}، {{ayahs}}',
    /** Beside a day of the goal on which nothing was recorded; read out for one on which something was. */
    missed: 'فاتك هذا اليوم',
    done: 'مكتمل',
    /** Today, under its portion: how many portions of days gone by come after it. */
    waiting_zero: 'لا أوراد متأخرة',
    waiting_one: 'يليه ورد متأخر',
    waiting_two: 'يليه وردان متأخران',
    waiting_few: 'يليه {{count, number}} أوراد متأخرة',
    waiting_many: 'يليه {{count, number}} وردًا متأخرًا',
    waiting_other: 'يليه {{count, number}} ورد متأخر',
    ayahCount_zero: '{{count, number}} آية',
    ayahCount_one: 'آية واحدة',
    ayahCount_two: 'آيتان',
    ayahCount_few: '{{count, number}} آيات',
    ayahCount_many: '{{count, number}} آية',
    ayahCount_other: '{{count, number}} آية',
  },
  /**
   * The goal bar and markers shown in the reader during a goal's session.
   * Here «حفظ» always means memorizing: recording progress is «تسجيل».
   */
  reader: {
    memorization: {
      /** Badge at the top of the portion, before its page range. */
      portion: 'مقطع الحفظ',
      /** Button that records the whole portion (last page and end card). */
      complete: 'أتممت حفظ المقطع',
      /** Toolbar button that records progress up to the end of the visible page. */
      page: 'حفظت حتى نهاية الصفحة',
      /** Screen reader label of that button; it then returns to the goal. */
      pageLabel: 'تسجيل حفظك حتى نهاية هذه الصفحة والعودة إلى الهدف',
      end: 'بلغت نهاية مقطع الحفظ',
      note: 'أكّد إتمام حفظ المقطع لتُضاف آياته إلى محفوظك.',
      /** Shown above the button when more passages remain. */
      afterSave: 'بعد التأكيد، ستعود إلى الهدف لتتابع المقطع التالي.',
    },
    revision: {
      portion: 'مراجعتك',
      complete: 'أتممت المراجعة',
      page: 'راجعت حتى نهاية الصفحة',
      pageLabel: 'تسجيل مراجعتك حتى نهاية هذه الصفحة والعودة إلى الهدف',
      end: 'بلغت نهاية مراجعتك',
      note: 'ثبّت الله حفظك. أكّد الإتمام عندما تنتهي.',
      afterSave: 'بعد التأكيد، ستعود إلى الهدف لتراجع المقطع التالي من محفوظك.',
    },
    /** Khatma, daily wird and recurring reading. */
    reading: {
      portion: 'وردك',
      complete: 'أتممت الورد',
      completeSurah: 'أتممت السورة',
      page: 'قرأت حتى نهاية الصفحة',
      pageLabel: 'تسجيل قراءتك حتى نهاية هذه الصفحة والعودة إلى الهدف',
      end: 'بلغت نهاية وردك',
      endSurah: 'بلغت نهاية السورة',
      note: 'تقبّل الله قراءتك. أكّد الإتمام عندما تنتهي.',
      /** Recurring reading only, when more surahs remain today. */
      afterSave: 'بعد التأكيد، ستعود إلى الهدف لتقرأ السورة التالية.',
    },
    /** Followed by the surah name (calligraphy) and «الآية ٥». */
    start: 'تبدأ من',
    ayah: 'الآية {{ayah, number}}',
    /** {{surah}} already includes the word سورة: "حتى الآية ٥ من سورة آل عمران". */
    until: 'حتى الآية {{ayah, number}} من {{surah}}',
    /** On the end-card button while progress is recorded; avoids «حفظ», which reads as memorizing. */
    savingProgress: 'جارٍ التسجيل…',
    errors: {
      saveProgress: 'تعذّر تسجيل ما أنجزته. أعد المحاولة.',
    },
  },
} as const;
