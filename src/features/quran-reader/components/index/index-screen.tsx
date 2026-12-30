import { darkHead, gild } from '@/features/quran-reader/gilding';
import { memo, useMemo, useRef, useState } from 'react';
import { router } from 'expo-router';
import { ActivityIndicator, FlatList, Platform, Pressable, StyleSheet, Text as NativeText, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { ArabicText as Text } from '@/components/arabic-text';
import { WordButton } from '@/components/gilding/lines';
import { JuzVolume } from '@/components/gilding/pieces';
import { NumberSeal, sheetLine } from '@/components/gilding/sheet';
import { Beads } from '@/components/craft/marks';
import { useReaderContent } from '../../hooks/use-reader-content';
import { useQuranFont } from '../../hooks/use-quran-font';
import { useReadingPlace } from '../../hooks/use-reading-place';
import { useReadingPreferences } from '../../state/reading-preferences-provider';
import { calligraphyStyle, surahNameGlyph } from '../../utils/reader-typography';
import { readerIndexItems, type IndexKind, type ReaderIndexItem, type RevelationFilter } from '../../utils/reader-index';
import { readerLayout } from '../../design';
import type { ReaderPalette } from '../../theme';
import { ReaderButton } from '../reading/reader-button';
import { LibraryEmpty, LibraryHead, LibrarySearch, LibraryTabs, WordChoice, libraryStyles as l } from '../ui/library-chrome';
import { formatList, formatNumber, t } from '@/i18n';

const tabs = [{ value: 'surah', get label() { return t('library.index.tabs.surah'); } }, { value: 'juz', get label() { return t('library.index.tabs.juz'); } }, { value: 'hizb', get label() { return t('library.index.tabs.hizb'); } }] as const;
/** The juz' are laid out three to a row, as the volumes they are bound in. */
const COLUMNS = 3, GAP = 12;

export function IndexScreen() {
  const { content, loading, error, refresh } = useReaderContent();
  const { palette: p, dark } = useReadingPreferences();
  const font = useQuranFont();
  const { width } = useWindowDimensions();
  const list = useRef<FlatList<ReaderIndexItem>>(null);
  const [kind, setKind] = useState<IndexKind>('surah'), [query, setQuery] = useState('');
  const [revelation, setRevelation] = useState<RevelationFilter>('all');
  const items = useMemo(() => content ? readerIndexItems(content.data, kind, query, revelation) : [], [content, kind, query, revelation]);
  const place = useReadingPlace(content?.data);
  const current = !place ? null : kind === 'surah' ? place.surah : kind === 'juz' ? place.juz : place.hizb;
  const open = (item: ReaderIndexItem) => router.dismissTo({ pathname: '/', params: { surah: String(item.start.surahNumber), ayah: String(item.start.ayahNumber) } });
  const changeQuery = (value: string) => { setQuery(value); list.current?.scrollToOffset({ offset: 0, animated: false }); };
  const changeRevelation = (value: RevelationFilter) => { setRevelation(value); list.current?.scrollToOffset({ offset: 0, animated: false }); };
  const placeholder = t(`library.index.search.placeholder.${kind}`);
  const grid = kind === 'juz';
  const tile = Math.floor((Math.min(width, readerLayout.maxWidth) - readerLayout.gutter * 2 - GAP * (COLUMNS - 1)) / COLUMNS);
  const calligraphy = font.loaded;
  return <SafeAreaView style={[l.root, { backgroundColor: p.background }]}>
    <StatusBar style={darkHead(p, dark) ? 'light' : 'dark'} />
    <LibraryHead title={t('library.index.title')} palette={p}>
      <LibraryTabs options={tabs} value={kind} onChange={value => { setKind(value); changeQuery(''); }} label={t('library.index.tabs.label')} palette={p} />
      <LibrarySearch value={query} onChange={changeQuery} label={t('library.index.search.label')} placeholder={placeholder} palette={p} />
    </LibraryHead>
    {/* A grid and a list are two lists: the key gives each its own. */}
    <FlatList key={grid ? 'grid' : 'list'} ref={list} data={content ? items : []} keyExtractor={item => `${kind}:${item.number}`} style={l.list}
      contentContainerStyle={[l.content, { paddingTop: 10 }]} numColumns={grid ? COLUMNS : 1} columnWrapperStyle={grid ? s.columns : undefined}
      keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'web' ? 'none' : 'on-drag'} showsVerticalScrollIndicator={false} initialNumToRender={grid ? 15 : 12} windowSize={7}
      ListHeaderComponent={content && (kind === 'surah' || !!query.trim()) ? <View style={[l.results, { alignItems: 'center' }]}>
        {kind === 'surah' ? <WordChoice options={revelations} value={revelation} onChange={changeRevelation} label={t('library.index.revelation.label')} palette={p} /> : <View />}
        <Text accessibilityLiveRegion="polite" style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 21 }}>{t(`library.index.count.${kind}`, { count: items.length })}</Text>
      </View> : null}
      ListEmptyComponent={!content ? loading ? <View style={l.status}><ActivityIndicator accessibilityLabel={t('library.index.loading')} color={p.primary} /></View> : <LibraryEmpty title={t('library.index.error.title')} description={error ? t('common.checkConnection') : t('library.index.error.unavailable')} icon="book" palette={p}><ReaderButton palette={p} onPress={refresh}>{t('common.retry')}</ReaderButton></LibraryEmpty>
        : <LibraryEmpty title={t('library.index.empty.title')} description={t('library.index.empty.description')} icon="search" palette={p}><WordButton icon="restore" palette={p} onPress={() => changeQuery('')}>{t('common.clearSearch')}</WordButton></LibraryEmpty>}
      renderItem={({ item }) => kind === 'juz' ? <JuzPart item={item} width={tile} current={item.number === current} calligraphy={calligraphy} palette={p} onOpen={open} />
        : <IndexRow item={item} kind={kind} current={item.number === current} quarter={kind === 'hizb' && item.number === current ? place?.quarter ?? null : null} calligraphy={calligraphy} palette={p} onOpen={open} />} />
  </SafeAreaView>;
}

