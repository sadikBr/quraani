import { useMemo, useState } from 'react';
import { Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { page, PageBar, Section } from '@/components/craft/page';
import { ClaspButton, LeatherBand } from '@/components/gilding/boards';
import { Line, Under, WordButton } from '@/components/gilding/lines';
import { Rail } from '@/components/gilding/pieces';
import { NumberSeal } from '@/components/gilding/sheet';
import { KeyboardRoom } from '@/components/keyboard-room';
import { Empty } from '@/components/ui';
import { LibraryEmpty, LibrarySearch } from '@/features/quran-reader/components/ui/library-chrome';
import { gild } from '@/features/quran-reader/gilding';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { formatList, t } from '@/i18n';
import { bare, BOOK_UNITS, bookOf, isBookId, isPoem, searchBook, type Book, type Chapter } from './books';
import { knownSoFar, openUnit, sizeOf } from './mutun-screen';
import { isKnown, knownIn } from './progress';
import { useMutun } from './provider';

/** The most found verses listed; a word in more of them than this is too common to look through. */
const MOST = 100;
/** Which verses a chapter holds. */
export const rangeOf = ({ from, to }: Chapter) => from === to ? t('mutun.single', { from }) : t('mutun.range', { from, to });

/** A book: what it is and how far one is in it on the leather, then its chapters, or what a search finds in it. */
export function BookScreen() {
  const { palette: p } = useReadingPreferences();
  const { book: id } = useLocalSearchParams<{ book?: string }>();
  const back = { label: t('mutun.back'), onPress: () => router.canGoBack() ? router.back() : router.replace('/mutun') };
  return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar open={isBookId(id)} title={isBookId(id) ? t(`mutun.books.${id}.title`) : t('mutun.title')} palette={p} back={back} />
    {isBookId(id) ? <Contents key={id} book={bookOf(id)} /> : <View style={page.content}><Empty icon="alert" palette={p} title={t('mutun.missing')} description={t('mutun.missingDetail')} /></View>}
  </SafeAreaView>;
}

function Contents({ book }: { book: Book }) {
  const { palette: p } = useReadingPreferences(), { hide, hideMuted } = gild(p);
  const { state } = useMutun();
  const [query, setQuery] = useState('');
  const { id, chapters } = book, poem = isPoem(id), found = useMemo(() => searchBook(book, query), [book, query]);
  const place = state.books[id], known = knownIn(state, id), said = knownSoFar(state, id);
  return <KeyboardRoom>
    <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'web' ? 'none' : 'on-drag'}>
      <LeatherBand palette={p} style={{ paddingTop: 0, paddingBottom: 44 }}>
        {known > 0 && <View style={{ paddingHorizontal: 4, marginBottom: 12 }}><Rail value={known / BOOK_UNITS[id]} palette={p} /></View>}
        <Text style={{ color: hide, fontSize: 17, lineHeight: 29 }}>{t(`mutun.books.${id}.about`)}</Text>
        <Text style={{ color: hideMuted, fontSize: 15, lineHeight: 24 }}>{formatList([t(`mutun.books.${id}.author`), sizeOf(id), ...(said ? [said] : [])])}</Text>
      </LeatherBand>
      <View style={{ alignItems: 'center', marginTop: -29 }}><ClaspButton label={t(place ? 'mutun.resume' : 'mutun.begin')} onPress={() => openUnit(id, place?.unit ?? 1)} palette={p} /></View>
      <View style={[page.content, { paddingTop: 12, gap: 20 }]}>
        <LibrarySearch value={query} onChange={setQuery} label={t('mutun.search')} placeholder={t('mutun.placeholder')} palette={p} />
        {found ? found.length ? <Section title={t('mutun.found', { count: found.length })} palette={p} style={{ gap: 0 }}>
          {found.slice(0, MOST).map(({ unit, title, detail }, i, all) => <Line key={unit} role="link" leading={<NumberSeal value={unit} on={isKnown(state, id, unit)} palette={p} />} title={title} detail={detail} lines={poem ? 2 : 1}
            label={formatList([t(poem ? 'mutun.verse' : 'mutun.hadith', { number: unit }), title])} last={i === all.length - 1} onPress={() => openUnit(id, unit)} palette={p} />)}
        </Section> : <LibraryEmpty title={t('mutun.none')} description={t('mutun.noneDetail')} icon="search" palette={p}><WordButton icon="restore" palette={p} onPress={() => setQuery('')}>{t('common.clearSearch')}</WordButton></LibraryEmpty>
          : <Section title={t(poem ? 'mutun.contents' : 'mutun.hadithContents')} palette={p} style={{ gap: 0 }}>
            {chapters.map((chapter, i) => {
              const total = chapter.to - chapter.from + 1, have = knownIn(state, id, chapter.from, chapter.to);
              const detail = poem ? formatList([rangeOf(chapter), ...(have === total ? [t('mutun.chapterKnown')] : have ? [t('mutun.known', { known: have, total })] : [])]) : bare(book.hadiths![i][0].text);
              return <Line key={chapter.from} role="link" leading={<NumberSeal value={i + 1} on={have === total} palette={p} />} title={chapter.title} detail={detail} lines={1}
                label={formatList([chapter.title, ...(poem ? [detail] : have ? [t('mutun.knownHadith')] : [])])} last={i === chapters.length - 1} onPress={() => openUnit(id, chapter.from)} palette={p} />;
            })}
          </Section>}
        <Under palette={p}>{t(`mutun.sources.${id}`)}</Under>
      </View>
    </ScrollView>
  </KeyboardRoom>;
}
