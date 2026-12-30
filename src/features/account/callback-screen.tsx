import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import * as Linking from 'expo-linking';
import { page } from '@/components/craft/page';
import { BoardWords, ClaspButton, LeatherBoard } from '@/components/gilding/boards';
import { WordButton } from '@/components/gilding/lines';
import { PageStatusBar } from '@/components/gilding/page-status-bar';
import { ArabicText as Text } from '@/components/arabic-text';
import { Alert } from '@/components/ui';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { gild } from '@/features/quran-reader/gilding';
import { t } from '@/i18n';
import { useAccount } from './provider';
import { problemText } from './sign-in-screen';

/**
 * Where the links in account emails open the app (`quranmobile://account/callback#…`): the tokens
 * after `#` sign in. Anyone can send such a link (one carrying their own account's tokens would
 * have this phone's data synced to them), so the screen first shows whose account it opens and
 * signs in only when the user agrees; a link to the account already signed in needs no asking.
 * A confirmed email goes on to the account; a password reset to choosing a new password.
 */
export function CallbackScreen() {
  const { palette: p } = useReadingPreferences();
  const { user, peek, adopt } = useAccount();
  const params = useLocalSearchParams<{ '#'?: string }>();
  const url = Linking.useLinkingURL();
  // Expo Router hands the part after `#` as a param; the link itself has it too.
  const fragment = params['#'] ?? (url?.includes('#') ? url.slice(url.indexOf('#') + 1) : undefined);
  const [error, setError] = useState('');
  /** The account the link opens, once known and while the user is asked. */
  const [asked, setAsked] = useState<{ fragment: string; email: string }>();
  const [signingIn, setSigningIn] = useState(false);
  const used = useRef<string | undefined>(undefined);
  const signIn = useCallback((link: string) => {
    setSigningIn(true);
    adopt(link).then((type) => router.replace(type === 'recovery' ? { pathname: '/account/password', params: { reset: '1' } } : '/account'),
      (e) => { setSigningIn(false); setAsked(undefined); setError(problemText(e)); });
  }, [adopt]);
  // (Once the saved session is read: who is signed in decides whether to ask.)
  const loaded = user !== undefined, signedIn = user?.id;
  useEffect(() => {
    if (!fragment || !loaded || used.current === fragment) return;
    used.current = fragment;
    peek(fragment).then((account) => {
      if (account.id === signedIn) signIn(fragment);
      else setAsked({ fragment, email: account.email });
    }, (e) => setError(problemText(e)));
  }, [fragment, loaded, signedIn, peek, signIn]);
  return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <PageStatusBar />
    <View style={[page.content, { gap: 20, paddingTop: 40 }]}>
      {error ? <>
        <LeatherBoard palette={p} action={<ClaspButton icon="user" palette={p} onPress={() => router.replace('/account')} label={t('account.callback.toAccount')} />}>
          <BoardWords palette={p} title={t('account.callback.failedTitle')} />
        </LeatherBoard>
        <Alert variant="destructive" palette={p}>{error}</Alert>
      </> : asked && !signingIn ? <>
        <LeatherBoard palette={p} action={<ClaspButton icon="user" palette={p} onPress={() => signIn(asked.fragment)} label={t('account.callback.confirm')} />}>
          <BoardWords palette={p} title={t('account.callback.confirmTitle')} detail={t('account.callback.confirmLead')} />
          <Text testID="callback-email" style={{ color: gild(p).hide, fontSize: 19, lineHeight: 32, fontWeight: '600', textAlign: 'center' }}>{`\u2066${asked.email}\u2069`}</Text>
        </LeatherBoard>
        <Alert palette={p}>{user ? `${t('account.callback.confirmOther', { email: user.email })} ${t('account.callback.confirmDetail')}` : t('account.callback.confirmDetail')}</Alert>
        <WordButton palette={p} onPress={() => router.replace('/account')}>{t('common.cancel')}</WordButton>
      </> : <LeatherBoard palette={p}>
        <BoardWords palette={p} title={t(signingIn ? 'account.callback.title' : 'account.callback.checking')} />
        <ActivityIndicator color={gild(p).foil} style={{ marginTop: 12 }} />
      </LeatherBoard>}
    </View>
  </SafeAreaView>;
}
