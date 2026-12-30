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
  /** Bottle green leather on cream, with gold: the mushaf's own green. */
  cedar: 'أخضر المصاحف',
  /** Burgundy leather on cream, with gold, like the classic bindings. */
  jujube: 'عنّابي',
  /** Navy leather on cream, with gold and a lapis stone, like a scribe's indigo. */
  manuscript: 'مداد نيلي',
  /** Tanned leather on parchment, the paper of old books, with gold. */
  sand: 'جلد مدبوغ',
  /** Faded rose leather on blush paper, with rose gold. */
  rose: 'ورد مجفف',
  /** Sage leather on pale green paper, with gold and brown. */
  olive: 'ورق الزيتون',
  /** Slate leather on pale grey, with silver. */
  cloud: 'غيم وفضة',
  /** Deep green with gold. */
  emerald: 'زمرد وذهب',
  /** Pomegranate red with gold. */
  garnet: 'حبات الرمان',
  /** Indigo with gold, after the Blue Quran of Kairouan. */
  lapis: 'المصحف الأزرق',
  /** Tobacco brown on espresso, with rose gold. */
  copper: 'نحاس عتيق',
  /** Deep turquoise with rose gold. */
  turquoise: 'فيروز ونحاس',
  /** Violet with silver. */
  mauve: 'بنفسج الليل',
  /** Rose wood on warm black, with rose gold; the dark companion of rose. */
  roseNight: 'خشب الورد',
  /** Graphite with silver. */
  silver: 'حبر وفضة',
} as const;
