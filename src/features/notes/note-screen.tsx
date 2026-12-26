import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text as NativeText, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { page, PageBar, Section } from '@/components/craft/page';
import { Alert, Button, Chip, Empty } from '@/components/ui';
import type { Ayah } from '@/lib/quranpedia/types';
import { rtlInput } from '@/lib/ui-text-alignment';
import { readerShape, withAlpha } from '@/features/quran-reader/design';
import { useQuranFont } from '@/features/quran-reader/hooks/use-quran-font';
import { useReaderContent } from '@/features/quran-reader/hooks/use-reader-content';
import { useBookmarks } from '@/features/quran-reader/state/bookmarks-provider';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { ayahKey } from '@/features/quran-reader/utils/references';
import { t } from '@/i18n';
import { groupsOf, MAX_GROUP_NAME, MAX_GROUPS, MAX_NOTE, noteAt } from './model';
import { newGroupId, noteKey, useNotes } from './provider';

const back = () => router.canGoBack() ? router.back() : router.replace('/');

/** An ayah's note, written as one types, and the groups it is in. */
export function AyahNoteScreen() {
  const params = useLocalSearchParams<{ surah: string; ayah: string }>();
  const { palette: p } = useReadingPreferences();
  const { content, error, refresh } = useReaderContent();
  const { ready } = useNotes();
  const chapter = content?.data.quran.surahs.find((x) => x.number === Number(params.surah));
  const ayah = chapter?.ayahs.find((x) => x.ayahNumber === Number(params.ayah));
  return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar title={t('notes.title')} back={{ label: t('common.back'), onPress: back }} palette={p} />
    {ayah && chapter && ready ? <Editor key={noteKey(ayah)} ayah={ayah} surahName={chapter.name} />
      : content && !ayah ? <View style={page.content}><Empty icon="alert" palette={p} title={t('notes.ayahMissing')} description={t('notes.ayahMissingDetail')} /></View>
      : error && !content ? <View style={page.content}><Alert variant="destructive" palette={p} action={<Button variant="outline" size="sm" palette={p} icon="restore" onPress={refresh}>{t('common.retry')}</Button>}>{t('library.loadError')}</Alert></View>
      : <ActivityIndicator color={p.mutedForeground} style={{ marginTop: 40 }} />}
  </SafeAreaView>;
}

