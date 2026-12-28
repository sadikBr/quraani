import { Surface } from '@/components/craft/surface';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { ArchPanel } from '@/components/craft/panels';
import { LeatherPanel } from '@/components/gilding/boards';
import { FullWidth, LeatherButton } from '@/components/gilding/leather';
import { PageBar, PageTitle, Row, RowGroup, Section, page } from '@/components/craft/page';
import { Alert, Button } from '@/components/ui';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { ReaderIcon, type ReaderIconName } from '@/features/quran-reader/components/ui/reader-chrome';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { ConfirmDialog } from '@/features/halaqat/confirm-dialog';
import { shortDate } from '@/features/plans/presentation';
import { localDate } from '@/features/plans/dates';
import { t } from '@/i18n';
import { Avatar } from './avatar';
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
    <PageBar flush={p.gilding} title={t('account.title')} back={{ label: t('common.back'), onPress: () => router.back() }} palette={p} />
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[page.content, { gap: 24 }, p.gilding && { paddingTop: 0 }]}>
      {user === undefined ? null : user ? <SignedIn email={user.email} /> : <SignedOut />}
    </ScrollView>
  </SafeAreaView>;
}

function SignedOut() {
  const { palette: p } = useReadingPreferences();
  const items: [ReaderIconName, string][] = [
    ['calendar', t('account.signedOut.items.plans')], ['users', t('account.signedOut.items.halaqat')], ['beads', t('account.signedOut.items.adhkar')],
    ['practice', t('account.signedOut.items.practice')], ['bookmark', t('account.signedOut.items.bookmarks')], ['book', t('account.signedOut.items.preferences')],
  ];
  if (p.gilding) return <>
    <FullWidth><LeatherPanel palette={p} flush style={{ paddingTop: 16 }}><LeatherItems lead={t('account.signedOut.lead')} title={t('account.signedOut.what')} items={items} /></LeatherPanel></FullWidth>
    <View style={{ gap: 10 }}>
      <Button size="lg" icon="user" palette={p} block onPress={() => router.push('/account/sign-in')}>{t('account.signedOut.signIn')}</Button>
      <Text style={{ color: p.mutedForeground, fontSize: 14.5, lineHeight: 22, textAlign: 'center' }}>{t('account.signedOut.offline')}</Text>
      <Text style={{ color: p.mutedForeground, fontSize: 14.5, lineHeight: 22, textAlign: 'center' }}>{t('account.signedOut.prayers')}</Text>
    </View>
  </>;
  return <>
    <PageTitle subtitle={t('account.signedOut.lead')} palette={p} />
    <Section title={t('account.signedOut.what')} palette={p}>
      <Surface palette={p} style={{ gap: 0 }}>
        {items.map(([icon, label]) => <View key={label} style={s.item}>
          <ReaderIcon name={icon} color={p.ornament} size={20} />
          <Text style={{ flex: 1, color: p.foreground, fontSize: 15 }}>{label}</Text>
        </View>)}
      </Surface>
      <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 21 }}>{t('account.signedOut.prayers')}</Text>
    </Section>
    <View style={{ gap: 10 }}>
      <Button size="lg" icon="user" palette={p} block onPress={() => router.push('/account/sign-in')}>{t('account.signedOut.signIn')}</Button>
      <Text style={{ color: p.mutedForeground, fontSize: 13, textAlign: 'center' }}>{t('account.signedOut.offline')}</Text>
    </View>
  </>;
}

