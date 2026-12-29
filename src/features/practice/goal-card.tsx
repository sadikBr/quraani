import { View } from 'react-native';
import { router } from 'expo-router';
import { Row } from '@/components/craft/page';
import { IconTile } from '@/components/ui';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import type { Riwayah } from '@/features/quran-reader/riwayat';
import { Copy, PlanCard } from '@/features/plans/components';
import { DetailAction } from '@/features/plans/plan-detail-components';
import { t } from '@/i18n';

/** On memorization and revision goals: recite what is memorized, in the goal's riwayah. */
export function PracticeGoalCard({ riwayah }: { riwayah: Riwayah }) {
  const { palette: p } = useReadingPreferences();
  const open = () => router.push({ pathname: '/practice/questions', params: { riwayah, scope: 'memorized' } });
  if (p.gilding) return <Row icon="practice" title={t('practice.goal.start')} detail={t('practice.goal.description')} role="link" palette={p} onPress={open} />;
  return <PlanCard>
    <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
      <IconTile name="practice" />
      <View style={{ flex: 1, minWidth: 0 }}><Copy title>{t('practice.goal.title')}</Copy><Copy muted>{t('practice.goal.description')}</Copy></View>
    </View>
    <DetailAction icon="practice" label={t('practice.goal.start')} onPress={open} />
  </PlanCard>;
}
