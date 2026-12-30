import { ClaspButton } from '@/components/gilding/boards';
import { Line, Under, WordButton } from '@/components/gilding/lines';
import { IconSeal } from '@/components/gilding/sheet';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { PageBar, Section, page } from '@/components/craft/page';
import { Alert } from '@/components/ui';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { ReaderIcon, type ReaderIconName } from '@/features/quran-reader/components/ui/reader-chrome';
import { gild } from '@/features/quran-reader/gilding';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { ConfirmDialog } from '@/features/halaqat/confirm-dialog';
import { shortDate } from '@/features/plans/presentation';
import { localDate } from '@/features/plans/dates';
import { t } from '@/i18n';
import { BackupRow } from '@/features/backup/backup-row';
import { Initial, Portrait, usePortraitWidth } from './avatar';
import { clock, dayOf, DevicesSection } from './devices-section';
import { initialOf } from './profile';
import { useAccount } from './provider';
import type { SyncState } from './sync/engine';

/** What each synced document is, in the user's words. */
const datasetName = (key: string) => {
  if (key.startsWith('plans:')) return t('account.datasets.plans');
  if (key.startsWith('adhkar:')) return t('account.datasets.adhkar');
  if (key.startsWith('practice:')) return t('account.datasets.practice');
  if (key.startsWith('reader:warsh-bookmarks')) return t('account.datasets.bookmarksWarsh');
  if (key.startsWith('reader:hafs-bookmarks')) return t('account.datasets.bookmarksHafs');
  if (key.startsWith('ayah-notes:')) return t('account.datasets.notes');
  if (key.startsWith('reader:places')) return t('account.datasets.places');
  if (key.startsWith('ramadan:')) return t('account.datasets.ramadan');
  return t('account.datasets.preferences');
};

/**
 * The account: signed out, what it gives and the way in; signed in, how the sync stands (and a
 * choice when the phone's data and the account's differ), then signing out or deleting it.
 */
export function AccountScreen() {
  const { palette: p } = useReadingPreferences();
  const { user } = useAccount();
  return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar title={t('account.title')} back={{ label: t('common.back'), onPress: () => router.back() }} palette={p} />
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[page.content, { gap: 26 }]}>
      {user === undefined ? null : user ? <SignedIn email={user.email} /> : <SignedOut />}
      <BackupRow />
    </ScrollView>
  </SafeAreaView>;
}

function SignedOut() {
  const { palette: p } = useReadingPreferences(), width = usePortraitWidth();
  const items: [ReaderIconName, string][] = [
    ['calendar', t('account.signedOut.items.plans')], ['users', t('account.signedOut.items.halaqat')], ['beads', t('account.signedOut.items.adhkar')],
    ['practice', t('account.signedOut.items.practice')], ['bookmark', t('account.signedOut.items.bookmarks')], ['book', t('account.signedOut.items.preferences')],
  ];
  return <>
    <View style={s.hero}>
      <Portrait width={width} empty palette={p}><ReaderIcon name="user" color={gild(p).foil} size={Math.round(width * 0.24)} /></Portrait>
      <Text style={{ color: p.foreground, fontSize: 20, lineHeight: 35, fontFamily: 'ReaderNaskhBold', textAlign: 'center', maxWidth: 340 }}>{t('account.signedOut.lead')}</Text>
      <View style={{ marginTop: 10, marginBottom: 4 }}><ClaspButton icon="user" palette={p} label={t('account.signedOut.signIn')} onPress={() => router.push('/account/sign-in')} /></View>
      <Under palette={p}>{t('account.signedOut.offline')}</Under>
    </View>
    <Section title={t('account.signedOut.what')} palette={p}>
      <View>{items.map(([icon, label], i) => <Line key={label} leading={<IconSeal icon={icon} palette={p} />} title={label} last={i === items.length - 1} palette={p} />)}</View>
      <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 22 }}>{t('account.signedOut.prayers')}</Text>
    </Section>
  </>;
}

function syncLine(sync: SyncState) {
  if (sync.syncing) return { icon: 'sync' as const, title: t('account.sync.syncing'), detail: undefined };
  if (sync.problem) return { icon: 'cloud-alert' as const, title: t(`account.sync.problems.${sync.problem}`), detail: undefined };
  if (!sync.lastSynced) return { icon: 'cloud' as const, title: t('account.sync.waiting'), detail: undefined };
  const detail = dayOf(sync.lastSynced) === localDate() ? t('account.sync.last', { time: clock(sync.lastSynced) }) : t('account.sync.lastOn', { date: shortDate(dayOf(sync.lastSynced)) });
  return { icon: 'cloud' as const, title: t('account.sync.inStep'), detail };
}

