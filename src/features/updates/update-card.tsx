import { router } from 'expo-router';
import { Row, RowGroup } from '@/components/craft/page';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { t } from '@/i18n';
import { versionText } from './changes';
import { useUpdates } from './provider';

/** On the home screen, when there is a newer version: the way to what it brings. */
export function UpdateCard() {
  const { palette: p } = useReadingPreferences();
  const { update, stage } = useUpdates();
  if (!update) return null;
  return <RowGroup palette={p}><Row icon="download" palette={p} title={t('updates.card.title', { version: versionText(update.version) })} detail={stage === 'ready' ? t('updates.card.ready') : t('updates.card.detail')}
      hint={t('updates.card.open')} onPress={() => router.push('/updates')} /></RowGroup>;
}
