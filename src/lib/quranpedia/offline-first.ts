import type { AyahNote, BookService, Fatwa, MeaningsBook, QiraaWord, Saying, ServiceBook, SimilarGroup, Topic, TranslationLanguage } from './ayah-services';
import { QuranpediaClient, type ContentResult } from './client';
import type { RelatedText } from './related-content';

/** The services given whole for an ayah, that can be kept on the phone, by their name at the source. */
export interface SavedServices {
  meanings: MeaningsBook[]; similar: SimilarGroup[]; qiraat: QiraaWord[]; topics: Topic[];
  fatwa: Fatwa[]; notes: AyahNote[]; sayings: Saying[];
}
export type SavedService = keyof SavedServices;

/** What the reader downloaded to read without a connection (`features/offline`). */
export interface SavedContent {
  /** A downloaded book on an ayah; null when it says nothing of it, undefined when it was not downloaded. */
  book: (id: number, surah: number, ayah: number) => RelatedText | null | undefined;
  /** The downloaded books of a kind that treat the ayah. */
  books: (service: BookService, surah: number, ayah: number) => ServiceBook[];
  service: <K extends SavedService>(name: K, surah: number, ayah: number) => SavedServices[K] | undefined;
  languages: (surah: number, ayah: number) => TranslationLanguage[];
  translations: (language: string, surah: number, ayah: number) => RelatedText[];
}

/** How long the network is waited for when the phone has an answer of its own. */
const PATIENCE_MS = 2500;

/**
 * Quranpedia, with what was downloaded first. A downloaded book or service is read from the phone.
 * Lists (the books on an ayah, the languages, a language's translations) are longer at the source,
 * so it is asked; without an answer soon, the list is what the phone has.
 */
export class OfflineFirstClient extends QuranpediaClient {
  constructor(private readonly saved: SavedContent, options: ConstructorParameters<typeof QuranpediaClient>[0] = {}, private readonly patienceMs = PATIENCE_MS) { super(options); }

  private here<T>(data: T): ContentResult<T> { return { data, fetchedAt: 0, source: 'saved', stale: false }; }
  private async orHere<T>(ask: Promise<ContentResult<T[]>>, saved: T[]): Promise<ContentResult<T[]>> {
    if (!saved.length) return ask;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const late = new Promise<ContentResult<T[]>>((resolve) => { timer = setTimeout(() => resolve(this.here(saved)), this.patienceMs); });
    try {
      const answer = await Promise.race([ask.catch(() => null), late]);
      return answer?.data.length ? answer : this.here(saved);
    } finally { clearTimeout(timer); }
  }
  private async whole<K extends SavedService>(name: K, surah: number, ayah: number, ask: () => Promise<ContentResult<SavedServices[K]>>) {
    const saved = this.saved.service(name, surah, ayah);
    return saved ? this.here(saved) : ask();
  }

  override async getBookContent(surah: number, ayah: number, book: number): Promise<ContentResult<RelatedText>> {
    const saved = this.saved.book(book, surah, ayah);
    return saved ? this.here(saved) : super.getBookContent(surah, ayah, book);
  }
  override getAyahBooks(surah: number, ayah: number, service: BookService) { return this.orHere(super.getAyahBooks(surah, ayah, service), this.saved.books(service, surah, ayah)); }
  override getTranslationLanguages(surah: number, ayah: number) { return this.orHere(super.getTranslationLanguages(surah, ayah), this.saved.languages(surah, ayah)); }
  override getTranslations(surah: number, ayah: number, language: string) { return this.orHere(super.getTranslations(surah, ayah, language), this.saved.translations(language, surah, ayah)); }
  override getMeanings(surah: number, ayah: number) { return this.whole('meanings', surah, ayah, () => super.getMeanings(surah, ayah)); }
  override getSimilar(surah: number, ayah: number) { return this.whole('similar', surah, ayah, () => super.getSimilar(surah, ayah)); }
  override getQiraat(surah: number, ayah: number) { return this.whole('qiraat', surah, ayah, () => super.getQiraat(surah, ayah)); }
  override getTopics(surah: number, ayah: number) { return this.whole('topics', surah, ayah, () => super.getTopics(surah, ayah)); }
  override getFatwas(surah: number, ayah: number) { return this.whole('fatwa', surah, ayah, () => super.getFatwas(surah, ayah)); }
  override getNotes(surah: number, ayah: number) { return this.whole('notes', surah, ayah, () => super.getNotes(surah, ayah)); }
  override getSayings(surah: number, ayah: number) { return this.whole('sayings', surah, ayah, () => super.getSayings(surah, ayah)); }
}
