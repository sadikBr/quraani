/** What is kept on the phone to read without a connection: the settings' «دون اتصال» tab and its lists. */
export default {
  /** The one button that brings what reading needs first; {{riwayah}} is «ورش» or «حفص». */
  essentials: {
    title: 'ما يلزم للقراءة',
    detail: 'مصحف {{riwayah}} المطبوع، والتفسير الميسر، ومعاني الكلمات.',
    /** {{size}} is «109 ميغابايت». */
    action: 'تنزيل الكل ({{size}})',
  },
  /** Items on their way, wherever they were chosen. */
  coming: { title: 'التنزيل', keepOpen: 'أبقِ التطبيق مفتوحًا حتى يكتمل التنزيل. إذا انقطع، تابعته من حيث توقف.' },
  mushaf: {
    title: 'المصحف المطبوع',
    warsh: 'مصحف ورش',
    hafs: 'مصحف حفص',
    tajweed: 'مصحف حفص بألوان التجويد',
  },
  more: {
    title: 'التفسير وما يتعلق بالآية',
    /** The way to each list; under it, how much of it is on the phone. */
    tafsir: 'كتب التفسير',
    sciences: 'علوم القرآن',
    translations: 'ترجمات المعاني',
    sciencesDetail: 'معاني الكلمات والإعراب وأسباب النزول وغيرها',
    tafsirDetail: 'تفسير واحد أو أكثر، تقرؤه عند كل آية',
    translationsDetail: 'بأكثر من سبعين لغة',
    onPhone_zero: 'لا شيء على جهازك',
    onPhone_one: 'كتاب واحد على جهازك',
    onPhone_two: 'كتابان على جهازك',
    onPhone_few: '{{count, number}} كتب على جهازك',
    onPhone_many: '{{count, number}} كتابًا على جهازك',
    onPhone_other: '{{count, number}} كتاب على جهازك',
  },
  audio: {
    title: 'الصوت',
    recitation: 'تلاوات القرّاء',
    recitationDetail: 'سورًا تختارها أو المصحف كاملًا',
    adhkar: 'تسجيلات الأذكار',
    adhkarDetail: 'من صفحة الأذكار',
  },
  /** At the foot: the space all of it takes. */
  used: 'يشغل ما نزّلته {{size}} من ذاكرة جهازك.',
  phoneOnly: 'التنزيل متوفر في تطبيق الهاتف.',
  kinds: { e3rab: 'الإعراب', asbab: 'أسباب النزول والناسخ والمنسوخ', services: 'لكل آية' },
  list: {
    searchBook: 'اسم الكتاب أو المؤلف',
    searchLanguage: 'اللغة أو اسم الترجمة',
    onPhone: 'على جهازك',
    fundamental: 'المراجع الأساسية',
    all: 'كل الكتب',
    allTranslations: 'كل الترجمات',
    none: 'لا توجد نتيجة بهذا الاسم.',
    loading: 'جارٍ تحميل القائمة…',
    failed: 'تعذّر تحميل القائمة. تحقّق من اتصالك بالإنترنت ثم أعد المحاولة.',
  },
  item: {
    /** An item's state under its name; {{size}} is «3.2 ميغابايت». */
    saved: 'على جهازك، {{size}}',
    waiting: 'في الانتظار',
    downloading: 'جارٍ التنزيل: {{percent, number}}٪',
    preparing: 'جارٍ التجهيز: {{percent, number}}٪',
    paused: 'لم يكتمل التنزيل: {{percent, number}}٪',
    renewed: 'صدرت نسخة مصحّحة. اضغط لتحديثها.',
    /** Spoken labels; {{name}} is the item's. */
    download: 'تنزيل {{name}}',
    resume: 'متابعة تنزيل {{name}}',
    update: 'تحديث {{name}}',
    stop: 'إيقاف تنزيل {{name}}',
    remove: 'حذف {{name}} من جهازك',
    /** The question before it, and its two answers. */
    removeQuestion: 'حذف «{{name}}» من جهازك؟',
    confirm: 'حذف',
    keep: 'إلغاء',
  },
  problems: {
    network: 'انقطع الاتصال. اضغط لمتابعة التنزيل من حيث توقف.',
    storage: 'لا توجد مساحة كافية على جهازك. أفرغ بعض المساحة ثم أعد المحاولة.',
    damaged: 'وصل الملف ناقصًا أو تالفًا. اضغط لتنزيله من جديد.',
  },
} as const;
