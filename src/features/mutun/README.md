# «المتون»

The forty hadiths of an-Nawawi and four poems on reciting the Quran, offline, to read and memorise:
opened from the mushaf's tools and from «تعلّم التجويد». A book opens on its contents, and each
chapter (or hadith) on a page of its own, where its second halves (or its words) can be put out of
sight, its verses marked as memorised, and the lesson on it opened.

`books.ts` reads the texts (`data/`, built by `scripts/mutun`, see its README for where they are
from) when a book is first opened; `progress.ts` keeps the verse one stopped at and what is
memorised, synced with the account and in the backup. Tested in `tests/mutun.test.js`.
