import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { ClaspButton } from '@/components/gilding/boards';
import { Under, WordButton } from '@/components/gilding/lines';
import { Book } from '@/components/gilding/pieces';
import { LeatherFoot, sheetLine } from '@/components/gilding/sheet';
import { useReaderContent } from '../../hooks/use-reader-content';
import { useQuranFont } from '../../hooks/use-quran-font';
import { useBookmarks } from '../../state/bookmarks-provider';
import { useReadingPreferences } from '../../state/reading-preferences-provider';
import { createQuranSearch, normalizeArabicSearch, type QuranSearchResult } from '../../utils/search';
import { filterSavedAyahs, savedAyahs, type SavedAyahOrder } from '../../utils/saved-ayahs';
import { ayahKey } from '../../utils/references';
import { IconButton, ReaderIcon } from '../ui/reader-chrome';
import { LibraryEmpty, LibraryHead, LibrarySearch, LibraryTabs, WordChoice, libraryStyles as l } from '../ui/library-chrome';
import { ReaderButton } from '../reading/reader-button';
import { readerLayout } from '../../design';
import type { ReaderPalette } from '../../theme';
import { AyahResult } from './ayah-result';
import { groupsAt, groupsOf, noteAt, notedAyahs } from '@/features/notes/model';
import { noteKey, useNotes } from '@/features/notes/provider';
import { darkHead, gild } from '@/features/quran-reader/gilding';
import { t } from '@/i18n';

// eslint-disable-next-line no-restricted-syntax -- Quran words used as search queries
const examples = ['الرحمن الرحيم', 'الحمد لله', 'السماوات والأرض', 'المؤمنين', 'جنات تجري', 'الصلاة'];
const orders = [{ value: 'quran', get label() { return t('library.bookmarks.order.quran'); } }, { value: 'recent', get label() { return t('library.bookmarks.order.recent'); } }] as const;

/** Bookmarks enough to be worth searching and ordering. */
const MANY = 8;
/**
 * Searching the Quran (`/search`) and the ayahs one has marked to come back to (`/bookmarks`,
 * `saved`): the ayahs set like the mushaf, the words searched for written in gold.
 */
