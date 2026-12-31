# Warsh tajweed colors

`warsh-azraq-v1.json` contains color offsets, not replacement Quran text. It is
bundled for offline use in both Quran text layouts and the settings preview.
Printed Warsh SVGs remain unchanged, as requested. Hafs continues to use its
separate Quranpedia annotations and printed color fonts.

## Sources and scope

- Quran text: [Quranpedia mushaf 4](https://api.quranpedia.net/v1/mushafs/4),
  King Fahd Complex Warsh V21 text, 114 surahs / 6,214 ayahs.
- Rule analysis: [QUD Quranic Phonemizer](https://github.com/QUD-Technologies/quranic-phonemizer),
  pinned commit `c48980e051dd88f0919e3148021823a3da06d4b5`, MIT (notice in
  `QUD-LICENSE.txt`). Its Warsh implementation is specifically **al-Azraq**.
- Rule provenance: the pinned repository's
  [Warsh research](https://github.com/QUD-Technologies/quranic-phonemizer/tree/c48980e051dd88f0919e3148021823a3da06d4b5/docs/warsh/research/v2),
  including references to Al-Nashr and Al-Wafi for naql, hamza, inclination,
  lam/raa and madd. The producer's default variant choices are recorded in the
  JSON metadata. This is an algorithmic annotation source, not a new claim of
  scholarly certification or a facsimile of a publisher's colored mushaf.

Every ayah is analyzed with ibtida at its start and waqf at its end. The app says
this in settings; continuously reading through an ayah boundary can change the
applicable rule. Internal optional stop signs do not force stops. Other Warsh
routes and selectable awjuh are outside this feature's scope. Colors identify
rule families, not durations. When rules overlap, the generator uses documented
precedence and displays one color. The common palette follows the app's existing
Hafs palette; Warsh-specific colors are explained in its settings legend.

The generator uses the analysis source-unit placements, not a regex over Hafs
text or a guessed mapping between Hafs and Warsh ayah numbers. Only explicitly
classified source units are colored. Silent-letter coloring does not spread to
the pronounced consonant which triggered an assimilation. Warsh raa tarqiq and
lam taghliz are assigned only to the classified raa/lam, with generic emphasis
in the divine name left in the ordinary ink.

One correction is made to the producer's raa (`keep_heavy`): it thins an open or a damma raa after the
kasra of an attached «ب» or «ل» (بربك, لربك, للرحمن), and a still raa after the vowel naql left (اذ ارسلنا),
which النجوم الطوالع (107, 111–112) and مذكرة في أحكام الترتيل (20) keep heavy. 111 places.

A second one (`completed`) mends what a reading of the letters themselves finds wrong: a dal of «قد» merged
into a dad or a zah has no qalqala (17 places), and ten rules the producer missed are added: the connected
madd of البريئة and خطيئتي, the noon of «أن» before a raa, the hidden noon of ننجي, and two still baas.

## Reproduce and validate

1. Check out the exact annotator commit above outside this application.
2. With Python 3.11+ and PyYAML available, export the Warsh text as the app reads it from its
   bundled copy (`assets/quran`), then run the generator on it, from this repository:

```sh
bun scripts/export-app-text.mjs 4 /tmp/app-warsh-text.json
python3 scripts/generate-warsh-tajweed.py \
  --source /path/to/quranic-phonemizer \
  --corpus /tmp/app-warsh-text.json
bun test tests/warsh-tajweed.test.js tests/bundled-quran.test.js
```

The app has no Python dependency and makes no phonemizer/server request at
runtime. Generation fails without writing production data if any ayah cannot be
analyzed or differs from the analysed text by more than a few characters. The
complete 6,214-ayah generation passed with zero errors on 2026-11-12, for the
text bundled that day (the same on 2026-10-09 for the text of the time). This
verifies coverage and alignment, not independent scholarly review of every rule.

Alignment compares all Unicode scalars, allowing only presentation tatweel,
whitespace, rub-el-hizb marks and RLM to be excluded from the comparison, and
canonical Unicode equivalence. In this snapshot the only remaining encoding
differences are composed maddah in 67:9 and combining-mark order in 67:10. Original
Quranpedia characters are retained at every position; NFD is used solely for the
source-to-original offset map. The stored fingerprint includes original letters,
diacritics, spacing and signs. Runtime rejects shifted/mismatching annotations,
invalid ranges and any Hafs reference, leaving complete plain text available.

The source corpus SHA-256, pinned annotator commit, boundary policy and variant
profile are recorded in the JSON. Decoder caches are limited to four surahs.
Warsh V21 and Hafs V22 document fonts are separately cached and embedded so that
the native joined-text renderer cannot display one edition using the other's
font. Practice hides/reveals the existing colored words without changing text.

## The bundled text (2026-11-12)

The colours are generated from the Warsh text bundled with the app, in the spelling the app
gives it (`src/lib/quranpedia/encoding.ts`), so every ayah's fingerprint matches
(`tests/bundled-quran.test.js`), and they are regenerated whenever a new copy of the text is
bundled. In eleven ayahs that text differs from the analysed King Fahd source in a sign or a
letter (`assets/quran/README.md`; listed in the JSON as `differing`): their colours are carried
over the characters that match, and the differing ones stay in plain ink.

## `lessons-v1.json`

The examples of «تعلّم التجويد», written by `scripts/generate-tajweed-lessons.py` from the words
listed in `scripts/tajweed-lessons.source.json`: words of the bundled Warsh and Hafs texts, where
their ruling lies, and the outlines of their letters, shaped with the bundled mushaf fonts. The
script stops if the mushaf's own spelling (its sukun, open tanween and small mim) does not say the
ruling the letters call for. Run it again after changing the bundled texts, the fonts or the list;
`tests/tajweed-lessons.test.js` checks every word against the texts, and the Warsh rulings against
`warsh-azraq-v1.json`. The rules themselves come from the books cited in `src/features/tajweed/lessons.ts`.

## `practice-v1.json`

The surahs practised on after the lessons (the Fatiha, and 114 back to 93), whole, written by the same
script: each glyph of a word says the number of its rule (`rules`, from 1), and `finds` is what is asked:
an ayah, a rule, and the words that have it. An ayah is read as one stops at its end. The rules in Warsh
are those of `warsh-azraq-v1.json`, but for merged letters, which have no colour there; the script
stops if the letters call for a rule the colours do not have. Those in Hafs are read off the letters and
signs alone. The outlines of the letters are in `lessons-v1.json`.
