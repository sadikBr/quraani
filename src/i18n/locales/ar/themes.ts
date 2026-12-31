/**
 * Names of the app's color themes, keyed by theme id, shown under each swatch.
 * Short evocative names (1–3 words) that call up the theme's colors; they need not translate the id.
 */
export default {
  /** Follows the device's light or dark setting. */
  system: 'تلقائي',
  /** Black leather in gold on white, with an emerald: the app's own light. */
  light: 'فاتح',
  /** Pale rose leather in rose gold on a page faintly mint, with an amethyst. */
  blush: 'زهر اللوز',
  /** Sage green leather in gold on cream, with a mulberry stone. */
  sage: 'ميرمية وتوت',
  /** Lapis blue leather in gold on ivory paper, with a turquoise. */
  manuscript: 'لازورد وفيروز',
  /** Crimson leather in gold, with an ivory clasp. */
  jujube: 'قرمزي وعاج',
  /** Cedar green leather in gold, with a cream clasp. */
  cedar: 'أخضر المصاحف',
  /** Lilac leather in gold on ivory paper, with an amethyst. */
  purple: 'ليلك وجمشت',
  /** Teal leather in rose gold, with a coral. */
  sea: 'بحر ومرجان',
  /** Damask rose leather in gold, with a blush clasp. */
  rose: 'ورد جوري',
  /** Black leather in gold on near black, with a golden clasp: the app's own dark. */
  dark: 'داكن',
  /** Midnight blue leather in gold, with a turquoise. */
  lapis: 'ليل وفيروز',
  /** Garnet leather in gold, with an amber. */
  garnet: 'عقيق وكهرمان',
  /** Deep emerald leather in gold, with an ivory clasp. */
  emerald: 'زمرد وعاج',
  /** Aubergine leather in rose gold, with a rose clasp. */
  mauve: 'بنفسج وورد',
  /** Deep sea leather in rose gold, with a coral. */
  turquoise: 'أعماق البحر',
  /** Wine leather in gold, with a blush clasp. */
  roseNight: 'ورد الليل',
  /** Indigo leather in silver, with a lavender stone. */
  indigo: 'نيلة وخزامى',
  /** Slate leather in silver, with an ice blue stone. */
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
