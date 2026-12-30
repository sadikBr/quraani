import { router } from 'expo-router';
import { Row } from '@/components/craft/page';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import type { Riwayah } from '@/features/quran-reader/riwayat';
import { t } from '@/i18n';

/** On memorization and revision goals: recite what is memorized, in the goal's riwayah. */
export function PracticeGoalCard({ riwayah }: { riwayah: Riwayah }) {
  const { palette: p } = useReadingPreferences();
  const open = () => router.push({ pathname: '/practice/questions', params: { riwayah, scope: 'memorized' } });
  return <Row icon="practice" title={t('practice.goal.start')} detail={t('practice.goal.description')} role="link" palette={p} onPress={open} />;
}
