# The texts of «المتون»

`build.py` writes `src/features/mutun/data/*.json`; do not edit those by hand. It needs the two
sources below and holds, each with its place, every reading settled by hand.

```
git clone https://github.com/jashan190/hifz-al-mutun-          # Apache 2.0, at 75940e7
curl -O https://raw.githubusercontent.com/fawazahmed0/hadith-api/1/editions/ara-nawawi.json   # Unlicense
python3 -I scripts/mutun/build.py hifz-al-mutun- ara-nawawi.json
```

| Book | Text from | Checked against |
| --- | --- | --- |
| الأربعون النووية | hadith-api | OpenITI Shamela 12836 and its commentary, word by word; hifz-al-mutun. Last letters left bare (سَمِعْت) were given their vowel; who reported each is in an-Nawawi's words as printed |
| تحفة الأطفال | hifz-al-mutun | both printed texts in OpenITI (JK, Shamela 9632), letter by letter; four vowelled copies |
| المقدمة الجزرية | hifz-al-mutun | OpenITI Shamela 12093, letter by letter; two vowelled copies. Verses 107 and 109 are later additions, as its edition says |
| الشاطبية | hifz-al-mutun (Ayman Suwaid's edition) | al-Qasim's (1445) and az-Zu'bi's (1426) editions, letter by letter and mark by mark. Where the editions differ on purpose Suwaid's is kept |
| الدرر اللوامع | `sources/durar.txt`, from ragragua.blogspot.com | the order and the opening words of every verse in another copy (kmbenjel/atraf). Its vowels are the edition's own, many words have none; typing slips were corrected, some after a discussion of the text at mtafsir.net/threads/32435. The verses on makharij added after it are left out |

A better vowelled, freely usable edition of الدرر اللوامع would be welcome.