/** Which surahs the index lists: all, the Meccan or the Medinan ones. */
const revelations = (['all', 'meccan', 'medinan'] as const satisfies readonly RevelationFilter[]).map((value) => ({ value, get label() { return t(`library.index.revelation.${value}`); } }));

/** What a row says to a screen reader: the item, and that the reader is there. */
function itemLabel(item: ReaderIndexItem, current: boolean) {
  const label = t('library.index.item.label', { title: item.title, detail: item.detail, page: item.pageNumber });
  return current ? formatList([label, t('library.index.current')]) : label;
}

/**
 * A surah or a hizb, as in the index at the end of a printed mushaf: its number on the
 * eight-pointed star, its name (a surah's in the calligraphy of its title) over its size or where
 * it starts and, at the end of the line, its page. The star of the one being read is gold all over.
 */
const IndexRow = memo(function IndexRow({ item, kind, current, quarter, calligraphy, palette: p, onOpen }: {
  item: ReaderIndexItem; kind: IndexKind; current: boolean; quarter: number | null; calligraphy: boolean; palette: ReaderPalette; onOpen: (item: ReaderIndexItem) => void;
}) {
  return <Pressable accessibilityRole="button" accessibilityLabel={itemLabel(item, current)} accessibilityHint={t('library.index.item.hint')} onPress={() => onOpen(item)}
    style={({ pressed }) => [s.row, { borderColor: sheetLine(p), opacity: pressed ? 0.6 : 1 }]}>
    <NumberSeal value={item.number} size={46} on={current} palette={p} />
    <View style={{ flex: 1, minWidth: 0 }}>
      {kind === 'surah' && calligraphy
        ? <Text accessibilityLabel={item.title} numberOfLines={1} style={[calligraphyStyle(33), { color: current ? p.ornament : p.foreground, lineHeight: 42 }]}>{surahNameGlyph(item.number)}</Text>
        : <Text numberOfLines={1} style={{ color: current ? p.ornament : p.foreground, fontSize: 19, lineHeight: 32, fontFamily: 'ReaderNaskhBold' }}>{item.title}</Text>}
      <Text numberOfLines={1} style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 21 }}>{item.detail}</Text>
    </View>
    <View style={{ alignItems: 'flex-end', gap: 3 }}>
      <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 21 }}>{t('library.index.item.page', { page: item.pageNumber })}</Text>
      {current && <Text numberOfLines={1} style={{ color: p.ornament, fontSize: 14, lineHeight: 21, fontWeight: '700' }}>{t('library.index.current')}</Text>}
      {quarter !== null && <View style={{ width: 56 }}><Beads count={4} done={quarter} palette={p} size={9} label={t('reader.divisions.quarter', { hizb: item.number, rub: quarter })} /></View>}
    </View>
  </Pressable>;
});

/**
 * A juz' as one of the thirty parts a mushaf is bound in to be read together: a small volume, its
 * number in the star on its board, and under it the surah and the ayah it opens at. A ribbon is
 * out of the one being read.
 */
const JuzPart = memo(function JuzPart({ item, width, current, calligraphy, palette: p, onOpen }: {
  item: ReaderIndexItem; width: number; current: boolean; calligraphy: boolean; palette: ReaderPalette; onOpen: (item: ReaderIndexItem) => void;
}) {
  const surah = item.start.surahNumber;
  return <Pressable accessibilityRole="button" accessibilityLabel={itemLabel(item, current)} accessibilityHint={t('library.index.item.hint')} onPress={() => onOpen(item)}
    style={({ pressed }) => [s.part, { width, transform: [{ scale: pressed ? 0.97 : 1 }] }]}>
    <JuzVolume width={width} marked={current} palette={p}>
      <NativeText style={{ color: gild(p).foil, fontSize: Math.round(width * 0.25), lineHeight: Math.round(width * 0.3), fontFamily: 'MarkaziSemiBold', textAlign: 'center' }}>{formatNumber(item.number)}</NativeText>
    </JuzVolume>
    {calligraphy
      ? <Text numberOfLines={1} style={[calligraphyStyle(Math.min(27, Math.round(width * 0.235))), { color: current ? p.ornament : p.foreground, lineHeight: 36, marginTop: 4 }]}>{surahNameGlyph(surah)}</Text>
      : <Text numberOfLines={1} style={{ color: p.foreground, fontSize: 14, lineHeight: 36, fontWeight: '600', marginTop: 4 }}>{item.detail}</Text>}
    <Text numberOfLines={1} style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 21 }}>{t('library.index.item.ayah', { ayah: item.start.ayahNumber })}</Text>
    <Text numberOfLines={1} style={{ color: current ? p.ornament : p.mutedForeground, fontSize: 14, lineHeight: 21, fontWeight: current ? '700' : '400' }}>{current ? t('library.index.current') : t('library.index.item.page', { page: item.pageNumber })}</Text>
  </Pressable>;
});

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 9, minHeight: 78, borderBottomWidth: 1 },
  columns: { gap: GAP, marginBottom: 20 },
  part: { alignItems: 'center' },
});