function SignedIn({ email }: { email: string }) {
  const { palette: p } = useReadingPreferences();
  const { sync, syncNow, signOut, deleteAccount } = useAccount();
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState('');
  const line = syncLine(sync);
  return <>
    <ProfileHero email={email} />
    {sync.conflicts.map((c) => <Conflict key={c.key} dataset={c.key} palette={p} />)}
    {sync.unreadable.length > 0 && <Alert icon="info" palette={p}>{t('account.unreadable')}</Alert>}
    <Section title={t('account.sync.title')} palette={p} action={<WordButton icon="sync" disabled={sync.syncing} onPress={() => void syncNow()} palette={p}>{t('account.sync.now')}</WordButton>}>
      <Line leading={<IconSeal icon={line.icon} on={!!sync.lastSynced && !sync.problem} palette={p} />} title={line.title} detail={line.detail} tone={sync.problem ? p.warning : undefined} last palette={p} />
    </Section>
    <DevicesSection />
    <Section title={t('account.manage.title')} palette={p}>
      <View>
        <Line leading={<IconSeal icon="pencil" palette={p} />} title={t('account.manage.changePassword')} onPress={() => router.push('/account/password')} palette={p} />
        <Line leading={<IconSeal icon="log-out" palette={p} />} title={t('account.manage.signOut')} detail={t('account.manage.signOutDetail')} lines={4} chevron={false} onPress={() => void signOut()} palette={p} />
        <Line leading={<IconSeal icon="trash" palette={p} />} title={t('account.manage.delete')} detail={t('account.manage.deleteDetail')} lines={4} tone={p.destructive} chevron={false} last
          onPress={() => { setMessage(''); setDeleting(true); }} palette={p} />
      </View>
      {!!message && <Alert variant="destructive" palette={p}>{message}</Alert>}
    </Section>
    {deleting && <ConfirmDialog title={t('account.manage.deleteConfirmTitle')} body={t('account.manage.deleteConfirmBody')} confirm={t('account.manage.delete')}
      onClose={() => setDeleting(false)}
      onConfirm={() => { setDeleting(false); deleteAccount().catch(() => setMessage(t('account.manage.deleteFailed'))); }} />}
  </>;
}

/** Who is signed in: their photo in the medallion of its owner (or their name's first letter), their name, their email, and the way to change them. */
function ProfileHero({ email }: { email: string }) {
  const { palette: p } = useReadingPreferences(), width = usePortraitWidth();
  const { profile: { profile } } = useAccount();
  const name = profile?.fullName.trim() ?? '';
  const empty = profile !== undefined && !name && !profile.avatar;
  return <View style={s.hero}>
    <Portrait width={width} photo={profile?.photo?.url} cacheKey={profile?.avatar ?? undefined} palette={p}><Initial width={width} palette={p}>{initialOf(name, email)}</Initial></Portrait>
    {!!name && <Text accessibilityRole="header" numberOfLines={2} style={{ color: p.foreground, fontSize: 28, lineHeight: 46, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{name}</Text>}
    <Text style={{ color: p.mutedForeground, fontSize: 16, lineHeight: 25, textAlign: 'center' }}>{`\u2066${email}\u2069`}</Text>
    <View style={{ marginTop: 12 }}><ClaspButton palette={p} label={empty ? t('account.profile.addName') : t('account.profile.edit')} onPress={() => router.push('/account/profile')} /></View>
  </View>;
}

/** One dataset changed both here and in the account: the user keeps one copy, for it alone. */
function Conflict({ dataset, palette: p }: { dataset: string; palette: ReaderPalette }) {
  const { settle } = useAccount();
  const [busy, setBusy] = useState(false);
  const choose = (keep: 'phone' | 'account') => { setBusy(true); void settle(keep, dataset).finally(() => setBusy(false)); };
  return <Section title={t('account.conflicts.title')} palette={p}>
    <Text style={{ color: p.foreground, fontSize: 16, lineHeight: 26 }}>{t('account.conflicts.body', { name: datasetName(dataset) })}</Text>
    {busy ? <Text style={{ color: p.mutedForeground, fontSize: 15, lineHeight: 23 }}>{t('account.conflicts.settling')}</Text> : <View>
      <Line leading={<IconSeal icon="smartphone" palette={p} />} title={t('account.conflicts.phone')} detail={t('account.conflicts.phoneDetail')} chevron={false} onPress={() => choose('phone')} palette={p} />
      <Line leading={<IconSeal icon="cloud" palette={p} />} title={t('account.conflicts.account')} detail={t('account.conflicts.accountDetail')} chevron={false} last onPress={() => choose('account')} palette={p} />
    </View>}
  </Section>;
}

const s = StyleSheet.create({
  hero: { alignItems: 'center', gap: 2 },
});
