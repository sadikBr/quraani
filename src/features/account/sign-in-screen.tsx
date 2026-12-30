import { useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { PageBar, page } from '@/components/craft/page';
import { ClaspButton, LeatherBand, LeatherBoard } from '@/components/gilding/boards';
import { Under, WordButton } from '@/components/gilding/lines';
import { Alert, Button, Tabs } from '@/components/ui';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-chrome';
import { withAlpha } from '@/features/quran-reader/design';
import { gild } from '@/features/quran-reader/gilding';
import { t } from '@/i18n';
import { AccountError, normalizeEmail, PASSWORD_MIN, plausibleEmail } from './auth-client';
import { Portrait } from './avatar';
import { useAccount } from './provider';

/** Links can be asked for again after this long (the account allows one a minute). */
const RESEND_SECONDS = 60;
export const problemText = (error: unknown) => t(`account.signIn.errors.${error instanceof AccountError ? error.kind : 'failed'}`);

/**
 * Signing in, or making an account: an email and a password. A new account confirms its email by
 * a link that opens the app signed in; a forgotten password is reset by an emailed link too.
 */
export function SignInScreen() {
  const { palette: p } = useReadingPreferences(), { height } = useWindowDimensions();
  const { signIn, signUp, resendConfirmation, requestReset } = useAccount();
  const [mode, setMode] = useState<'signIn' | 'signUp'>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirming, setConfirming] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ text: string; unconfirmed?: boolean } | undefined>();
  const [note, setNote] = useState('');
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (!wait) return;
    const timer = setTimeout(() => setWait((w) => Math.max(0, w - 1)), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const attempt = async (action: () => Promise<void>) => {
    setBusy(true); setError(undefined); setNote('');
    try {
      await action();
    } catch (e) {
      setError({ text: problemText(e), unconfirmed: e instanceof AccountError && e.kind === 'email_not_confirmed' });
    } finally {
      setBusy(false);
    }
  };
  const address = normalizeEmail(email);
  const done = () => { if (router.canGoBack()) router.back(); else router.replace('/account'); };
  const submit = () => attempt(async () => {
    if (mode === 'signIn') { await signIn(address, password); done(); return; }
    if (await signUp(address, password)) { done(); return; }
    setConfirming(address); setWait(RESEND_SECONDS);
  });
  const resend = (to: string) => attempt(async () => { await resendConfirmation(to); setNote(t('account.signIn.resent')); setWait(RESEND_SECONDS); });
  const forgot = () => {
    if (!plausibleEmail(email)) { setError({ text: t('account.signIn.forgotNeedsEmail') }); return; }
    void attempt(async () => { await requestReset(address); setNote(t('account.signIn.resetSent', { email: address })); });
  };

  const ready = plausibleEmail(email) && password.length >= (mode === 'signUp' ? PASSWORD_MIN : 1) && !busy;
  return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <PageBar title={confirming ? t('account.signIn.confirmTitle') : mode === 'signIn' ? t('account.signIn.title') : t('account.signIn.newTitle')} open={!confirming} back={{ label: t('common.back'), onPress: () => router.back() }} palette={p} />
      {!confirming && <LeatherBand palette={p} style={{ paddingTop: 6 }}>
        <Tabs palette={p} role="button" value={mode} onChange={(value) => { setMode(value); setError(undefined); setNote(''); }}
          options={[{ value: 'signIn', label: t('account.signIn.modes.signIn') }, { value: 'signUp', label: t('account.signIn.modes.signUp') }]} />
      </LeatherBand>}
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={[page.content, { gap: 24, paddingTop: confirming ? 8 : 22 }]}>
        {confirming ? <>
          <LeatherBoard palette={p} action={<ClaspButton icon="user" palette={p} label={t('account.signIn.toSignIn')} onPress={() => { setConfirming(undefined); setMode('signIn'); setPassword(''); setError(undefined); setNote(''); }} />}>
            <ReaderIcon name="mail" color={gild(p).foil} size={44} />
            <Text style={{ marginTop: 10, color: gild(p).hide, fontSize: 18, lineHeight: 32, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{t('account.signIn.confirmLead', { email: confirming })}</Text>
          </LeatherBoard>
          <Under palette={p}>{t('account.signIn.confirmElsewhere')}</Under>
          {!!error && <Alert variant="destructive" palette={p}>{error.text}</Alert>}
          {!!note && !error && <Alert icon="check" palette={p}>{note}</Alert>}
          <View style={{ alignItems: 'center' }}>
            <WordButton icon="mail" palette={p} disabled={!!wait || busy} onPress={() => void resend(confirming)}>{wait ? t('account.signIn.resendIn', { count: wait }) : t('account.signIn.resendConfirm')}</WordButton>
          </View>
          <Under palette={p}>{t('account.signIn.spam')}</Under>
        </> : <>
          {/* On a phone with room for it over the keyboard. */}
          {height >= 760 && <View style={{ alignItems: 'center' }}><Portrait width={164} empty palette={p}><ReaderIcon name={mode === 'signIn' ? 'user' : 'user-plus'} color={gild(p).foil} size={38} /></Portrait></View>}
          <Text style={{ color: p.foreground, fontSize: 19, lineHeight: 33, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{mode === 'signIn' ? t('account.signIn.lead') : t('account.signIn.newLead')}</Text>
          <Field label={t('account.signIn.email')}>
            {(field) => <TextInput {...field} value={email} onChangeText={setEmail} placeholder="name@example.com"
              keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email"
              textContentType={mode === 'signIn' ? 'username' : 'emailAddress'} inputMode="email" />}
          </Field>
          <PasswordField value={password} onChange={setPassword} isNew={mode === 'signUp'} onSubmit={() => { if (ready) void submit(); }} />
          {!!error && <Alert variant="destructive" palette={p}
            action={error.unconfirmed ? <Button size="sm" variant="outline" palette={p} disabled={busy || !!wait} onPress={() => void resend(address)}>{t('account.signIn.resendConfirm')}</Button> : undefined}>
            {error.text}
          </Alert>}
          {!!note && !error && <Alert icon="mail" palette={p}>{note}</Alert>}
          <View style={{ alignItems: 'center', gap: 14, marginTop: 6 }}>
            <ClaspButton icon={mode === 'signIn' ? 'user' : 'user-plus'} palette={p} disabled={!ready} onPress={() => void submit()}
              label={mode === 'signIn' ? (busy ? t('account.signIn.submitting') : t('account.signIn.submit')) : (busy ? t('account.signIn.creating') : t('account.signIn.create'))} />
            {mode === 'signIn' && <WordButton palette={p} disabled={busy} onPress={forgot}>{t('account.signIn.forgot')}</WordButton>}
          </View>
        </>}
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

type FieldProps = Pick<ComponentProps<typeof TextInput>, 'accessibilityLabel' | 'onFocus' | 'onBlur' | 'style' | 'placeholderTextColor' | 'selectionColor'>;
/** A labelled text field, written over a line of gold: at the right as every field is, its characters left to right (emails, passwords). */
function Field({ label, children, hint }: { label: string; hint?: string; children: (field: FieldProps) => ReactNode }) {
  const { palette: p } = useReadingPreferences();
  const [focused, setFocused] = useState(false);
  return <View style={{ gap: 2 }}>
    <Text style={{ color: p.mutedForeground, fontSize: 15, lineHeight: 23, fontWeight: '600' }}>{label}</Text>
    {children({
      accessibilityLabel: label, onFocus: () => setFocused(true), onBlur: () => setFocused(false), placeholderTextColor: withAlpha(p.mutedForeground, 0.6), selectionColor: p.primary,
      style: [s.input, { color: p.foreground, borderColor: withAlpha(p.ornament, focused ? 1 : 0.6) }],
    })}
    {!!hint && <Text style={{ marginTop: 4, color: p.mutedForeground, fontSize: 14, lineHeight: 21 }}>{hint}</Text>}
  </View>;
}

/** A password, hidden unless shown; a new one says how long it must be. */
export function PasswordField({ value, onChange, isNew, onSubmit, label = t('account.signIn.password') }: {
  value: string; onChange: (value: string) => void; isNew: boolean; onSubmit?: () => void; label?: string;
}) {
  const { palette: p } = useReadingPreferences();
  const [shown, setShown] = useState(false);
  return <Field label={label} hint={isNew ? t('account.signIn.passwordHint', { count: PASSWORD_MIN }) : undefined}>
    {(field) => <View>
      <TextInput {...field} style={[field.style, s.password]} value={value} onChangeText={onChange} secureTextEntry={!shown}
        autoCapitalize="none" autoCorrect={false} autoComplete={isNew ? 'new-password' : 'current-password'} textContentType={isNew ? 'newPassword' : 'password'}
        returnKeyType="go" onSubmitEditing={onSubmit} />
      <Pressable accessibilityRole="button" accessibilityLabel={shown ? t('account.signIn.hide') : t('account.signIn.show')} onPress={() => setShown((v) => !v)} hitSlop={6}
        style={({ pressed }) => [s.eye, { opacity: pressed ? 0.6 : 1 }]}>
        <ReaderIcon name={shown ? 'eye-off' : 'eye'} color={p.mutedForeground} size={20} />
      </Pressable>
    </View>}
  </Field>;
}

const s = StyleSheet.create({
  input: { minHeight: 50, borderBottomWidth: 1.4, paddingHorizontal: 0, paddingVertical: 4, fontSize: 19, fontFamily: 'UiSans', textAlign: 'right', writingDirection: 'ltr' },
  // Room for the eye: on a phone the field's own side is the page's, in a browser it follows the text.
  password: Platform.OS === 'web' ? { paddingLeft: 48 } : { paddingEnd: 48 },
  eye: { position: 'absolute', end: 4, top: 0, bottom: 0, width: 40, alignItems: 'center', justifyContent: 'center' },
});
