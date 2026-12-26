import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { page, PageBar } from '@/components/craft/page';
import { Empty } from '@/components/ui';
import { ConfirmDialog } from '@/features/halaqat/confirm-dialog';
import { IconButton } from '@/features/quran-reader/components/ui/reader-chrome';
import { readerShape } from '@/features/quran-reader/design';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { t } from '@/i18n';
import { rtlInput } from '@/lib/ui-text-alignment';
import { groupsOf, MAX_GROUP_NAME, type Group } from './model';
import { useNotes } from './provider';

/** The groups of marks: each renamed in place, or deleted (its ayahs stay marked). */
export function GroupsScreen() {
  const { palette: p } = useReadingPreferences();
  const { notes, deleteGroup } = useNotes();
  const [deleting, setDeleting] = useState<Group | null>(null);
  const groups = groupsOf(notes);
  return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar title={t('notes.groups.title')} back={{ label: t('common.back'), onPress: () => router.canGoBack() ? router.back() : router.replace('/bookmarks') }} palette={p} />
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[page.content, { gap: 10 }]}>
        {groups.length ? groups.map((group) => <GroupName key={`${group.id}:${group.name}`} group={group} onDelete={() => setDeleting(group)} />)
          : <Empty icon="layers" palette={p} title={t('notes.groups.empty')} description={t('notes.groups.emptyDetail')} />}
      </ScrollView>
    </KeyboardAvoidingView>
    {deleting && <ConfirmDialog title={t('notes.groups.deleteTitle', { name: deleting.name })} body={t('notes.groups.deleteBody')} confirm={t('notes.groups.delete')}
      onClose={() => setDeleting(null)} onConfirm={() => { deleteGroup(deleting.id); setDeleting(null); }} />}
  </SafeAreaView>;
}

function GroupName({ group, onDelete }: { group: Group; onDelete: () => void }) {
  const { palette: p } = useReadingPreferences();
  const { saveGroup } = useNotes();
  const [name, setName] = useState(group.name);
  // Left empty, it keeps the name it had.
  const save = () => { if (name.trim()) saveGroup(group.id, name); else setName(group.name); };
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
    <TextInput accessibilityLabel={t('notes.groups.nameLabel')} value={name} onChangeText={setName} onBlur={save} onSubmitEditing={save} maxLength={MAX_GROUP_NAME} selectionColor={p.primary} returnKeyType="done"
      style={[s.name, { color: p.foreground, backgroundColor: p.card, borderColor: p.input }]} />
    <IconButton name="trash" label={t('notes.groups.deleteLabel', { name: group.name })} palette={p} onPress={onDelete} />
  </View>;
}

const s = StyleSheet.create({
  name: { flex: 1, minWidth: 0, minHeight: 48, borderWidth: 1, borderRadius: readerShape.control, paddingHorizontal: 12, fontSize: 16, fontFamily: 'UiSans', ...rtlInput },
});