/** What the account keeps, on the leather that goes on from the head. */
function LeatherItems({ lead, title, items }: { lead: string; title: string; items: [ReaderIconName, string][] }) {
  const { palette: p } = useReadingPreferences();
  return <>
    <Text style={{ color: p.foreground, fontSize: 16, lineHeight: 26, textAlign: 'center' }}>{lead}</Text>
    <Text accessibilityRole="header" style={{ color: p.ornament, fontSize: 21, lineHeight: 34, marginTop: 10, marginBottom: 6, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{title}</Text>
    {items.map(([icon, label]) => <View key={label} style={[s.item, { paddingVertical: 11 }]}><ReaderIcon name={icon} color={p.ornament} size={22} /><Text style={{ flex: 1, color: p.foreground, fontSize: 16, lineHeight: 24 }}>{label}</Text></View>)}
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
    <Section title={t('account.sync.title')} palette={p}>
      <RowGroup palette={p}>
        <Row icon={line.icon} title={line.title} detail={line.detail} palette={p} tone={sync.problem ? p.warning : undefined} />
        <Row icon="sync" title={t('account.sync.now')} disabled={sync.syncing} palette={p} onPress={() => void syncNow()} chevron={false} />
      </RowGroup>
    </Section>
    <DevicesSection />
    <Section title={t('account.manage.title')} palette={p}>
      <RowGroup palette={p}>
        <Row icon="pencil" title={t('account.manage.changePassword')} palette={p} onPress={() => router.push('/account/password')} />
        <Row icon="log-out" title={t('account.manage.signOut')} detail={t('account.manage.signOutDetail')} palette={p} chevron={false}
          onPress={() => void signOut()} />
        <Row icon="trash" title={t('account.manage.delete')} detail={t('account.manage.deleteDetail')} palette={p} tone={p.destructive} chevron={false}
          onPress={() => { setMessage(''); setDeleting(true); }} />
      </RowGroup>
      {!!message && <Alert variant="destructive" palette={p}>{message}</Alert>}
    </Section>
    {deleting && <ConfirmDialog title={t('account.manage.deleteConfirmTitle')} body={t('account.manage.deleteConfirmBody')} confirm={t('account.manage.delete')}
      onClose={() => setDeleting(false)}
      onConfirm={() => { setDeleting(false); deleteAccount().catch(() => setMessage(t('account.manage.deleteFailed'))); }} />}
  </>;
}

/**
 * Who is signed in, seen through an arched window: their photo in its star (or their name's first
 * letter), their name, their email, and the way to change them.
 */
function ProfileHero({ email }: { email: string }) {
  const { palette: p } = useReadingPreferences();
  const { profile: { profile } } = useAccount();
  const name = profile?.fullName.trim() ?? '';
  const edit = () => router.push('/account/profile');
  const empty = profile !== undefined && !name && !profile.avatar;
  if (p.gilding) return <FullWidth><LeatherPanel palette={p} flush style={{ alignItems: 'center', paddingTop: 16, paddingBottom: 22 }}>
    <LeatherProfile name={name || t('account.title')} email={email} action={empty ? t('account.profile.addName') : t('account.profile.edit')} onPress={edit}>
      <Avatar size={176} photo={profile?.photo?.url} cacheKey={profile?.avatar ?? undefined} initial={initialOf(name, email)} palette={p} />
    </LeatherProfile>
  </LeatherPanel></FullWidth>;
  return <ArchPanel palette={p} rise={46} contentStyle={s.hero}>
    <Pressable accessibilityRole="button" accessibilityLabel={t('account.profile.edit')} onPress={edit} style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}>
      <Avatar size={128} photo={profile?.photo?.url} cacheKey={profile?.avatar ?? undefined} initial={initialOf(name, email)} palette={p} />
    </Pressable>
    <Text accessibilityRole="header" numberOfLines={2} style={{ color: p.foreground, fontSize: 26, lineHeight: 42, fontFamily: 'ReaderNaskhBold', textAlign: 'center', marginTop: 8 }}>
      {name || t('account.title')}
    </Text>
    <Text numberOfLines={1} style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 22, textAlign: 'center' }}>{`⁦${email}⁩`}</Text>
    <Button variant="outline" size="sm" icon={empty ? 'user-plus' : 'pencil'} palette={p} onPress={edit} style={{ marginTop: 14 }}>
      {empty ? t('account.profile.addName') : t('account.profile.edit')}
    </Button>
  </ArchPanel>;
}

function LeatherProfile({ name, email, action, onPress, children }: { name: string; email: string; action: string; onPress: () => void; children: ReactNode }) {
  const { palette: p } = useReadingPreferences();
  return <>
    <Pressable accessibilityRole="button" accessibilityLabel={t('account.profile.edit')} onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}>{children}</Pressable>
    <Text accessibilityRole="header" numberOfLines={2} style={{ color: p.foreground, fontSize: 26, lineHeight: 42, fontFamily: 'ReaderNaskhBold', textAlign: 'center', marginTop: 4 }}>{name}</Text>
    <Text numberOfLines={1} style={{ color: p.mutedForeground, fontSize: 15, lineHeight: 23, textAlign: 'center' }}>{`⁦${email}⁩`}</Text>
    <View style={{ marginTop: 10 }}><LeatherButton icon="pencil" text={action} onPress={onPress} /></View>
  </>;
}

/** One dataset changed both here and in the account: the user keeps one copy, for it alone. */
function Conflict({ dataset, palette: p }: { dataset: string; palette: ReaderPalette }) {
  const { settle } = useAccount();
  const [busy, setBusy] = useState(false);
  const choose = (keep: 'phone' | 'account') => { setBusy(true); void settle(keep, dataset).finally(() => setBusy(false)); };
  return <Surface palette={p}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <ReaderIcon name="cloud-alert" color={p.warning} size={20} />
      <Text accessibilityRole="header" style={{ flex: 1, color: p.foreground, fontSize: 18, lineHeight: 30, fontFamily: 'ReaderNaskhBold' }}>{t('account.conflicts.title')}</Text>
    </View>
    <Text style={{ color: p.foreground, fontSize: 14, lineHeight: 23 }}>{t('account.conflicts.body', { name: datasetName(dataset) })}</Text>
    {busy ? <Text style={{ color: p.mutedForeground, fontSize: 14 }}>{t('account.conflicts.settling')}</Text> : <View style={{ gap: 8 }}>
      <Choice icon="home" title={t('account.conflicts.phone')} detail={t('account.conflicts.phoneDetail')} palette={p} onPress={() => choose('phone')} />
      <Choice icon="cloud" title={t('account.conflicts.account')} detail={t('account.conflicts.accountDetail')} palette={p} onPress={() => choose('account')} />
    </View>}
  </Surface>;
}

function Choice({ icon, title, detail, palette: p, onPress }: { icon: ReaderIconName; title: string; detail: string; palette: ReaderPalette; onPress: () => void }) {
  return <RowGroup palette={p}><Row icon={icon} title={title} detail={detail} palette={p} onPress={onPress} chevron={false} /></RowGroup>;
}

const s = StyleSheet.create({
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9 },
  hero: { alignItems: 'center', gap: 2, paddingTop: 54, paddingHorizontal: 18, paddingBottom: 20 },
});
