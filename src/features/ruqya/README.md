# «الرقية الشرعية»

Only what the Sunnah reports, by decision: no longer list of ayahs people customarily read. Each
item of `ruqya.json` is word for word in the book it names (checked in Hadith API's texts of the two
Sahihs, Abu Dawud, at-Tirmidhi and Ibn Majah), and has a number only where one is reported; its
ayahs are read from the mushaf. Two are not in those texts:

- `words`: Ahmad's Musnad (15461), compared with Hisn 247 and dorar.net. Graded hasan by al-Albani
  (as-Sahiha 2995) and sahih by Ibn Baz; al-Arna'ut finds the chain weak.
- `sting`: at-Tabarani, from Ali. Graded hasan by al-Haythami and sahih by al-Albani; others find it weak.

The list was compared with al-Qahtani's «العلاج بالرقى من الكتاب والسنة». Left out as weak:
«ربنا الله الذي في السماء» (Abu Dawud 3892).

Said one after another in the adhkar's session (`DhikrSession`),
counted from the beginning each time. Tested in `tests/ruqya.test.js`.
