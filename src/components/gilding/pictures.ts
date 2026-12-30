/** The pictures of the gilded pieces. `*-shade` and `*-light` are what shades and lights a flat colour (tinted with the theme); the rest are gold leaf, walnut and pearl as they are. Made by `gilding/source` in the `design-library` branch. */
export const pictures = {
  leather: { shade: require('@/assets/gilding/leather-shade.webp'), light: require('@/assets/gilding/leather-light.webp') },
  /** The same leather as a small round, cut already. */
  disc: { shade: require('@/assets/gilding/disc-shade.webp'), light: require('@/assets/gilding/disc-light.webp') },
  cover: { skin: require('@/assets/gilding/cover-skin.webp'), shade: require('@/assets/gilding/cover-shade.webp'), light: require('@/assets/gilding/cover-light.webp') },
  day: { skin: require('@/assets/gilding/day-skin.webp'), shade: require('@/assets/gilding/day-shade.webp'), light: require('@/assets/gilding/day-light.webp') },
  adhkar: { skin: require('@/assets/gilding/adhkar-skin.webp'), shade: require('@/assets/gilding/adhkar-shade.webp'), light: require('@/assets/gilding/adhkar-light.webp') },
  misbaha: {
    stones: require('@/assets/gilding/misbaha-stones.webp'), silk: require('@/assets/gilding/misbaha-silk.webp'), shade: require('@/assets/gilding/misbaha-shade.webp'), light: require('@/assets/gilding/misbaha-light.webp'),
    gold: require('@/assets/gilding/misbaha-gold.webp'), bead: require('@/assets/gilding/misbaha-bead.webp'),
  },
  month: { skin: require('@/assets/gilding/month-skin.webp'), shade: require('@/assets/gilding/month-shade.webp'), light: require('@/assets/gilding/month-light.webp') },
  door: { skin: require('@/assets/gilding/door-skin.webp'), shade: require('@/assets/gilding/door-shade.webp'), light: require('@/assets/gilding/door-light.webp'), gold: require('@/assets/gilding/door-gold.webp') },
  seal: { skin: require('@/assets/gilding/seal-skin.webp'), shade: require('@/assets/gilding/seal-shade.webp'), light: require('@/assets/gilding/seal-light.webp'), gold: require('@/assets/gilding/seal-gold.webp'), full: require('@/assets/gilding/seal-full.webp') },
  rope: { gold: require('@/assets/gilding/rope.webp'), shade: require('@/assets/gilding/rope-shade.webp'), light: require('@/assets/gilding/rope-light.webp') },
  star: { gold: require('@/assets/gilding/star.webp'), shade: require('@/assets/gilding/star-shade.webp'), light: require('@/assets/gilding/star-light.webp') },
  khatam: { gold: require('@/assets/gilding/khatam.webp'), shade: require('@/assets/gilding/khatam-shade.webp'), light: require('@/assets/gilding/khatam-light.webp') },
  ring: { gold: require('@/assets/gilding/ring.webp'), shade: require('@/assets/gilding/ring-shade.webp'), light: require('@/assets/gilding/ring-light.webp') },
  rosette: {
    shade: require('@/assets/gilding/rosette-shade.webp'), light: require('@/assets/gilding/rosette-light.webp'),
    gold: [
      require('@/assets/gilding/rosette-1.webp'), require('@/assets/gilding/rosette-2.webp'), require('@/assets/gilding/rosette-3.webp'), require('@/assets/gilding/rosette-4.webp'), require('@/assets/gilding/rosette-5.webp'),
      require('@/assets/gilding/rosette-6.webp'), require('@/assets/gilding/rosette-7.webp'), require('@/assets/gilding/rosette-8.webp'), require('@/assets/gilding/rosette-9.webp'), require('@/assets/gilding/rosette-10.webp'),
    ],
  },
  /** The ways of the tasmee', as figures of solid gold, and the shadow each casts. */
  emblems: {
    voice: { gold: require('@/assets/gilding/emblem-mic-gold.webp'), shade: require('@/assets/gilding/emblem-mic-shade.webp') },
    questions: { gold: require('@/assets/gilding/emblem-ask-gold.webp'), shade: require('@/assets/gilding/emblem-ask-shade.webp') },
    talqin: { gold: require('@/assets/gilding/emblem-phones-gold.webp'), shade: require('@/assets/gilding/emblem-phones-shade.webp') },
  },
  /** The kinds of question as leaves of the mushaf: what is shown in ink, what is recited or chosen marked in gold. */
  cues: {
    complete: { ink: require('@/assets/gilding/cue-complete-ink.webp'), marks: require('@/assets/gilding/cue-complete-marks.webp') },
    next: { ink: require('@/assets/gilding/cue-next-ink.webp'), marks: require('@/assets/gilding/cue-next-marks.webp') },
    previous: { ink: require('@/assets/gilding/cue-previous-ink.webp'), marks: require('@/assets/gilding/cue-previous-marks.webp') },
    surah: { ink: require('@/assets/gilding/cue-surah-ink.webp'), marks: require('@/assets/gilding/cue-surah-marks.webp') },
    similar: { ink: require('@/assets/gilding/cue-similar-ink.webp'), marks: require('@/assets/gilding/cue-similar-marks.webp') },
  },
  flower: require('@/assets/gilding/flower.webp'),
  bloom: require('@/assets/gilding/bloom.webp'),
  walnut: require('@/assets/gilding/walnut.webp'),
  border: require('@/assets/gilding/border.webp'),
  goldStar: require('@/assets/gilding/gold-star.webp'),
  pearlStars: [require('@/assets/gilding/pearl-star-0.webp'), require('@/assets/gilding/pearl-star-1.webp'), require('@/assets/gilding/pearl-star-2.webp')],
  emptyStar: require('@/assets/gilding/empty-star.webp'),
  chest: {
    frame: require('@/assets/gilding/chest-frame.webp'), skin: require('@/assets/gilding/chest-skin.webp'), shade: require('@/assets/gilding/chest-shade.webp'), light: require('@/assets/gilding/chest-light.webp'),
    gold: [require('@/assets/gilding/chest-gold-0.webp'), require('@/assets/gilding/chest-gold-1.webp'), require('@/assets/gilding/chest-gold-2.webp'), require('@/assets/gilding/chest-gold-3.webp'), require('@/assets/gilding/chest-gold-4.webp')],
  },
  juz: { skin: require('@/assets/gilding/juz-skin.webp'), shade: require('@/assets/gilding/juz-shade.webp'), light: require('@/assets/gilding/juz-light.webp'), gold: require('@/assets/gilding/juz-gold.webp') },
  lens: { gold: require('@/assets/gilding/lens-gold.webp'), shade: require('@/assets/gilding/lens-shade.webp'), light: require('@/assets/gilding/lens-light.webp') },
  book: {
    skin: require('@/assets/gilding/book-skin.webp'), silk: require('@/assets/gilding/book-silk.webp'), shade: require('@/assets/gilding/book-shade.webp'), light: require('@/assets/gilding/book-light.webp'), gold: require('@/assets/gilding/book-gold.webp'),
  },
  /** Whole boards, each one picture to lay on any colour: the leather's grain and its gold together. */
  board: {
    status: require('@/assets/gilding/card-status.webp'), square: require('@/assets/gilding/card-square.webp'),
    small: { status: require('@/assets/gilding/card-status-small.webp'), square: require('@/assets/gilding/card-square-small.webp') },
  },
};

