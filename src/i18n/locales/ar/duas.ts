/** The duas of Hisn al-Muslim by situation («أدعية المواقف»). Their titles and words are the book's, in `hisn-duas.json`. */
export default {
  title: 'أدعية المواقف',
  /** On «الأذكار», under the title. */
  link: 'السفر والاستخارة والمرض والمطر وغيرها',
  search: 'البحث في الأدعية',
  placeholder: 'ابحث عن موقف أو كلمة',
  /** The groups of situations, over their stars: what a screen reader calls them together. */
  groups: 'أنواع المواقف',
  /** Short names under the stars, on one line. */
  short: {
    home: 'البيت', prayer: 'الصلاة', need: 'الهم', illness: 'المرض', travel: 'السفر',
    food: 'الطعام', sky: 'المطر', people: 'مع الناس', hajj: 'الحج', dhikr: 'الذكر',
  },
  /** While searching: how many situations are found. */
  found_zero: 'لا نتائج',
  found_one: 'موقف واحد',
  found_two: 'موقفان',
  found_few: '{{count, number}} مواقف',
  found_many: '{{count, number}} موقفًا',
  found_other: '{{count, number}} موقف',
  none: 'لا نتائج',
  noneDetail: 'جرّب كلمة أخرى، أو اختر نوع الموقف من الأعلى بعد مسح البحث.',
  missing: 'لم يُعثر على هذا الدعاء',
  missingDetail: 'ارجع إلى الأدعية واختر الموقف منها.',
  /** Beside a dua said more than once. */
  times_zero: '',
  times_one: 'مرة واحدة',
  times_two: 'مرتين',
  times_few: '{{count, number}} مرات',
  times_many: '{{count, number}} مرة',
  times_other: '{{count, number}} مرة',
  share: 'مشاركة الدعاء',
  copied: 'نُسخ الدعاء.',
  /** What is shared: the dua, then where it is from. */
  shared: '{{text}}\n({{from}})',
  source: 'من كتاب حصن المسلم لسعيد بن علي بن وهف القحطاني.',
} as const;
