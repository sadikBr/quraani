export default {
  /** The home screen's tabs: what matters now, then each section in place. */
  tabs: { today: 'اليوم', prayers: 'الصلاة', goals: 'الأهداف', adhkar: 'الأذكار', practice: 'التسميع', halaqat: 'الحلقات' },
  /** The first card of «اليوم»: the mushaf, at one's place in the khatma or the daily wird (or where it was left). */
  reading: {
    continue: 'تابع القراءة', begin: 'ابدأ القراءة',
    juz: 'الجزء {{juz, number}}', page: 'الصفحة {{page, number}}', ayah: 'الآية {{ayah, number}}',
    start: 'افتح المصحف وابدأ من أوله أو من السورة التي تختارها.',
    /** Under the cover: what today asks of that goal. */
    today: {
      due: 'ورد اليوم',
      overdue: 'ورد فائت',
      /** What is left of today's part, some of it read already; {{amount}} is «14 صفحة». */
      left: 'بقي {{amount}}',
      /** Spoken, for what is drawn as a way from one surah to another; {{surah}} is «سورة القصص». */
      until: 'حتى الآية {{ayah, number}} من {{surah}}',
      done: 'أتممت ورد اليوم', doneDetail: 'تقبّل الله منك',
      next: 'موعدك القادم',
      paused: 'القراءة متوقفة مؤقتًا', pausedDetail: 'موضعك محفوظ حتى تستأنفها',
    },
  },
  /** The cards to swipe on «اليوم». */
  now: {
    title: 'ما ينتظرك اليوم',
    /** What a goal asks for today, on two short lines; the surah names include «سورة». Within one surah, its ayahs alone. */
    across: 'من {{from}} {{fromAyah, number}}\nإلى {{to}} {{toAyah, number}}',
    within: 'الآيات \u2066{{first, number}}–{{last, number}}\u2069',
    /** A halaqa meeting today, on its tile. */
    halaqaStart: 'ابدأ الحصة',
    halaqaNotStarted: 'لم تبدأ بعد',
    /** Spoken: «حلقة المسجد، سمّع ٣ من ١٠». */
    halaqaLabel: '{{name}}، {{state}}',
    /** Above the adhkar of this part of the day. */
    adhkar: 'حان وقت الذكر',
    begin: 'ابدأ',
    noGoals: 'ضع لنفسك هدفًا',
    goalsDone: 'أتممت ورد اليوم',
    goalsLater: 'تجد أهدافك ومواعيدها في «الأهداف».',
  },
  today: {
    allGoals: 'كل الأهداف',
    createGoal: 'إنشاء هدف',
    emptyTitle: 'ابدأ بختمة، أو خطة للحفظ، أو سورة تقرؤها كل أسبوع.',
    emptyAction: 'أنشئ هدفك الأول',
    completed: 'أتممت ورد اليوم، تقبّل الله منك.',
    nothingDue: 'ليس لديك ورد مقرر اليوم.',
    upcoming: 'موعدك القادم: {{name}} · {{date}}',
    overdue: 'ورد فائت',
    /** On a revision goal's tile: the places missed before that return today. */
    mistakes_zero: 'مراجعة',
    mistakes_one: 'ومعه موضع أخطأت فيه',
    mistakes_two: 'ومعه موضعان أخطأت فيهما',
    mistakes_few: 'ومعه {{count, number}} مواضع أخطأت فيها',
    mistakes_many: 'ومعه {{count, number}} موضعًا أخطأت فيه',
    mistakes_other: 'ومعه {{count, number}} موضع أخطأت فيه',
    start: 'ابدأ',
    /** Spoken label of the start button; {{name}} is the goal's name (may be «سورة الكهف يوم الجمعة», «حفظ القرآن»). */
    startGoal: 'بدء ورد اليوم: {{name}}',
  },
} as const;
