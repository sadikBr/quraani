import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text as NativeText, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { page, PageBar, Section } from '@/components/craft/page';
import { LeatherBand } from '@/components/gilding/boards';
import { InkField, WordButton } from '@/components/gilding/lines';
import { Stone, useSize } from '@/components/gilding/metal';
import { pairs, sheetLine } from '@/components/gilding/sheet';
import { Alert, Button, Empty } from '@/components/ui';
import type { Ayah } from '@/lib/quranpedia/types';
import { rtlInput } from '@/lib/ui-text-alignment';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-icon';
import { SurahName } from '@/features/quran-reader/components/ui/surah-name';
import { withAlpha } from '@/features/quran-reader/design';
import { gild } from '@/features/quran-reader/gilding';
import type { ReaderPalette } from '@/features/quran-reader/theme';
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
    <PageBar title={t('notes.title')} back={{ label: t('common.back'), onPress: back }} open={!!(ayah && chapter && ready)} palette={p} />
    {ayah && chapter && ready ? <Editor key={noteKey(ayah)} ayah={ayah} surahName={chapter.name} />
      : content && !ayah ? <View style={page.content}><Empty icon="alert" palette={p} title={t('notes.ayahMissing')} description={t('notes.ayahMissingDetail')} /></View>
      : error && !content ? <View style={page.content}><Alert variant="destructive" palette={p} action={<Button variant="outline" size="sm" palette={p} icon="restore" onPress={refresh}>{t('common.retry')}</Button>}>{t('library.loadError')}</Alert></View>
      : <ActivityIndicator color={p.mutedForeground} style={{ marginTop: 40 }} />}
  </SafeAreaView>;
}

function Editor({ ayah, surahName }: { ayah: Ayah; surahName: string }) {
  const { palette: p } = useReadingPreferences();
  const font = useQuranFont(), { foil, hide, hideMuted } = gild(p);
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
    <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      <LeatherBand palette={p} style={{ alignItems: 'center', gap: 6, paddingTop: 0, paddingBottom: 24 }}>
        <View style={s.place}>
          <SurahName number={ayah.surahNumber} name={surahName} size={32} color={foil} />
          <Text style={{ color: hideMuted, fontSize: 16, lineHeight: 25, fontWeight: '600' }}>{t('library.index.item.ayah', { ayah: ayah.ayahNumber })}</Text>
        </View>
        {font.loaded && <NativeText numberOfLines={6} style={{ fontFamily: font.fontFamily, fontSize: 25, lineHeight: 50, color: hide, textAlign: 'center', writingDirection: 'rtl' }}>{font.display(ayah.text)}{' '}<NativeText style={{ color: foil }}>{ayah.marker}</NativeText></NativeText>}
      </LeatherBand>
      <View style={[page.content, { paddingTop: 20 }]}>
        {error && <Alert variant="destructive" palette={p}>{t('notes.storageError')}</Alert>}
        <Section title={t('notes.note.title')} palette={p}>
          <RuledNote value={text} onChange={(value) => { pending.current = value; setText(value); }} palette={p} />
          <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 21 }}>{t('notes.note.saved')}</Text>
        </Section>
        <Section title={t('notes.groups.title')} palette={p} action={groups.length ? <WordButton icon="pencil" palette={p} onPress={() => router.push('/bookmark-groups')}>{t('notes.groups.manage')}</WordButton> : undefined}>
          <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 21 }}>{t('notes.groups.detail')}</Text>
          {groups.length > 0 && <View>{pairs(groups).map((pair, i, all) => <View key={pair[0].id} style={[s.pair, { borderColor: sheetLine(p), borderBottomWidth: i === all.length - 1 ? 0 : 1 }]}>
            {pair.map((g) => <GroupMark key={g.id} name={g.name} on={mine.includes(g.id)} onPress={() => change(g.id, !mine.includes(g.id))} palette={p} />)}
            {pair.length === 1 && <View style={{ flex: 1 }} />}
          </View>)}</View>}
          {groups.length >= MAX_GROUPS ? <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 21 }}>{t('notes.groups.full')}</Text>
            : naming ? <View style={s.naming}>
              <View style={{ flex: 1, minWidth: 0 }}><InkField quiet autoFocus label={t('notes.groups.nameLabel')} placeholder={t('notes.groups.placeholder')} value={name} onChange={setName} onSubmit={() => add(name)} max={MAX_GROUP_NAME} palette={p} /></View>
              <WordButton icon="check" disabled={!name.trim()} onPress={() => add(name)} palette={p}>{t('notes.groups.add')}</WordButton>
            </View>
            : <View style={s.names}>
              {!groups.length && suggestions.map((x) => <WordButton key={x} icon="plus" onPress={() => add(x)} palette={p}>{x}</WordButton>)}
              <WordButton icon="plus" palette={p} onPress={() => setNaming(true)}>{t('notes.groups.new')}</WordButton>
            </View>}
        </Section>
      </View>
    </ScrollView>
  </KeyboardAvoidingView>;
}

