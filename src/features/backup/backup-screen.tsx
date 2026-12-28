import { useCallback, useMemo, useState } from 'react';
import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { ArabicText as Text } from '@/components/arabic-text';
import { useBack } from '@/components/back';
import { page, PageBar, PageTitle, Row, RowGroup, Section } from '@/components/craft/page';
import { Surface } from '@/components/craft/surface';
import { Alert } from '@/components/ui';
import { clock, dayOf } from '@/features/account/devices-section';
import { useAccount } from '@/features/account/provider';
import { ConfirmDialog } from '@/features/halaqat/confirm-dialog';
import { finishOnboarding, useOnboarding } from '@/features/onboarding/store';
import { SwitchRow } from '@/features/plans/components';
import { shortDate } from '@/features/plans/presentation';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { t } from '@/i18n';
import { savedWhen } from './backup-row';
import { backupSupported, chooseFile, readCopy } from './folder';
import { BackupError, decodeBackup, type BackupProblem, type Copy } from './format';
import { copies, copyToSend, folderName, restore, saveCopy, turnOff, turnOn, undoRestore, useBackup } from './store';

/** Copies offered to put back; older ones are still in the folder. */
const SHOWN = 5;

/**
 * The copies of the user's progress on the phone: one switch, which asks for a folder once and then
 * keeps them by itself; and the way back from one, from that folder or from a file.
 */
export function BackupScreen() {
  const { palette: p } = useReadingPreferences(), back = useBack();
  const { ready, folder, savedAt, failing, undo } = useBackup();
  const { user } = useAccount(), { needed } = useOnboarding();
  const [asked, setAsked] = useState<{ text: string; at: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  const failed = useCallback((error: unknown) => setNote({ text: t(`backup.problems.${error instanceof BackupError ? error.issue : 'notBackup' satisfies BackupProblem}`), bad: true }), []);
  // The folder is read again after each copy, and when another is chosen.
  const list = useMemo<Copy[]>(() => { try { return folder ? copies(folder, savedAt) : []; } catch { return []; } }, [folder, savedAt]);

  const run = async (work: () => Promise<void>) => {
    if (busy) return;
    setBusy(true); setNote(null);
    try { await work(); } catch (error) { failed(error); } finally { setBusy(false); }
  };
  const ask = (text: string) => { const { at } = decodeBackup(text); setAsked({ text, at }); };
  const putBack = (text: string) => run(async () => {
    await restore(text, !!user);
    saveCopy();
    if (needed) { finishOnboarding(); router.replace('/home'); return; }
    setNote({ text: t('backup.restored') });
  });

  return <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar back={back} title={t('backup.title')} palette={p} />
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[page.content, { gap: 24, paddingTop: 14 }]}>
      <PageTitle subtitle={t('backup.lead')} palette={p} />
      {!backupSupported ? <Surface palette={p}><Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 22 }}>{t('backup.phoneOnly')}</Text></Surface> : ready && <>
        {note && <Alert variant={note.bad ? 'destructive' : 'default'} icon={note.bad ? undefined : 'done'} palette={p}>{note.text}</Alert>}
        <RowGroup palette={p}>
          <SwitchRow icon="smartphone" label={t('backup.auto')} disabled={busy} checked={!!folder}
            detail={folder ? savedAt ? savedWhen(savedAt) : t('backup.on') : t('backup.autoDetail')}
            onChange={(on) => on ? void run(async () => { await turnOn(); }) : turnOff()} />
          {folder && <Row key="folder" icon="archive" palette={p} title={t('backup.folder')} detail={folderName(folder)} disabled={busy} onPress={() => void run(async () => { await turnOn(); })} />}
        </RowGroup>
        {folder ? failing && <Alert variant="destructive" palette={p}>{t(`backup.problems.${failing.issue}`)}</Alert>
          : <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 21, marginTop: -12 }}>{t('backup.howTo')}</Text>}

        <Section title={t('backup.restore.title')} palette={p}>
          <RowGroup palette={p}>
            {undo && <Row key="undo" icon="undo" palette={p} title={t('backup.restore.undo')} detail={t('backup.restore.undoDetail')} chevron={false} disabled={busy}
              onPress={() => void run(async () => { await undoRestore(!!user); setNote({ text: t('backup.restore.undone') }); })} />}
            {list.slice(0, SHOWN).map((copy) => <Row key={copy.name} icon="restore" palette={p} title={shortDate(copy.day)} detail={t('backup.restore.at', { time: copy.time })} label={t('backup.restore.label', { date: shortDate(copy.day), time: copy.time })} disabled={busy}
              onPress={() => void run(async () => ask(readCopy(folder!, copy.name)))} />)}
            <Row key="file" icon="note" palette={p} title={t('backup.restore.file')} detail={t('backup.restore.fileDetail')} disabled={busy}
              onPress={() => void run(async () => { const text = await chooseFile(); if (text !== null) ask(text); })} />
          </RowGroup>
        </Section>

        {!needed && <Section title={t('backup.away.title')} palette={p}>
          <RowGroup palette={p}><Row icon="share" palette={p} title={t('backup.away.send')} detail={t('backup.away.sendDetail')} disabled={busy} chevron={false}
            onPress={() => void run(async () => { await Sharing.shareAsync(copyToSend(), { mimeType: 'application/json', dialogTitle: t('backup.away.send') }); })} /></RowGroup>
          <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 21 }}>{t('backup.away.note')}</Text>
        </Section>}
      </>}
    </ScrollView>
    {asked && <ConfirmDialog tone="primary" icon="restore" title={t('backup.restore.question')} body={t('backup.restore.questionDetail', { date: shortDate(dayOf(asked.at)), time: clock(asked.at) })} confirm={t('backup.restore.confirm')}
      onClose={() => setAsked(null)} onConfirm={() => { const { text } = asked; setAsked(null); void putBack(text); }} />}
  </SafeAreaView>;
}
