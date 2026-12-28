# Reading without a connection

The Quran's text, goals, adhkar and prayer times need no network. This folder keeps the rest on the
phone when the reader asks for it: the settings' «دون اتصال» tab (`/settings?tab=offline`) and its
lists (`/offline?list=tafsir|sciences|translations`). Recitations and the adhkar's recordings have
their own downloads, linked from there. Android and iOS only; the web app always asks the network.

## Where it comes from

Quranpedia's own files, made for keeping offline copies (its API asks not to be crawled):

- the list of everything offered: `quranpedia.net/dumps/manifest.json` (`catalog.ts`, kept a day);
- a tafsir, i'rab, asbab or naskh book: `dumps/<kind>-book-<id>.json.gz`; a service (meanings,
  qira'at, similar ayahs, topics, narrations, reflections, fatwas): `dumps/<name>.json.gz`;
- a translation: `translation-books/<id>.json`;
- the printed mushafs: `api-quran-svg/warsh.zip` and `hafs.zip`, whose pages are byte for byte
  those served one by one; the coloured Hafs mushaf has no archive and comes page by page.

Three tafsirs that are scans (over 40 MB) are not offered. `authors.ts` gives the authors, which the
list leaves out. Inside an app the data needs no attribution; the credits page names the source.

## How it is kept (`documents/offline/`)

- `<id>.zip`: a mushaf, as downloaded; a page is read out of it alone (`zip.ts`).
- `<id>.data` and `<id>.index.json`: a book, service or translation. The source's file is unpacked
  piece by piece and cut into its ayahs (`pack.ts`), each decoded as the app shows it and written one
  after the other; the index says where each begins. A passage repeated for several ayahs is kept once.
- `tajweed/`: the coloured mushaf's fonts and texts.
- `<id>.meta.json`: written last. Without it, the item is not there.
- `<id>.part`: a download cut short, gone on with if the file is still the same at the source (ETag).

`library.ts` reads all this; `installer.ts` downloads and prepares; `store.ts` holds the queue (one
item at a time, while the app is open) and what the screens show.

## Who reads it

- `lib/quranpedia/offline-first.ts` (the `quranpedia` client): downloaded books and services first;
  lists of books, languages and translations from the network, or from the phone when it does not
  answer within 2.5 s.
- `printed-page-service.ts` and `tajweed-service.ts`: the phone before the network.

The source corrects its files often. A copy over a month old is offered again when the source has a
newer one.
