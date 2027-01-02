import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { page, PageBar } from '@/components/craft/page';
import { ClaspButton, LeatherBand } from '@/components/gilding/boards';
import { TodayRow } from '@/features/quran-reader/components/home/gilded-home';
import { gild } from '@/features/quran-reader/gilding';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { formatList, t } from '@/i18n';
import { BOOK_IDS, BOOK_UNITS, bookOf, chapterAt, isPoem, type BookId } from './books';
import { knownIn, lastBook, type MutunState } from './progress';
import { useMutun } from './provider';

const openBook = (book: BookId) => router.push({ pathname: '/mutun/[book]', params: { book } });
export const openUnit = (book: BookId, unit: number) => router.push({ pathname: '/mutun/[book]/[unit]', params: { book, unit: String(unit) } });
/** What a book holds: «٦١ بيتًا». */
export const sizeOf = (book: BookId) => t(isPoem(book) ? 'mutun.verses' : 'mutun.hadiths', { count: BOOK_UNITS[book] });
/** How much of it is memorised, or nothing yet. */
export function knownSoFar(state: MutunState, book: BookId): string {
  const known = knownIn(state, book), total = BOOK_UNITS[book];
  return known === total ? t('mutun.allKnown') : known ? t('mutun.known', { known, total }) : '';
}

/** «المتون»: where one stopped on the leather, then the books, each gilded as far as it is memorised. */
export function MutunScreen() {
  const { palette: p } = useReadingPreferences();
  const { state, ready } = useMutun();
  const last = ready ? lastBook(state) : undefined;
  return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar open title={t('mutun.title')} palette={p} back={{ label: t('common.back'), onPress: () => router.canGoBack() ? router.back() : router.replace('/') }} />
    <ScrollView showsVerticalScrollIndicator={false}>
      {last ? <Resume book={last} unit={state.books[last]!.unit} /> : <LeatherBand palette={p} style={{ paddingTop: 0 }}><Text style={{ color: gild(p).hideMuted, fontSize: 16, lineHeight: 27 }}>{t('mutun.intro')}</Text></LeatherBand>}
      <View style={[page.content, { paddingTop: 14, gap: 4 }]}>
        {BOOK_IDS.map((id) => {
          const known = knownIn(state, id), detail = formatList([t(`mutun.books.${id}.author`), sizeOf(id)]), said = knownSoFar(state, id);
          return <TodayRow key={id} title={t(`mutun.books.${id}.title`)} detail={said ? `${detail}\n${said}` : detail} share={known / BOOK_UNITS[id]} done={known === BOOK_UNITS[id]}
            label={formatList([t(`mutun.books.${id}.title`), detail, ...(said ? [said] : [])])} onPress={() => openBook(id)} palette={p} />;
        })}
      </View>
    </ScrollView>
  </SafeAreaView>;
}

/** The book last read, and the chapter one was in, with the way back into it. */
function Resume({ book, unit }: { book: BookId; unit: number }) {
  const { palette: p } = useReadingPreferences(), { hideMuted, foil } = gild(p), { chapters } = bookOf(book);
  return <View>
    <LeatherBand palette={p} style={{ alignItems: 'center', paddingTop: 4, paddingBottom: 44 }}>
      <Text style={{ color: hideMuted, fontSize: 16, lineHeight: 26, textAlign: 'center' }}>{formatList([t(`mutun.books.${book}.title`), t(isPoem(book) ? 'mutun.verse' : 'mutun.hadith', { number: unit })])}</Text>
      <Text accessibilityRole="header" style={{ color: foil, fontSize: 28, lineHeight: 48, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{chapters[chapterAt(bookOf(book), unit)].title}</Text>
    </LeatherBand>
    <View style={{ alignItems: 'center', marginTop: -29 }}><ClaspButton label={t('mutun.resume')} onPress={() => openUnit(book, unit)} palette={p} /></View>
  </View>;
}