function Editor({ ayah, surahName }: { ayah: Ayah; surahName: string }) {
  const { palette: p } = useReadingPreferences();
  const font = useQuranFont();
  const { notes, write, saveGroup, setMember, error } = useNotes();
  const { bookmarks, toggle } = useBookmarks();
  const key = noteKey(ayah);
  const [text, setText] = useState(() => noteAt(notes, key));
  const [naming, setNaming] = useState(false), [name, setName] = useState('');
  const groups = groupsOf(notes), mine = notes.members[key]?.groups ?? [];
  // Written a moment after typing stops, and at once when the page is left.
  const pending = useRef<string | null>(null);
  const save = useRef(write);
  useEffect(() => { save.current = write; });
  useEffect(() => {
    const flush = () => { if (pending.current !== null) { save.current(key, pending.current); pending.current = null; } };
    const timer = setTimeout(flush, 500);
    return () => clearTimeout(timer);
  }, [key, text]);
  useEffect(() => () => { if (pending.current !== null) save.current(key, pending.current); }, [key]);
  const change = (group: string, on: boolean) => {
    setMember(key, group, on);
    // An ayah in a group is one of the marks.
    if (on && !bookmarks.includes(ayahKey(ayah))) toggle(ayahKey(ayah));
  };
  const add = (value: string) => {
    if (!value.trim()) return;
    const known = groups.find((g) => g.name === value.trim());
    const id = known?.id ?? newGroupId();
    if (!known) saveGroup(id, value);
    change(id, true);
    setName(''); setNaming(false);
  };
  const suggestions = (['memorize', 'reflect', 'dua'] as const).map((x) => t(`notes.groups.suggestions.${x}`)).filter((x) => !groups.some((g) => g.name === x));
  return <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={page.content}>
      <View style={[s.quote, { backgroundColor: p.card, borderColor: withAlpha(p.ornament, 0.5) }]}>
        <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 20, textAlign: 'center' }}>{t('reader.ayah.reference', { surah: surahName, ayah: ayah.ayahNumber })}</Text>
        {font.loaded && <NativeText numberOfLines={5} style={{ fontFamily: font.fontFamily, fontSize: 24, lineHeight: 48, color: p.foreground, textAlign: 'center', writingDirection: 'rtl' }}>{font.display(ayah.text)}{' '}<NativeText style={{ color: p.ornament }}>{ayah.marker}</NativeText></NativeText>}
      </View>
      {error && <Alert variant="destructive" palette={p}>{t('notes.storageError')}</Alert>}
      <Section title={t('notes.note.title')} palette={p}>
        <TextInput accessibilityLabel={t('notes.note.title')} value={text} onChangeText={(value) => { pending.current = value; setText(value); }} placeholder={t('notes.note.placeholder')} placeholderTextColor={p.mutedForeground}
          multiline maxLength={MAX_NOTE} selectionColor={p.primary} textAlignVertical="top" style={[s.note, { color: p.foreground, backgroundColor: p.card, borderColor: p.input }]} />
        <Text style={{ color: p.mutedForeground, fontSize: 12, lineHeight: 18 }}>{t('notes.note.saved')}</Text>
      </Section>
      <Section title={t('notes.groups.title')} palette={p} action={groups.length ? <Button variant="ghost" size="sm" icon="pencil" palette={p} onPress={() => router.push('/bookmark-groups')}>{t('notes.groups.manage')}</Button> : undefined}>
        <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 20 }}>{t('notes.groups.detail')}</Text>
        <View style={s.chips}>
          {groups.map((g) => <Chip key={g.id} label={g.name} selected={mine.includes(g.id)} accessibilityRole="checkbox" onPress={() => change(g.id, !mine.includes(g.id))} palette={p} />)}
          {!groups.length && suggestions.map((x) => <Chip key={x} label={x} selected={false} onPress={() => add(x)} palette={p} />)}
        </View>
        {groups.length >= MAX_GROUPS ? <Text style={{ color: p.mutedForeground, fontSize: 13 }}>{t('notes.groups.full')}</Text>
          : naming ? <View style={{ flexDirection: 'row', gap: 8 }}>
            <TextInput autoFocus accessibilityLabel={t('notes.groups.nameLabel')} value={name} onChangeText={setName} onSubmitEditing={() => add(name)} placeholder={t('notes.groups.placeholder')} placeholderTextColor={p.mutedForeground}
              maxLength={MAX_GROUP_NAME} selectionColor={p.primary} returnKeyType="done" style={[s.name, { color: p.foreground, backgroundColor: p.card, borderColor: p.input }]} />
            <Button palette={p} size="lg" disabled={!name.trim()} onPress={() => add(name)}>{t('notes.groups.add')}</Button>
          </View>
          : <View style={{ alignItems: 'flex-start' }}><Button variant="outline" size="sm" icon="plus" palette={p} onPress={() => setNaming(true)}>{t('notes.groups.new')}</Button></View>}
      </Section>
    </ScrollView>
  </KeyboardAvoidingView>;
}

const s = StyleSheet.create({
  quote: { borderWidth: 1, borderRadius: readerShape.card, paddingHorizontal: 14, paddingVertical: 12, gap: 6 },
  note: { minHeight: 140, borderWidth: 1, borderRadius: readerShape.control, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, lineHeight: 27, fontFamily: 'UiSans', ...rtlInput },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  name: { flex: 1, minWidth: 0, minHeight: 48, borderWidth: 1, borderRadius: readerShape.control, paddingHorizontal: 12, fontSize: 16, fontFamily: 'UiSans', ...rtlInput },
});