/** The height of a line of the note, and how many are ruled before anything is written. */
const RULE = 38, LINES = 5;
/** The note, written on ruled lines, as many as it takes. */
function RuledNote({ value, onChange, palette: p }: { value: string; onChange: (value: string) => void; palette: ReaderPalette }) {
  const { size, onLayout } = useSize();
  return <View onLayout={onLayout}>
    <View pointerEvents="none" aria-hidden style={StyleSheet.absoluteFill}>{Array.from({ length: Math.round((size?.height ?? 0) / RULE) }, (_, i) => <View key={i} style={{ height: RULE, borderBottomWidth: 1, borderColor: withAlpha(p.ornament, 0.35) }} />)}</View>
    <TextInput accessibilityLabel={t('notes.note.title')} value={value} onChangeText={onChange} placeholder={t('notes.note.placeholder')} placeholderTextColor={withAlpha(p.mutedForeground, 0.75)}
      multiline maxLength={MAX_NOTE} selectionColor={p.primary} textAlignVertical="top" style={[s.note, { color: p.foreground }]} />
  </View>;
}

/** A group the ayah can be put in: a stone set by its name once the ayah is there, and its empty setting before. */
function GroupMark({ name, on, onPress, palette: p }: { name: string; on: boolean; onPress: () => void; palette: ReaderPalette }) {
  return <Pressable accessibilityRole="checkbox" accessibilityLabel={name} accessibilityState={{ checked: on }} aria-checked={on} onPress={onPress} style={({ pressed }) => [s.group, { opacity: pressed ? 0.6 : 1 }]}>
    {on ? <Stone size={26} enamel={gild(p).enamel}><ReaderIcon name="check" color={gild(p).onEnamel} size={13} /></Stone> : <View style={[s.empty, { borderColor: withAlpha(p.ornament, 0.7) }]} />}
    <Text numberOfLines={1} style={{ flex: 1, minWidth: 0, color: on ? p.ornament : p.foreground, fontSize: 18, lineHeight: 30, fontFamily: 'ReaderNaskhBold' }}>{name}</Text>
  </Pressable>;
}

const s = StyleSheet.create({
  place: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  note: { minHeight: RULE * LINES, padding: 0, paddingVertical: 0, fontSize: 19, lineHeight: RULE, fontFamily: 'ReaderNaskhSemibold', includeFontPadding: false, ...rtlInput },
  pair: { flexDirection: 'row', gap: 12 },
  group: { flex: 1, minWidth: 0, minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 11 },
  empty: { width: 24, height: 24, margin: 1, borderRadius: 12, borderWidth: 1.6 },
  naming: { flexDirection: 'row', alignItems: 'flex-end', gap: 14 },
  names: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 22, rowGap: 4 },
});
