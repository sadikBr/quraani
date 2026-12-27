import { View } from 'react-native';
import { router } from 'expo-router';
import { IconTile } from '@/components/ui';
import type { Riwayah } from '@/features/quran-reader/riwayat';
import { Copy, PlanCard } from '@/features/plans/components';
import { DetailAction } from '@/features/plans/plan-detail-components';
import { Row } from '@/components/craft/page';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { t } from '@/i18n';

/** On memorization and revision goals: recite what is memorized, in the goal's riwayah. */
const recite = (riwayah: Riwayah) => router.push({ pathname: '/practice/questions', params: { riwayah, scope: 'memorized' } });
export function PracticeGoalCard({ riwayah }: { riwayah: Riwayah }) {
  return <PlanCard>
    <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
      <IconTile name="practice" />
      <View style={{ flex: 1, minWidth: 0 }}><Copy title>{t('practice.goal.title')}</Copy><Copy muted>{t('practice.goal.description')}</Copy></View>
    </View>
    <DetailAction icon="practice" label={t('practice.goal.start')} onPress={() => recite(riwayah)} />
  </PlanCard>;
}
/** The same in one row, among a goal's others. */
export function PracticeGoalRow({ riwayah }: { riwayah: Riwayah }) {
  const { palette } = useReadingPreferences();
  return <Row icon="practice" palette={palette} role="link" title={t('practice.goal.start')} detail={t('practice.goal.description')} onPress={() => recite(riwayah)} />;
}
