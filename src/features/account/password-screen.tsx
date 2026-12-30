import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { PageBar, page } from '@/components/craft/page';
import { ClaspButton } from '@/components/gilding/boards';
import { Alert } from '@/components/ui';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { t } from '@/i18n';
import { PASSWORD_MIN } from './auth-client';
import { Initial, Portrait } from './avatar';
import { initialOf } from './profile';
import { useAccount } from './provider';
import { PasswordField, problemText } from './sign-in-screen';

/** Choosing a new password: after a reset link (`?reset=1`), or from the account. */
export function PasswordScreen() {
  const { palette: p } = useReadingPreferences();
  const { reset } = useLocalSearchParams<{ reset?: string }>();
  const { updatePassword, user, profile: { profile } } = useAccount(), { height } = useWindowDimensions();
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const leave = () => router.replace('/account');
  const submit = async () => {
    setBusy(true); setError('');
    try {
      // After a reset link the account doesn't ask for the old password (it was forgotten).
      await updatePassword(password, reset ? undefined : current);
      setDone(true);
    } catch (e) {
      setError(problemText(e));
    } finally {
      setBusy(false);
    }
  };
  const ready = password.length >= PASSWORD_MIN && (!!reset || !!current) && !busy && !done;
  return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <PageBar title={t('account.password.title')} back={{ label: t('common.back'), onPress: leave }} palette={p} />
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={[page.content, { gap: 24, paddingTop: 8 }]}>
        {height >= 760 && <View style={{ alignItems: 'center' }}><Portrait width={164} photo={profile?.photo?.url} cacheKey={profile?.avatar ?? undefined} palette={p}><Initial width={164} palette={p}>{initialOf(profile?.fullName ?? '', user?.email ?? '')}</Initial></Portrait></View>}
        <Text style={{ color: p.foreground, fontSize: 19, lineHeight: 33, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{reset ? t('account.password.resetLead') : t('account.password.lead')}</Text>
        {!reset && <PasswordField label={t('account.password.current')} value={current} onChange={setCurrent} isNew={false} />}
        <PasswordField label={t('account.password.new')} value={password} onChange={setPassword} isNew onSubmit={() => { if (ready) void submit(); }} />
        {!!error && <Alert variant="destructive" palette={p}>{error}</Alert>}
        {done ? <>
          <Alert icon="check" palette={p}>{t('account.password.done')}</Alert>
          <View style={{ alignItems: 'center' }}><ClaspButton icon="user" palette={p} onPress={leave} label={t('account.callback.toAccount')} /></View>
        </> : <View style={{ alignItems: 'center', marginTop: 6 }}>
          <ClaspButton icon="check" palette={p} disabled={!ready} onPress={() => void submit()} label={busy ? t('account.password.submitting') : t('account.password.submit')} />
        </View>}
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}
