/** «التلقين»: ayahs heard in growing runs, each with a silence to repeat it. */
export default {
  title: 'التلقين',
  detail: 'استمع إلى الآيات وردّدها، وتزيد آية في كل مرة',
  subtitle: 'تسمع الآية الأولى ثم ترددها، ثم الأولى والثانية، ثم الثلاث، حتى تكتمل الآيات التي اخترتها.',
  /** The page's two groups: what is heard, then how it is repeated. */
  what: 'ماذا تسمع؟',
  how: 'كيف يتكرر؟',
  drawing: {
    reciter: 'القارئ', you: 'دورك',
    runs_zero: 'لا مراحل', runs_one: 'مرحلة واحدة', runs_two: 'مرحلتان', runs_few: '{{count, number}} مراحل', runs_many: '{{count, number}} مرحلة', runs_other: '{{count, number}} مرحلة',
  },
  /** On the walnut at the head of the page, in the gilding design. */
  gilded: { subtitle: 'تسمع آية ثم ترددها، ثم آيتين، حتى تكتمل الآيات.' },
  portion: 'الآيات',
  choose: 'اختيار الآيات',
  change: 'تغيير الآيات',
  tooLong: 'اختر عشرين آية أو أقل، ليبقى الترديد يسيرًا.',
  times: { title: 'تكرار كل مرحلة' },
  window: {
    title: 'الآيات في كل مرحلة',
    all: 'من البداية',
    last_zero: '',
    last_one: 'آخر آية',
    last_two: 'آخر آيتين',
    last_few: 'آخر {{count, number}} آيات',
    last_many: 'آخر {{count, number}} آية',
    last_other: 'آخر {{count, number}} آية',
    detail: 'إذا كانت الآيات طويلة أو كثيرة، فاكتفِ بآخرها في كل مرحلة.',
  },
  pause: 'وقفة للترديد',
  pauseDetail: 'صمت بعد كل مرحلة بقدر مدتها',
  start: 'ابدأ التلقين',
  /** While it is under way. */
  listen: 'استمع',
  repeat: 'ردّد',
  step: 'المرحلة {{step, number}} من {{steps, number}}',
  hide: 'إخفاء الآيات',
  show: 'إظهار الآيات',
  previous: 'المرحلة السابقة',
  next: 'المرحلة التالية',
  stop: 'إنهاء التلقين',
  /** The reader's bar during the listener's silence. */
  yourTurn: 'دورك في الترديد',
} as const;
