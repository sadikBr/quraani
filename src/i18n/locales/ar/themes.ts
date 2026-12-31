/**
 * Names of the app's color themes, keyed by theme id, shown under each swatch.
 * Short evocative names (1–3 words) that call up the theme's colors; they need not translate the id.
 */
export default {
  /** Follows the device's light or dark setting. */
  system: 'تلقائي',
  /** Black leather in gold on white, with an emerald: the app's own light. */
  light: 'فاتح',
  /** The same on charcoal: the app's own dark. */
  dark: 'داكن',
  /** Pale rose leather in rose gold on a page faintly mint, with an amethyst. */
  blush: 'زهر اللوز',
  /** Lapis blue leather in gold, with a ruby. */
  manuscript: 'لازورد وياقوت',
  /** Crimson leather in gold, with a lapis stone. */
  jujube: 'قرمزي',
  /** Damask rose leather in gold, with a plum stone. */
  rose: 'ورد جوري',
  /** Emerald green leather in gold, with a ruby. */
  cedar: 'أخضر المصاحف',
  /** Violet leather in silver, with a teal stone. */
  purple: 'أرجوان',
  /** Pale turquoise leather in rose gold, with a coral. */
  sea: 'فيروز ومرجان',
  /** Undyed ivory leather in gold, with an emerald. */
  ivory: 'عاج وذهب',
  /** Lapis blue leather in gold, with a ruby, after the Blue Quran of Kairouan. */
  lapis: 'المصحف الأزرق',
  /** Crimson leather in gold, with a sapphire. */
  garnet: 'ياقوت',
  /** Damask rose leather in gold, with an amethyst. */
  roseNight: 'ورد الليل',
  /** Emerald leather in gold, with a ruby. */
  emerald: 'زمرد وذهب',
  /** Violet leather in silver, with a teal stone. */
  mauve: 'جمشت',
  /** Sea green leather in rose gold, with a coral. */
  turquoise: 'أعماق البحر',
  /** Dusky rose leather in rose gold, with an amethyst. */
  copper: 'نحاس وردي',
  /** Slate leather in silver, with a blue stone. */
  silver: 'حبر وفضة',
  /** A theme the user makes: the page it is made on, and its row among the themes. */
  mine: {
    /** The row that opens the page, and the page's title. */
    make: 'اصنع لونك',
    makeDetail: 'اختر لون الصفحة والجلد والزر، والمعدن الذي تُذهَّب به.',
    /** Under the row when no more can be made: there can be six. */
    full: 'صنعت ستة ألوان، وهي أكثر ما يمكن. احذف أحدها لتصنع غيره.',
    /** The page's title when one made before is opened again; under its card in the themes, the word that opens it. */
    editTitle: 'تعديل لونك',
    edit: 'تعديل',
    /** Accessibility label of that word. */
    editLabel: 'تعديل «{{name}}»',
    /** The name given at first to each one made, by its number. */
    name: 'لوني {{n, number}}',
    /** Accessibility label of the field its name is written in, and the line under the field. */
    nameLabel: 'اسم اللون',
    nameHint: 'اكتب له اسمًا، وانظر كيف تبدو صفحاتك فيه.',
    /** What is coloured: the tabs of the page. */
    parts: { label: 'ما تلوّنه', page: 'الصفحة', leather: 'الجلد', clasp: 'الزر', metal: 'المعدن' },
    /** The rails each colour is picked along: which colour, how vivid, how deep. */
    hue: 'اللون',
    strength: 'القوة',
    depth: 'العمق',
    /** Over the ready colours. */
    light: { page: 'صفحات فاتحة', leather: 'جلد فاتح', clasp: 'أزرار فاتحة' },
    dark: { page: 'صفحات داكنة', leather: 'جلد غامق', clasp: 'أزرار غامقة' },
    /** The colour's code («#1B3A97»), to read or to write: its caption and accessibility label. */
    code: 'رمز اللون',
    /** Under the code of the page's colour. */
    middle: 'الصفحة فاتحة أو داكنة: الألوان المتوسطة لا يُقرأ عليها النص بوضوح.',
    ready: 'ألوان جاهزة',
    /** Accessibility label of a ready colour, by its place among them. */
    readyLabel: 'لون جاهز {{n, number}}',
    save: 'حفظ اللون',
    delete: 'حذف هذا اللون',
    deleteTitle: 'حذف «{{name}}»؟',
    deleteBody: 'يعود التطبيق إلى لونه الفاتح أو الداكن إن كنت تستعمله.',
    deleteConfirm: 'حذف',
  },
} as const;
