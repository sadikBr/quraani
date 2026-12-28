import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { useBack } from '@/components/back';
import { page, PageBar } from '@/components/craft/page';
import { Alert, Button } from '@/components/ui';
import { LibrarySearch } from '@/features/quran-reader/components/ui/library-chrome';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { normalizeArabicSearch } from '@/features/quran-reader/utils/search';
import { useKeepAwakeWhileShown } from '@/hooks/use-keep-awake-while-shown';
import { t } from '@/i18n';
import { SERVICES, type OfflineItem } from './catalog';
import { itemName, OfflineRow } from './offline-row';
import { listOf, LISTS, type ListId } from './offline-settings';
import { loadList, useOffline } from './store';

type Line = { id: string; heading: string } | { id: string; item: OfflineItem };
/** The languages most read with the app come first. */
const FIRST_LANGUAGES = ['Français', 'English', 'Español'];

/** A list to choose from: the tafsirs, the sciences of an ayah, or the translations; what is on the phone first. */
export function OfflineListScreen() {
  const { palette: p } = useReadingPreferences(), back = useBack();
  const asked = useLocalSearchParams<{ list?: string }>().list, list: ListId = LISTS.find((id) => id === asked) ?? 'tafsir';
  const { saved, jobs, items, list: status } = useOffline();
  const [query, setQuery] = useState('');
  useEffect(() => { void loadList(); }, []);
  useKeepAwakeWhileShown('offline-list', jobs.some((job) => job.state !== 'paused'));
  // What was on the phone when the page opened keeps the top: rows do not move while they are read.
  const [top] = useState(() => new Set([...saved.keys(), ...jobs.map((job) => job.item.id)]));
  const lines = useMemo(() => {
    // An item the source no longer lists stays, to be read or removed.
    const listed = new Map(items.map((item) => [item.id, item]));
    for (const { item } of [...saved.values(), ...jobs]) if (!listed.has(item.id)) listed.set(item.id, item);
    const needle = normalizeArabicSearch(query);
    const mine = [...listed.values()].filter((item) => listOf(item) === list && (!needle || normalizeArabicSearch([itemName(item), item.kind === 'book' ? item.author : item.kind === 'translation' ? item.language : ''].join(' ')).includes(needle)));
    const rest = mine.filter((item) => !top.has(item.id)), found: Line[] = [];
    const add = (id: string, heading: string, group: OfflineItem[]) => { if (group.length) found.push({ id, heading }, ...group.map((item) => ({ id: item.id, item }))); };
    add('here', t('offline.list.chosen'), mine.filter((item) => top.has(item.id)));
    if (list === 'tafsir') {
      add('fundamental', t('offline.list.fundamental'), rest.filter((item) => item.kind === 'book' && item.fundamental));
      add('all', t('offline.list.all'), rest.filter((item) => item.kind === 'book' && !item.fundamental));
    } else if (list === 'sciences') {
      add('services', t('offline.kinds.services'), SERVICES.flatMap((name) => rest.filter((item) => item.kind === 'service' && item.service === name)));
      add('e3rab', t('offline.kinds.e3rab'), rest.filter((item) => item.kind === 'book' && item.service === 'e3rab'));
      add('asbab', t('offline.kinds.asbab'), rest.filter((item) => item.kind === 'book' && item.service !== 'e3rab'));
    } else {
      const place = (item: OfflineItem) => { const at = item.kind === 'translation' ? FIRST_LANGUAGES.indexOf(item.language) : -1; return at < 0 ? FIRST_LANGUAGES.length : at; };
      add('all', t('offline.list.allTranslations'), [...rest].sort((a, b) => place(a) - place(b)));
    }
    return found;
  }, [items, saved, jobs, list, query, top]);
  return <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar back={back} title={t(`offline.more.${list}`)} palette={p} />
    {list !== 'sciences' && <View style={s.search}><LibrarySearch value={query} onChange={setQuery} palette={p}
      label={t(list === 'tafsir' ? 'offline.list.searchBook' : 'offline.list.searchLanguage')} placeholder={t(list === 'tafsir' ? 'offline.list.searchBook' : 'offline.list.searchLanguage')} /></View>}
    <FlatList data={lines} keyExtractor={(line) => line.id} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={[page.content, s.list]}
      renderItem={({ item: line }) => 'item' in line ? <OfflineRow item={line.item} palette={p} />
        : <Text accessibilityRole="header" style={{ color: p.foreground, fontSize: 20, lineHeight: 34, fontFamily: 'ReaderNaskhBold', paddingTop: 14 }}>{line.heading}</Text>}
      ListFooterComponent={status === 'failed' ? <Alert variant="destructive" palette={p} action={<Button size="sm" variant="outline" icon="sync" palette={p} onPress={() => void loadList(true)}>{t('common.retry')}</Button>}>{t('offline.list.failed')}</Alert>
        : status === 'loading' ? <ActivityIndicator color={p.mutedForeground} accessibilityLabel={t('offline.list.loading')} style={{ marginVertical: 32 }} />
          : !lines.length ? <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 22, textAlign: 'center', paddingVertical: 24 }}>{t('offline.list.none')}</Text> : null} />
  </SafeAreaView>;
}

const s = StyleSheet.create({
  search: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 12 },
  list: { gap: 0, paddingTop: 4 },
});