export function SearchScreen({ saved = false }: { saved?: boolean }) {
  const { palette: p, dark } = useReadingPreferences();
  const { content, error, refresh } = useReaderContent();
  const { bookmarks, toggle, ready, error: storageError } = useBookmarks();
  const font = useQuranFont();
  const list = useRef<FlatList<QuranSearchResult>>(null);
  const [query, setQuery] = useState(''), [debounced, setDebounced] = useState('');
  const [order, setOrder] = useState<SavedAyahOrder>('quran');
  const [removed, setRemoved] = useState<QuranSearchResult>();
  const [limit, setLimit] = useState(50);
  useEffect(() => { const timer = setTimeout(() => setDebounced(query), 180); return () => clearTimeout(timer); }, [query]);
  const search = useMemo(() => content && !saved ? createQuranSearch(content.data.quran) : null, [content, saved]);
  const { notes } = useNotes();
  const groups = saved ? groupsOf(notes) : [], noted = useMemo(() => saved ? notedAyahs(notes) : [], [saved, notes]);
  // What the list shows: every mark, the ayahs with a note, or a group's marks.
  const [filter, setFilter] = useState('all');
  const shownFilter = filter === 'noted' ? noted.length ? filter : 'all' : groups.some((g) => g.id === filter) ? filter : 'all';
  const allSaved = useMemo(() => content && saved ? savedAyahs(content.data.quran, bookmarks) : [], [content, saved, bookmarks]);
  const savedItems = useMemo(() => {
    if (shownFilter === 'all') return allSaved;
    // A note needs no mark: noted ayahs are found whether marked or not (the latest last, as marks are kept).
    if (shownFilter === 'noted') return content ? savedAyahs(content.data.quran, noted.map((key) => `${content.data.quran.id}:${key}`).reverse()) : [];
    return allSaved.filter((item) => notes.members[noteKey(item.reference)]?.groups.includes(shownFilter));
  }, [allSaved, shownFilter, noted, notes, content]);
  const bookmarkSet = useMemo(() => new Set(bookmarks), [bookmarks]);
  // Each ayah's own end mark, as the mushaf's font draws it.
  const markerOf = useMemo(() => {
    const surahs = content?.data.quran.surahs ?? [];
    return (surah: number, ayah: number) => {
      const chapter = surahs[surah - 1]?.number === surah ? surahs[surah - 1] : surahs.find((value) => value.number === surah);
      return (chapter?.ayahs[ayah - 1]?.ayahNumber === ayah ? chapter.ayahs[ayah - 1] : chapter?.ayahs.find((value) => value.ayahNumber === ayah))?.marker;
    };
  }, [content]);
  const matches = useMemo(() => {
    if (saved) { const items = filterSavedAyahs(savedItems, debounced, order); return { items, total: items.length }; }
    if (!search) return { items: [] as QuranSearchResult[], total: 0 };
    const first = search(debounced, { limit: 50 });
    const items = [...first.items];
    for (let offset = 50; offset < Math.min(limit, first.total); offset += 100) items.push(...search(debounced, { offset, limit: Math.min(100, limit - offset) }).items);
    return { items, total: first.total };
  }, [search, saved, savedItems, debounced, order, limit]);
  const hasSearch = normalizeArabicSearch(debounced).length >= 2;
  const filtering = !!normalizeArabicSearch(debounced), searching = query !== debounced;
  const available = !!content && font.loaded && (!saved || ready);
  const changeQuery = (value: string) => { setQuery(value); setLimit(50); toTop(); };
  const open = (item: QuranSearchResult) => router.dismissTo({ pathname: '/', params: { surah: String(item.reference.surahNumber), ayah: String(item.reference.ayahNumber) } });
  const save = (item: QuranSearchResult) => {
    const key = ayahKey(item.reference);
    setRemoved(saved && bookmarkSet.has(key) ? item : undefined); toggle(key);
  };
  const undo = () => { if (removed && !bookmarkSet.has(ayahKey(removed.reference))) toggle(ayahKey(removed.reference)); setRemoved(undefined); };
  const toTop = () => list.current?.scrollToOffset({ offset: 0, animated: false });
  // What the head holds: the marks' groups when there are any, and searching when there is enough to search.
  const grouped = saved && (groups.length > 0 || noted.length > 0), searchable = !saved || allSaved.length >= MANY || !!query;
  const filters = [{ value: 'all', label: t('notes.filter.all') }, ...(noted.length ? [{ value: 'noted', label: t('notes.filter.noted') }] : []), ...groups.map((g) => ({ value: g.id, label: g.name }))];
  return <SafeAreaView style={[l.root, { backgroundColor: p.background }]}>
    <StatusBar style={darkHead(p, dark) ? 'light' : 'dark'} />
    <LibraryHead title={saved ? t('library.bookmarks.title') : t('library.search.title')} palette={p}
      actions={saved && groups.length > 0 ? <IconButton name="pencil" label={t('notes.groups.manage')} palette={p} onPress={() => router.push('/bookmark-groups')} /> : undefined}>
      {saved && !grouped && !searchable ? null : <>
        {grouped && <ScrollView horizontal showsHorizontalScrollIndicator={false}><WordChoice options={filters} value={shownFilter} onChange={(value) => { setFilter(value); toTop(); }} label={t('notes.filter.label')} palette={p} /></ScrollView>}
        {searchable && <LibrarySearch value={query} onChange={changeQuery} label={saved ? t('library.bookmarks.search.label') : t('library.search.label')} placeholder={saved ? t('library.bookmarks.search.placeholder') : t('library.search.placeholder')} palette={p} />}
        {saved && searchable && <LibraryTabs options={orders} value={order} onChange={(value) => { setOrder(value); toTop(); }} label={t('library.bookmarks.order.label')} palette={p} />}
      </>}
    </LibraryHead>
    <FlatList ref={list} data={available ? matches.items : []} keyExtractor={item => ayahKey(item.reference)} style={l.list} contentContainerStyle={l.content}
      initialNumToRender={6} maxToRenderPerBatch={8} windowSize={7} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'web' ? 'none' : 'on-drag'} showsVerticalScrollIndicator={false}
      ListHeaderComponent={<View>
        {storageError && <Text accessibilityRole="alert" style={{ color: p.destructive, fontSize: 13, marginBottom: 12 }}>{t('library.bookmarks.storageError')}</Text>}
        {content?.stale && <Text style={{ color: p.mutedForeground, fontSize: 12, marginBottom: 10 }}>{t('library.stale')}</Text>}
        {available && (saved && (allSaved.length >= MANY && savedItems.length > 0 || filtering) || hasSearch) && <View style={l.results}>
          <Text style={{ color: p.foreground, fontSize: 19, lineHeight: 31, fontFamily: 'ReaderNaskhBold' }}>{saved ? filtering ? t('library.bookmarks.results.filtered') : order === 'recent' ? t('library.bookmarks.results.recent') : t('library.bookmarks.results.quran') : t('library.searchResults')}</Text>
          {searching ? <ActivityIndicator accessibilityLabel={t('library.search.searching')} size="small" color={p.primary} /> : <Text accessibilityLiveRegion="polite" style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 21 }}>{saved ? t('library.bookmarks.count', { count: matches.total }) : t('library.search.count', { count: matches.total })}</Text>}
        </View>}
      </View>}
      ListEmptyComponent={error && !content || font.error ? <LibraryEmpty title={t('library.loadError')} description={t('common.checkConnection')} icon="book" palette={p}><ReaderButton palette={p} onPress={refresh}>{t('common.retry')}</ReaderButton></LibraryEmpty>
        : !available ? <View style={l.status}><ActivityIndicator accessibilityLabel={t('library.preparing')} color={p.primary} /></View>
        : shownFilter !== 'all' && !filtering ? <LibraryEmpty title={t('notes.emptyFilter.title')} description={shownFilter === 'noted' ? t('notes.emptyFilter.notedDetail') : t('notes.emptyFilter.groupDetail')} icon={shownFilter === 'noted' ? 'note' : 'layers'} palette={p} />
        : !saved && !hasSearch ? <Suggestions palette={p} onChoose={changeQuery} />
        : saved && !filtering ? <NoMarks palette={p} />
        : <LibraryEmpty title={saved ? t('library.bookmarks.empty.noMatchTitle') : t('library.search.empty.noMatchTitle')} description={saved ? t('library.bookmarks.empty.noMatchDescription') : t('library.search.empty.noMatchDescription')} icon="search" palette={p}>
          <WordButton icon="restore" palette={p} onPress={() => changeQuery('')}>{saved ? t('library.bookmarks.empty.showAll') : t('common.clearSearch')}</WordButton>
        </LibraryEmpty>}
      ListFooterComponent={available && !saved && matches.items.length > 0 && matches.items.length < matches.total ? <View style={s.more}><ReaderButton palette={p} onPress={() => setLimit(value => Math.min(value + 50, matches.total))}>{t('library.search.showMore')}</ReaderButton></View> : null}
      onEndReachedThreshold={0.5} onEndReached={() => { if (!saved && !searching && limit < matches.total) setLimit(value => Math.min(value + 50, matches.total)); }}
      renderItem={({ item }) => <AyahResult item={item} palette={p} fontFamily={font.fontFamily} display={font.display} marker={markerOf(item.reference.surahNumber, item.reference.ayahNumber)}
        query={filtering ? debounced : ''} lines={saved ? 8 : 4} bookmarked={bookmarkSet.has(ayahKey(item.reference))} canSave={ready} note={saved ? noteAt(notes, noteKey(item.reference)) : ''} groups={saved ? groupsAt(notes, noteKey(item.reference)).map((g) => g.name) : none}
        onNote={saved ? () => router.push({ pathname: '/ayah-note', params: { surah: item.reference.surahNumber, ayah: item.reference.ayahNumber } }) : undefined} onOpen={() => open(item)} onSave={() => save(item)} />} />
    {removed && <LeatherFoot palette={p} style={s.undo}>
      <Text accessibilityLiveRegion="polite" style={{ color: gild(p).hide, fontSize: 16, lineHeight: 25, flex: 1 }}>{t('library.bookmarks.removed')}</Text>
      <WordButton icon="restore" label={t('library.bookmarks.undoLabel')} onPress={undo} palette={p}>{t('library.bookmarks.undo')}</WordButton>
    </LeatherFoot>}
  </SafeAreaView>;
}

