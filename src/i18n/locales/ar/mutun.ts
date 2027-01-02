/** «المتون»: the forty hadiths and four poems on reciting the Quran, to read and memorise. Their texts are in `features/mutun/data`. */
export default {
  title: 'المتون',
  /** On the tajweed course, under the title. */
  link: 'تحفة الأطفال والجزرية والدرر اللوامع والشاطبية، والأربعون النووية',
  /** On the leather before any book is opened. */
  intro: 'متون يحفظها طلاب القرآن، تقرؤها وتتابع ما حفظت منها.',
  books: {
    arbaeen: { title: 'الأربعون النووية', author: 'الإمام يحيى بن شرف النووي', about: 'أحاديث جامعة عليها مدار الدين، جمعها الإمام النووي وذكر من رواها.' },
    tuhfa: { title: 'تحفة الأطفال', author: 'الشيخ سليمان الجمزوري', about: 'أول ما يُحفظ في التجويد: أحكام النون والميم واللام والمد على رواية حفص.' },
    jazariyya: { title: 'المقدمة الجزرية', author: 'الإمام ابن الجزري', about: 'ما يجب على القارئ أن يعلمه: المخارج والصفات والتجويد والوقف ورسم المصحف.' },
    durar: { title: 'الدرر اللوامع', author: 'الإمام ابن بري', about: 'أصول قراءة نافع من روايتي ورش وقالون، وهو عمدة القراء في المغرب.' },
    shatibiyya: { title: 'الشاطبية', author: 'الإمام الشاطبي', about: 'حرز الأماني ووجه التهاني: القراءات السبع، أصولها ثم ما يختص بكل سورة.' },
  },
  /** At the foot of a book: where its text is from. */
  sources: {
    arbaeen: 'روجع النص على نسخ مطبوعة من الأربعين. العناوين للتعريف بالأحاديث، وليست من كلام النووي.',
    tuhfa: 'روجع النص على نسختين مطبوعتين.',
    jazariyya: 'روجع النص على نسخة مطبوعة ونسختين مشكولتين. البيتان ١٠٧ و١٠٩ من زيادة بعض العلماء.',
    durar: 'نُقل النص بما فيه من شكل عن نسخة منشورة، فبعض كلماته بلا حركات. روجع عدد الأبيات وترتيبها وأوائلها على نسخة أخرى. الأبيات الملحقة بالنظم في مخارج الحروف ليست هنا.',
    shatibiyya: 'النص على نسخة الدكتور أيمن سويد، وروجع على طبعتين محققتين.',
  },
  /** What a book holds. */
  verses_zero: 'لا أبيات',
  verses_one: 'بيت واحد',
  verses_two: 'بيتان',
  verses_few: '{{count, number}} أبيات',
  verses_many: '{{count, number}} بيتًا',
  verses_other: '{{count, number}} بيت',
  hadiths_zero: 'لا أحاديث',
  hadiths_one: 'حديث واحد',
  hadiths_two: 'حديثان',
  hadiths_few: '{{count, number}} أحاديث',
  hadiths_many: '{{count, number}} حديثًا',
  hadiths_other: '{{count, number}} حديث',
  /** How much of it is memorised: "حفظت ١٢ من ٦١". */
  known: 'حفظت {{known, number}} من {{total, number}}',
  allKnown: 'حفظته كله',
  /** The same, of a chapter. */
  chapterKnown: 'حفظت أبياته',
  begin: 'ابدأ',
  resume: 'تابع',
  back: 'العودة إلى المتون',
  backToBook: 'العودة إلى الفهرس',
  contents: 'الأبواب',
  hadithContents: 'الأحاديث',
  search: 'البحث في المتن',
  placeholder: 'ابحث بكلمة أو رقم',
  none: 'لا نتائج',
  noneDetail: 'جرّب كلمة أخرى من البيت أو الحديث، أو رقمه.',
  /** While searching. */
  found_zero: 'لا نتائج',
  found_one: 'نتيجة واحدة',
  found_two: 'نتيجتان',
  found_few: '{{count, number}} نتائج',
  found_many: '{{count, number}} نتيجة',
  found_other: '{{count, number}} نتيجة',
  /** Which verses a chapter holds. */
  range: 'الأبيات {{from, number}}–{{to, number}}',
  single: 'البيت {{from, number}}',
  verse: 'البيت {{number, number}}',
  hadith: 'الحديث {{number, number}}',
  /** The section of the course that explains a chapter; {{title}} is its title. */
  lesson: 'درس: {{title}}',
  /** In the foot: to test oneself, the second halves (or the words of a hadith) go out of sight. */
  hide: 'اختبر حفظك',
  show: 'إظهار النص',
  hintVerses: 'اضغط البيت ليظهر شطره الثاني.',
  hintWords: 'اضغط النص لتظهر الكلمة التالية.',
  /** Spoken over a hidden half. */
  hidden: 'الشطر الثاني مخفي',
  next: 'الباب التالي',
  previous: 'الباب السابق',
  nextHadith: 'الحديث التالي',
  previousHadith: 'الحديث السابق',
  /** Said of a verse's number: pressing it marks the verse. */
  markHint: 'اضغط رقم البيت إذا حفظته.',
  markVerse: 'حفظت البيت {{number, number}}',
  markChapter: 'حفظت أبيات هذا الباب',
  markHadith: 'حفظت هذا الحديث',
  knownHadith: 'هذا الحديث من محفوظك',
  knownChapter: 'أبيات هذا الباب من محفوظك',
  missing: 'لم يُعثر على هذا المتن',
  missingDetail: 'ارجع إلى المتون واختره منها.',
} as const;
