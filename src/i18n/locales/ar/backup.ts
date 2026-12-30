/**
 * Copies of the user's progress kept by themselves in a folder of the phone. «نسخة احتياطية» for
 * the copies; avoid «حفظ» alone, which here could mean memorizing Quran.
 */
export default {
  title: 'النسخ الاحتياطي',
  lead: 'نسخة من أهدافك ومحفوظك وعلاماتك وحلقاتك تبقى على هاتفك، حتى لو حُذف التطبيق.',
  phoneOnly: 'النسخ الاحتياطي متوفر في تطبيق أندرويد.',
  /** The way in, from the account and the settings; under it, how the copies stand. */
  rowTitle: 'نسخة احتياطية على هاتفك',
  off: 'غير مفعّلة',
  on: 'مفعّلة',
  /** {{time}} is «21:07», {{date}} «28 دجنبر». */
  lastToday: 'آخر نسخة اليوم الساعة {{time}}',
  last: 'آخر نسخة يوم {{date}}',
  auto: 'نسخ احتياطي تلقائي',
  autoDetail: 'تختار مجلدًا مرة واحدة، ثم تُنسخ بياناتك تلقائيًا كلما تغيّرت.',
  /** Before the phone's own folder picker opens. */
  howTo: 'سيطلب منك هاتفك اختيار مجلد، مثل Documents. اضغط «استخدام هذا المجلد» ثم «السماح».',
  /** On the board of the gilding design, once copies are kept. */
  onTitle: 'لديك نسخة على هاتفك',
  folder: 'المجلد',
  restored: 'استُعيدت بياناتك من النسخة.',
  /** On the home screen, when copies have failed for a day. */
  stopped: 'توقف النسخ الاحتياطي',
  stoppedDetail: 'اضغط لإصلاحه.',
  /** On the home screen, once, to someone without an account. */
  offer: {
    title: 'احتفظ بنسخة من تقدّمك',
    detail: 'أهدافك ومحفوظك على هذا الهاتف وحده. اختر مجلدًا مرة واحدة، ثم تُنسخ تلقائيًا كلما تغيّرت.',
    accept: 'تفعيل',
    decline: 'لا، شكرًا',
  },
  restore: {
    title: 'استعادة نسخة',
    at: 'الساعة {{time}}',
    label: 'استعادة نسخة {{date}} الساعة {{time}}',
    file: 'من ملف',
    fileDetail: 'نسخة نقلتها من هاتف آخر، أو من قبل حذف التطبيق',
    question: 'استعادة هذه النسخة؟',
    questionDetail: 'تعود بياناتك كما كانت يوم {{date}} الساعة {{time}}، ويمكنك التراجع عن ذلك.',
    confirm: 'استعادة',
    undo: 'التراجع عن الاستعادة',
    undoDetail: 'تعود بياناتك كما كانت قبلها',
    undone: 'عادت بياناتك كما كانت.',
  },
  /** A copy out of the phone, against its loss. */
  away: {
    title: 'نسخة خارج هاتفك',
    send: 'إرسال نسخة',
    sendDetail: 'إلى بريدك أو Google Drive أو هاتف آخر',
    note: 'إذا ضاع هاتفك ضاعت النسخ التي عليه. لذلك أرسل نسخة من حين لآخر، أو سجّل الدخول إلى حساب. والملف غير مشفّر، ولا يتضمن إعدادات الصلاة لأن فيها موقعك.',
  },
  problems: {
    folder: 'تعذّر الوصول إلى المجلد. اختره من جديد.',
    space: 'لا توجد مساحة كافية على جهازك لإنشاء نسخة.',
    notBackup: 'هذا الملف ليس نسخة احتياطية من «قرآني».',
    newer: 'أُنشئت هذه النسخة بإصدار أحدث من التطبيق. حدّث «قرآني» ثم أعد المحاولة.',
    busy: 'تعذّر إتمام ذلك الآن. أعد المحاولة بعد لحظات.',
  },
} as const;