const none: string[] = [];

/** Before anything is looked for: how, and a few words of the Quran to begin with. */
function Suggestions({ onChoose, palette: p }: { onChoose: (query: string) => void; palette: ReaderPalette }) {
  return <View>
    <Text accessibilityRole="header" style={{ color: p.foreground, fontSize: 24, lineHeight: 40, fontFamily: 'ReaderNaskhBold' }}>{t('library.search.empty.title')}</Text>
    <Text style={{ color: p.mutedForeground, fontSize: 15, lineHeight: 24, marginBottom: 6 }}>{t('library.search.empty.description')}</Text>
    {examples.map((example, i) => <Pressable key={example} accessibilityRole="button" accessibilityLabel={t('library.search.suggestion', { query: example })} onPress={() => onChoose(example)}
      style={({ pressed }) => [s.suggestion, { borderColor: sheetLine(p), borderBottomWidth: i === examples.length - 1 ? 0 : 1, opacity: pressed ? 0.6 : 1 }]}>
      <Text style={{ flex: 1, color: p.foreground, fontSize: 21, lineHeight: 36, fontFamily: 'ReaderNaskhBold' }}>{example}</Text>
      <ReaderIcon name="search" color={p.ornament} size={18} />
    </Pressable>)}
  </View>;
}

/** Before any ayah is marked: the mushaf with its ribbon, and the way to find one. */
function NoMarks({ palette: p }: { palette: ReaderPalette }) {
  return <View style={{ alignItems: 'center', gap: 6 }}>
    <Book width={210} palette={p} />
    <Text accessibilityRole="header" style={{ color: p.foreground, fontSize: 24, lineHeight: 40, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{t('library.bookmarks.empty.title')}</Text>
    <Under palette={p}>{t('library.bookmarks.empty.description')}</Under>
    <View style={{ marginTop: 14 }}><ClaspButton icon="search" label={t('library.bookmarks.empty.findAyah')} onPress={() => router.push('/search')} palette={p} /></View>
  </View>;
}

const s = StyleSheet.create({
  suggestion: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 62, paddingVertical: 8 },
  more: { paddingTop: 16 },
  undo: { flexDirection: 'row', width: '100%', maxWidth: readerLayout.maxWidth, alignSelf: 'center', gap: 14 },
});
