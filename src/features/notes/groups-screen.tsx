import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { page, PageBar } from '@/components/craft/page';
import { InkField } from '@/components/gilding/lines';
import { Empty } from '@/components/ui';
import { ConfirmDialog } from '@/features/halaqat/confirm-dialog';
import { IconButton } from '@/features/quran-reader/components/ui/reader-chrome';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { t } from '@/i18n';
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
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[page.content, { gap: 14 }]}>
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
  return <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
    <View style={{ flex: 1, minWidth: 0 }}><InkField quiet label={t('notes.groups.nameLabel')} value={name} onChange={setName} onBlur={save} onSubmit={save} max={MAX_GROUP_NAME} palette={p} /></View>
    <IconButton name="trash" label={t('notes.groups.deleteLabel', { name: group.name })} palette={p} onPress={onDelete} />
  </View>;
}