/** The opening of Al-Fatiha as each way of reading sets it, in each script: its letters and its ayah marks, to be tinted. Pictures and not text: this small, a phone's own text settings would break its lines. */
export const leaves = {
  maghribi: {
    page: { ink: require('@/assets/gilding/leaf-maghribi-page-ink.webp'), marks: require('@/assets/gilding/leaf-maghribi-page-marks.webp') },
    flowing: { ink: require('@/assets/gilding/leaf-maghribi-flowing-ink.webp'), marks: require('@/assets/gilding/leaf-maghribi-flowing-marks.webp') },
    ayah: { ink: require('@/assets/gilding/leaf-maghribi-ayah-ink.webp'), marks: require('@/assets/gilding/leaf-maghribi-ayah-marks.webp') },
  },
  mashriqi: {
    page: { ink: require('@/assets/gilding/leaf-mashriqi-page-ink.webp'), marks: require('@/assets/gilding/leaf-mashriqi-page-marks.webp') },
    flowing: { ink: require('@/assets/gilding/leaf-mashriqi-flowing-ink.webp'), marks: require('@/assets/gilding/leaf-mashriqi-flowing-marks.webp') },
    ayah: { ink: require('@/assets/gilding/leaf-mashriqi-ayah-ink.webp'), marks: require('@/assets/gilding/leaf-mashriqi-ayah-marks.webp') },
  },
  hafs: {
    page: { ink: require('@/assets/gilding/leaf-hafs-page-ink.webp'), marks: require('@/assets/gilding/leaf-hafs-page-marks.webp') },
    flowing: { ink: require('@/assets/gilding/leaf-hafs-flowing-ink.webp'), marks: require('@/assets/gilding/leaf-hafs-flowing-marks.webp') },
    ayah: { ink: require('@/assets/gilding/leaf-hafs-ayah-ink.webp'), marks: require('@/assets/gilding/leaf-hafs-ayah-marks.webp') },
  },
} as const;
