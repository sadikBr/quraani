import { useRef } from 'react';
import { View } from 'react-native';
import { usePathname } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { Alert, Button } from '@/components/ui';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { t } from '@/i18n';
import { ChangeList, NoticeDialog, versionText } from './changes';
import { DownloadProgress } from './download-progress';
import { useUpdates } from './provider';

/** Where the app opens: nothing else is interrupted by the offer. */
const DOORS = ['/', '/home'];

/** As the app opens and there is a newer version: what it brings, and whether to have it now or later. */
export function UpdateOffer() {
  const { palette: p } = useReadingPreferences();
  const { offered, news, update, version, changes, stage, progress, problem, accept, postpone } = useUpdates();
  const path = usePathname();
  const first = useRef<View>(null);
  // What the last update brought is told first.
  if (!offered || !update || news.length || !DOORS.includes(path)) return null;
  const loading = stage === 'downloading';
  return <NoticeDialog title={t('updates.offer.title', { version: versionText(update.version) })} palette={p} onClose={postpone} focus={first}
    subtitle={stage === 'ready' ? t('updates.offer.ready') : t('updates.offer.subtitle', { current: versionText(version), size: Math.max(1, Math.round(update.size / 1048576)) })}
    foot={<>
      {!!problem && problem !== 'check' && <Alert variant="destructive" palette={p}>{t(`updates.errors.${problem}`)}</Alert>}
      {loading ? <>
        <DownloadProgress progress={progress} palette={p} />
        <Button variant="ghost" palette={p} block onPress={postpone}>{t('updates.offer.hide')}</Button>
      </> : <>
        {stage === 'ready' && <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 21 }}>{t('updates.installHint')}</Text>}
        <Button ref={first} size="lg" icon={stage === 'ready' ? 'smartphone' : 'download'} palette={p} block onPress={() => void accept()}>{stage === 'ready' ? t('updates.install') : t('updates.offer.accept')}</Button>
        <Button variant="ghost" palette={p} block onPress={postpone}>{t('updates.offer.later')}</Button>
      </>}
    </>}>
    <ChangeList versions={changes} headed={changes.length > 1} palette={p} />
  </NoticeDialog>;
}
