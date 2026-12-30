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
} as const;
