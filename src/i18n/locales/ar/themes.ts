/**
 * Names of the app's color themes, keyed by theme id, shown under each swatch.
 * Short evocative names (1–3 words) that call up the theme's colors; they need not translate the id.
 */
export default {
  /** Follows the device's light or dark setting. */
  system: 'تلقائي',
  light: 'فاتح',
  dark: 'داكن',
  /** Undyed ivory leather on warm white, with gold and emerald. */
  ivory: 'عاج وذهب',
  /** Emerald green on a page barely green, with gold. */
  cedar: 'أخضر المصاحف',
  /** Lapis blue with a ruby and gold, the colours of the illuminators. */
  manuscript: 'لازورد وياقوت',
  /** Crimson with a lapis stone and gold. */
  jujube: 'قرمزي',
  /** Turquoise with coral and rose gold. */
  sea: 'فيروز ومرجان',
  /** Violet with a magenta stone and gold. */
  purple: 'أرجوان',
  /** Damask rose with plum and gold. */
  rose: 'ورد جوري',
  /** Burnt amber on parchment, with a teal stone and gold. */
  sand: 'كهرمان',
  /** Emerald on green black, with gold. */
  emerald: 'زمرد وذهب',
  /** Royal blue on midnight, with gold, after the Blue Quran of Kairouan. */
  lapis: 'المصحف الأزرق',
  /** Ruby on near black, with gold. */
  garnet: 'ياقوت',
  /** Turquoise on deep sea, with coral and rose gold. */
  turquoise: 'أعماق البحر',
  /** Amethyst on night violet, with silver. */
  mauve: 'جمشت',
  /** Magenta rose on dark plum, with gold. */
  roseNight: 'ورد الليل',
  /** Burnt copper on espresso, with a teal stone and rose gold. */
  copper: 'نحاس',
  /** Graphite with silver and a blue stone. */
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
    /** Over the ready colours: those of the app's own themes. */
    lightPages: 'صفحات فاتحة',
    darkPages: 'صفحات داكنة',
    ready: 'ألوان جاهزة',
    /** Accessibility label of a ready colour. `theme`: the theme it is taken from. */
    readyLabel: 'من «{{theme}}»',
    save: 'حفظ اللون',
    delete: 'حذف هذا اللون',
    deleteTitle: 'حذف «{{name}}»؟',
    deleteBody: 'يعود التطبيق إلى لونه الفاتح أو الداكن إن كنت تستعمله.',
    deleteConfirm: 'حذف',
  },
} as const;
