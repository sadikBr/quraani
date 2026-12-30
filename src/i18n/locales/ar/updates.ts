/** The app's versions: a new one to install, and what changed in it. */
export default {
  title: 'التطبيق والتحديثات',
  current: 'الإصدار الحالي',
  version: 'الإصدار {{version}}',
  upToDate: 'لديك آخر إصدار',
  checkedAt: 'آخر بحث: {{date}}',
  neverChecked: 'لم يُبحث عن تحديث بعد',
  check: 'البحث عن تحديث',
  checking: 'جارٍ البحث عن تحديث…',
  checkFailed: 'تعذّر البحث عن تحديث. تحقّق من الاتصال، ثم أعد المحاولة.',
  unsupported: 'يحدّث التطبيق نفسه على هواتف أندرويد.',
  available: 'إصدار جديد',
  /** The download's size in megabytes. */
  size: '{{size, number}} م.ب',
  download: 'تنزيل التحديث',
  downloading: 'جارٍ التنزيل… {{percent, number}}٪',
  /** Over the bar at its start, the percentage alone at its end. */
  coming: 'جارٍ التنزيل',
  cancel: 'إيقاف التنزيل',
  install: 'تثبيت التحديث',
  installHint: 'يطلب منك أندرويد تأكيد التثبيت. وفي المرة الأولى يطلب السماح لـ«قرآني» بتثبيت التطبيقات: اسمح به، ثم عد واضغط «تثبيت التحديث». تبقى بياناتك كما هي.',
  whatYouGet: 'ما الجديد في هذا التحديث',
  /** Above what this version, already installed, brought. */
  history: 'ما تغيّر في كل إصدار',
  kinds: { new: 'جديد', better: 'تحسين', fixed: 'إصلاح' },
  errors: {
    network: 'تعذّر تنزيل التحديث. تحقّق من الاتصال، ثم أعد المحاولة.',
    storage: 'لا تكفي المساحة الخالية في هاتفك لتنزيل التحديث.',
    damaged: 'لم يكتمل تنزيل الملف كما ينبغي. نزّله مرة أخرى.',
    install: 'تعذّر فتح ملف التثبيت. أعد المحاولة.',
  },
  /** On the home screen when there is a new version. */
  card: { title: 'وصل الإصدار {{version}}', detail: 'اطّلع على ما تغيّر، ثم ثبّته من هنا.', ready: 'نُزّل التحديث، وبقي تثبيته.', open: 'ما الجديد' },
  /** Once, the first time a new version opens. */
  /** Asked when the app opens and there is a new version. */
  offer: {
    title: 'وصل الإصدار {{version}}',
    /** The download's size in megabytes. */
    subtitle: 'لديك الإصدار {{current}} · حجم التنزيل {{size, number}} م.ب',
    /** Already downloaded, waiting to be installed. */
    ready: 'نُزّل التحديث، ولم يبق إلا تثبيته.',
    accept: 'التحديث الآن',
    later: 'لاحقًا',
    /** While it downloads: closes the notice and goes on downloading. */
    hide: 'متابعة التنزيل في الخلفية',
  },
  whatsNew: { title: 'ما الجديد', subtitle: 'حُدّث «قرآني» إلى الإصدار {{version}}', close: 'متابعة' },
  crash: {
    title: 'إرسال تقارير الأعطال',
    detail: 'إذا حدث عطل أُرسل نوعه ومكانه في التطبيق وطراز هاتفك وإصداره. لا يتضمّن التقرير اسمك ولا بريدك ولا موقعك ولا ما سجّلته.',
  },
  credits: 'المصادر والتراخيص',
} as const;
