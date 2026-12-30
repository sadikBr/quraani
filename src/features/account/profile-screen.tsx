import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Redirect, router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { PageBar, page } from '@/components/craft/page';
import { InkField, Under, WordButton } from '@/components/gilding/lines';
import { SheetFoot } from '@/components/gilding/sheet';
import { Alert } from '@/components/ui';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { withAlpha } from '@/features/quran-reader/design';
import { t } from '@/i18n';
import type { PhotoBody } from './api';
import { Initial, Portrait, usePortraitWidth } from './avatar';
import { pickPhoto } from './photo-picker';
import { initialOf, NAME_LIMIT } from './profile';
import { AccountError } from './auth-client';
import { useAccount } from './provider';

/** A photo chosen here and not yet in the account; null when the photo is to be removed. */
type Choice = { body: PhotoBody; preview: string } | null;

/**
 * The name and photo of the account, as the account screen shows them: changed here, then kept
 * together with «تسجيل التغييرات» (nothing reaches the account before).
 */
export function ProfileScreen() {
  const { palette: p } = useReadingPreferences(), width = usePortraitWidth();
  const { user, profile: { profile }, refreshProfile, setName, setPhoto, removePhoto } = useAccount();
  // Undefined while unchanged here.
  const [name, setNameText] = useState<string | undefined>(undefined);
  const [photo, choosePhoto] = useState<Choice | undefined>(undefined);
  const [busy, setBusy] = useState<'name' | 'photo' | undefined>(undefined);
  const [error, setError] = useState('');
  // What went wrong, as the app was told it (English, for whoever looks into it).
  const [reason, setReason] = useState('');
  // A save that ends after the user went back doesn't leave a second time.
  const here = useRef(true);
  useEffect(() => () => { here.current = false; }, []);
  // Not read yet (no connection when the app opened): read it now.
  const unread = !profile;
  useEffect(() => { if (unread) void refreshProfile().catch(() => {}); }, [unread, refreshProfile]);

  if (user === null) return <Redirect href="/account" />;
  const email = user?.email ?? '';
  const savedName = profile?.fullName ?? '';
  const shownName = name ?? savedName;
  const nameChanged = name !== undefined && name.trim() !== savedName;
  const changed = nameChanged || photo !== undefined;
  const hasPhoto = photo === undefined ? !!profile?.avatar : photo !== null;
  const preview = photo === undefined ? profile?.photo?.url : photo?.preview;

  const leave = () => { if (router.canGoBack()) router.back(); else router.replace('/account'); };
  const choose = async () => {
    setError(''); setReason('');
    try {
      const picked = await pickPhoto();
      if (picked) choosePhoto(picked);
    } catch (e) {
      setError(t('account.profile.photoUnreadable'));
      setReason(e instanceof Error ? e.message : String(e));
    }
  };
  const submit = async () => {
    setError(''); setReason('');
    let step: 'name' | 'photo' = 'name';
    try {
      if (nameChanged) { setBusy(step); await setName(name ?? ''); }
      if (photo !== undefined) { setBusy(step = 'photo'); if (photo) await setPhoto(photo.body); else await removePhoto(); }
      if (here.current) leave();
    } catch (e) {
      // What was kept stays kept (the name goes first), so trying again sends only the rest.
      if (!here.current) return;
      const offline = e instanceof AccountError && e.kind === 'network';
      setError(t(`account.profile.${step === 'photo' ? (offline ? 'photoFailed' : 'photoRefused') : (offline ? 'failed' : 'nameRefused')}`));
      const message = e instanceof Error ? e.message : String(e);
      setReason(e instanceof AccountError && message === e.kind ? '' : message);
    } finally {
      if (here.current) setBusy(undefined);
    }
  };

  return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <PageBar title={t('account.profile.title')} back={{ label: t('common.back'), onPress: leave }} palette={p} />
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={[page.content, { gap: 22 }]}>
        <View style={s.portrait}>
          <Portrait width={width} photo={preview} cacheKey={photo === undefined ? profile?.avatar ?? undefined : undefined} busy={busy === 'photo'} palette={p}
            label={hasPhoto ? t('account.profile.photoLabel', { name: shownName.trim() || email }) : t('account.profile.noPhotoLabel')}><Initial width={width} palette={p}>{initialOf(shownName, email)}</Initial></Portrait>
          <View style={s.actions}>
            <WordButton icon="image" palette={p} disabled={!!busy} onPress={() => void choose()}>{hasPhoto ? t('account.profile.changePhoto') : t('account.profile.addPhoto')}</WordButton>
            {hasPhoto && <WordButton icon="trash" tone={p.destructive} palette={p} disabled={!!busy} onPress={() => { setError(''); choosePhoto(null); }}>{t('account.profile.removePhoto')}</WordButton>}
          </View>
          <Under palette={p}>{photo === undefined ? t('account.profile.photoHint') : photo ? t('account.profile.photoPending') : t('account.profile.removePending')}</Under>
        </View>
        <InkField label={t('account.profile.name')} hint={t('account.profile.lead')} value={shownName} onChange={setNameText} max={NAME_LIMIT} placeholder={t('account.profile.namePlaceholder')} autoComplete="name" editable={!busy}
          onSubmit={() => { if (changed && !busy) void submit(); }} palette={p} />
        <View style={{ gap: 2 }}>
          <Text style={{ color: p.mutedForeground, fontSize: 15, lineHeight: 23, fontWeight: '600' }}>{t('account.signIn.email')}</Text>
          <Text style={{ color: p.foreground, fontSize: 18, lineHeight: 30 }}>{`\u2066${email}\u2069`}</Text>
        </View>
        {!!error && <Alert variant="destructive" palette={p}>
          <Text accessibilityRole="alert" style={{ color: withAlpha(p.destructive, 0.9), fontSize: 14, lineHeight: 22 }}>{error}</Text>
          {!!reason && <Text selectable style={{ color: p.mutedForeground, fontSize: 12, lineHeight: 18, writingDirection: 'ltr', marginTop: 4 }}>{reason}</Text>}
        </Alert>}
      </ScrollView>
      <SheetFoot icon="check" palette={p} disabled={!changed || !!busy} onPress={() => void submit()} label={busy ? t('account.profile.submitting') : t('account.profile.submit')} />
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

const s = StyleSheet.create({
  portrait: { alignItems: 'center', gap: 4 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 26 },
});
