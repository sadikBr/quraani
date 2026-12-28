/** The pictures of the gilded pieces. `*-shade` and `*-light` are what shades and lights a flat colour (tinted with the theme); the rest are gold leaf, walnut and pearl as they are. Made by `gilding/source` in the `design-library` branch. */
export const pictures = {
  leather: { shade: require('@/assets/gilding/leather-shade.webp'), light: require('@/assets/gilding/leather-light.webp') },
  cover: { skin: require('@/assets/gilding/cover-skin.webp'), shade: require('@/assets/gilding/cover-shade.webp'), light: require('@/assets/gilding/cover-light.webp') },
  bands: {
    khatma: { gold: require('@/assets/gilding/band-khatma.webp'), shade: require('@/assets/gilding/band-khatma-shade.webp'), light: require('@/assets/gilding/band-khatma-light.webp') },
    revision: { gold: require('@/assets/gilding/band-revision.webp'), shade: require('@/assets/gilding/band-revision-shade.webp'), light: require('@/assets/gilding/band-revision-light.webp') },
    memorization: { gold: require('@/assets/gilding/band-memorization.webp'), shade: require('@/assets/gilding/band-memorization-shade.webp'), light: require('@/assets/gilding/band-memorization-light.webp') },
    wird: { gold: require('@/assets/gilding/band-wird.webp'), shade: require('@/assets/gilding/band-wird-shade.webp'), light: require('@/assets/gilding/band-wird-light.webp') },
  },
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
  /** Round medallions by their number of parts: a leather board each, the gold of its parts on one sheet (`medallion-parts.ts` says where), and the rim that is gold in all. */
  medallion: {
    rim: require('@/assets/gilding/shamsa-rim.webp'), smallRim: require('@/assets/gilding/mark-rim.webp'),
    large: {
      7: { skin: require('@/assets/gilding/shamsa-7-skin.webp'), shade: require('@/assets/gilding/shamsa-7-shade.webp'), light: require('@/assets/gilding/shamsa-7-light.webp'), gold: require('@/assets/gilding/shamsa-7-gold.webp') },
      13: { skin: require('@/assets/gilding/shamsa-13-skin.webp'), shade: require('@/assets/gilding/shamsa-13-shade.webp'), light: require('@/assets/gilding/shamsa-13-light.webp'), gold: require('@/assets/gilding/shamsa-13-gold.webp') },
      15: { skin: require('@/assets/gilding/shamsa-15-skin.webp'), shade: require('@/assets/gilding/shamsa-15-shade.webp'), light: require('@/assets/gilding/shamsa-15-light.webp'), gold: require('@/assets/gilding/shamsa-15-gold.webp') },
      20: { skin: require('@/assets/gilding/shamsa-20-skin.webp'), shade: require('@/assets/gilding/shamsa-20-shade.webp'), light: require('@/assets/gilding/shamsa-20-light.webp'), gold: require('@/assets/gilding/shamsa-20-gold.webp') },
      23: { skin: require('@/assets/gilding/shamsa-23-skin.webp'), shade: require('@/assets/gilding/shamsa-23-shade.webp'), light: require('@/assets/gilding/shamsa-23-light.webp'), gold: require('@/assets/gilding/shamsa-23-gold.webp') },
      30: { skin: require('@/assets/gilding/shamsa-30-skin.webp'), shade: require('@/assets/gilding/shamsa-30-shade.webp'), light: require('@/assets/gilding/shamsa-30-light.webp'), gold: require('@/assets/gilding/shamsa-30-gold.webp') },
    },
    small: {
      7: { shade: require('@/assets/gilding/mark-7-shade.webp'), light: require('@/assets/gilding/mark-7-light.webp'), gold: require('@/assets/gilding/mark-7-gold.webp') },
      10: { shade: require('@/assets/gilding/mark-10-shade.webp'), light: require('@/assets/gilding/mark-10-light.webp'), gold: require('@/assets/gilding/mark-10-gold.webp') },
    },
  },
  /** The board a halaqa sits round: like the medallions, bare, its gold whole. */
  seats: { skin: require('@/assets/gilding/seats-skin.webp'), shade: require('@/assets/gilding/seats-shade.webp'), light: require('@/assets/gilding/seats-light.webp'), gold: require('@/assets/gilding/seats-gold.webp') },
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
