import { View } from 'react-native';
import { router } from 'expo-router';
import { Row } from '@/components/craft/page';
import { readerShape, withAlpha } from '@/features/quran-reader/design';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { t } from '@/i18n';
import { versionText } from './changes';
import { useUpdates } from './provider';

/** On the home screen, when there is a newer version: the way to what it brings. */
export function UpdateCard() {
  const { palette: p } = useReadingPreferences();
  const { update, stage } = useUpdates();
  if (!update) return null;
  return <View style={{ borderWidth: 1, borderColor: withAlpha(p.ornament, 0.55), borderRadius: readerShape.card, backgroundColor: withAlpha(p.ornament, 0.07), overflow: 'hidden' }}>
    <Row icon="download" palette={p} title={t('updates.card.title', { version: versionText(update.version) })} detail={stage === 'ready' ? t('updates.card.ready') : t('updates.card.detail')}
      hint={t('updates.card.open')} onPress={() => router.push('/updates')} />
  </View>;
}
