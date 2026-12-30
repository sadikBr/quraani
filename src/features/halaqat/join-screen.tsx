import { useEffect, useRef, useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { PageBar, page } from '@/components/craft/page';
import { ClaspButton, LeatherBand } from '@/components/gilding/boards';
import { Alert, Button, Empty } from '@/components/ui';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { withAlpha } from '@/features/quran-reader/design';
import { gild } from '@/features/quran-reader/gilding';
import { useAccount } from '@/features/account/provider';
import { AccountError } from '@/features/account/auth-client';
import type { InvitePreview } from '@/features/account/api';
import { formatList, t } from '@/i18n';
import { InkField, Under } from '@/components/gilding/lines';
import { clampName, NAME_LIMIT, type Halaqa } from './model';
import { cleanCode, formatCode } from './invite';
import { useMembership } from './provider';
import { BoardCount, HalaqaBoard, type Seat } from './ring';
import { halaqaFacts } from './shared';

/** A failure in words: a code tried too often, a halaqa deleted, or no connection. */
function problemOf(error: unknown) {
  const message = error instanceof Error ? error.message : '';
  if (message.includes('too_many_attempts')) return t('halaqat.sharing.tooMany');
  if (message.includes('halaqa_deleted')) return t('halaqat.sharing.deleted');
  return t('halaqat.sharing.joinFailed');
}

/**
 * Joining a halaqa with the code its teacher sent (`?code=` from a link fills it in): what it
 * opens first (the halaqa, who teaches it, whether to learn or to teach), then one's name in it.
 */
export function JoinScreen() {
  const params = useLocalSearchParams<{ code?: string }>();
  const { palette: p } = useReadingPreferences();
  const { profile: { profile } } = useAccount();
  const { signedIn, preview, join } = useMembership();
  const [code, setCode] = useState(() => cleanCode(params.code ?? ''));
  // What a code opens, and the code it was asked for (joined with that one).
  const [found, setFound] = useState<(InvitePreview & { code: string }) | undefined>(undefined);
  const [name, setName] = useState<string | undefined>(undefined);
  const [busy, setBusy] = useState<'finding' | 'joining' | undefined>(undefined);
  const [error, setError] = useState('');
  const asked = useRef('');

  const find = async (value = code) => {
    if (value.length !== 8 || busy === 'joining') return;
    asked.current = value;
    setBusy('finding'); setError(''); setFound(undefined);
    try {
      const result = await preview(value);
      // A code changed meanwhile: its own answer counts.
      if (asked.current !== value) return;
      if (!result) setError(t('halaqat.sharing.notFound'));
      else if (result.deleted) setError(t('halaqat.sharing.deleted'));
      else setFound({ ...result, code: value });
    } catch (e) {
      if (asked.current === value) setError(problemOf(e));
    } finally {
      if (asked.current === value) setBusy(undefined);
    }
  };
  // A code from a link is looked up at once, once signed in.
  useEffect(() => {
    if (signedIn && code.length === 8 && !asked.current) void find(code);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signedIn]);

  const shownName = name ?? clampName(profile?.fullName ?? '');
  const submit = async () => {
    if (!found || busy) return;
    setBusy('joining'); setError('');
    try {
      const joined = await join(found.code, clampName(shownName));
      if (!joined) { setFound(undefined); setError(t('halaqat.sharing.notFound')); return; }
      router.replace({ pathname: '/halaqat/[id]', params: { id: joined.halaqa } });
    } catch (e) {
      setError(e instanceof AccountError && e.message.includes('name_required') ? t('halaqat.sharing.yourNameHint') : problemOf(e));
    } finally {
      setBusy(undefined);
    }
  };

  const back = { label: t('common.back'), onPress: () => router.canGoBack() ? router.back() : router.replace('/halaqat') };
  if (signedIn === false) return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar back={back} palette={p} />
    <View style={page.content}>
      <Empty icon="users" motif="circle" palette={p} title={t('halaqat.sharing.signedOutTitle')} description={t('halaqat.sharing.signedOutBody')}>
        <Button size="lg" icon="user" palette={p} block onPress={() => router.push('/account/sign-in')}>{t('halaqat.sharing.signIn')}</Button>
      </Empty>
    </View>
  </SafeAreaView>;

  const teacher = found?.kind === 'teacher';
  const ready = !!found && !found.role && (teacher || !!shownName.trim()) && !busy;
  const facts = found?.data ? halaqaFacts({ riwayah: found.data.riwayah === 'hafs' ? 'hafs' : 'warsh', weekdays: found.data.weekdays ?? [] } as unknown as Halaqa) : '';
  return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <PageBar title={t('halaqat.sharing.joinTitle')} back={back} palette={p} flush />
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        <LeatherBand palette={p} style={{ alignItems: 'center', gap: 4, paddingTop: 10, paddingBottom: 22 }}>
          <Text style={{ color: gild(p).hideMuted, fontSize: 15.5, lineHeight: 24, textAlign: 'center' }}>{t('halaqat.sharing.joinLead')}</Text>
          <TextInput accessibilityLabel={t('halaqat.sharing.codeField')} value={formatCode(code)} placeholder="XXXX-XXXX" placeholderTextColor={withAlpha(gild(p).hideMuted, 0.5)}
            onChangeText={(text) => { const next = cleanCode(text); setCode(next); setError(''); if (next !== asked.current) setFound(undefined); if (next.length === 8 && next !== asked.current) void find(next); }}
            autoCapitalize="characters" autoCorrect={false} autoComplete="off" maxLength={9} returnKeyType="go" onSubmitEditing={() => void find()} selectionColor={gild(p).foil}
            style={[s.code, { color: gild(p).foil, borderColor: gild(p).foil }]} />
        </LeatherBand>
        {found && <HalaqaBoard seats={[...Array.from({ length: Math.min(found.members, 40) }, (): Seat => 'waiting'), ...(teacher ? [] : ['me' as const])]} palette={p} label={formatList([found.data?.name ?? '', t('halaqat.sharing.memberCount', { count: found.members })])}>
          <BoardCount title={found.data?.name} value={found.members} caption={t('halaqat.detail.inCircle')} palette={p} />
        </HalaqaBoard>}
        <View style={[page.content, { paddingTop: found ? 0 : 26, gap: 22 }]}>
          {!found && <ClaspRow><ClaspButton icon="search" palette={p} disabled={code.length !== 8 || !!busy} onPress={() => void find()} label={busy === 'finding' ? t('halaqat.sharing.finding') : t('halaqat.sharing.find')} /></ClaspRow>}
          {!!error && <Alert variant="destructive" palette={p}>{error}</Alert>}
          {found && <>
            <View style={{ gap: 4 }}>
              {!!found.teacher && <Text style={{ color: p.foreground, fontSize: 18, lineHeight: 30, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{t('halaqat.list.taughtBy', { name: found.teacher })}</Text>}
              {!!facts && <Under palette={p}>{facts}</Under>}
              <Under palette={p}>{found.role ? t('halaqat.sharing.already') : teacher ? t('halaqat.sharing.asTeacher') : t('halaqat.sharing.asMember')}</Under>
            </View>
            {found.role ? <ClaspRow><ClaspButton palette={p} onPress={() => router.replace({ pathname: '/halaqat/[id]', params: { id: found.halaqa } })} label={t('halaqat.sharing.open')} /></ClaspRow> : <>
              {!teacher && <InkField label={t('halaqat.sharing.yourName')} hint={t('halaqat.sharing.yourNameHint')} value={shownName} onChange={setName} max={NAME_LIMIT} palette={p} autoComplete="name" onSubmit={() => { if (ready) void submit(); }} />}
              <ClaspRow><ClaspButton icon={teacher ? 'users' : 'user-plus'} palette={p} disabled={!ready} onPress={() => void submit()} label={busy === 'joining' ? t('halaqat.sharing.joining') : t('halaqat.sharing.join')} /></ClaspRow>
            </>}
          </>}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

const ClaspRow = ({ children }: { children: ReactNode }) => <View style={{ alignItems: 'center' }}>{children}</View>;

const s = StyleSheet.create({
  code: { width: 268, maxWidth: '100%', minHeight: 60, borderBottomWidth: 1.6, padding: 0, fontSize: 32, fontFamily: 'UiSans', fontWeight: '700', letterSpacing: 4, writingDirection: 'ltr', textAlign: 'center' },
});
