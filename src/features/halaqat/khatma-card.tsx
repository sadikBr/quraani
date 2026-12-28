import { View } from 'react-native';
import { router } from 'expo-router';
import { Beads } from '@/components/craft/marks';
import { AddRow, Row, RowGroup, Section } from '@/components/craft/page';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { formatList, t } from '@/i18n';
import { freeCount, JUZS, readCount } from './khatma';
import { useHalaqaKhatma } from './use-khatma';

/**
 * The halaqa's khatma on its page: how far it is, and the way in. Without one, a supervisor is
 * invited to start it; a member sees nothing (nor does anyone while it can't be read).
 */
export function KhatmaCard({ halaqa }: { halaqa: string }) {
  const { palette: p } = useReadingPreferences();
  const { view } = useHalaqaKhatma(halaqa);
  if (!view || (!view.khatma && !view.supervisor)) return null;
  const { khatma } = view;
  const open = () => router.push({ pathname: '/halaqat/khatma', params: { halaqa } });
  const mine = khatma?.parts.filter((x) => x.mine && !x.done) ?? [];
  return <Section title={t('halaqat.khatma.title')} palette={p}>
    {khatma ? <RowGroup palette={p}>
      <View>
        <Row icon="book" palette={p} onPress={open} title={khatma.completedAt ? t('halaqat.khatma.completed') : mine.length ? formatList(mine.map((x) => t('halaqat.khatma.juz', { juz: x.juz }))) : t('halaqat.khatma.number', { number: khatma.number })}
          detail={khatma.completedAt ? t('halaqat.khatma.completedDetail') : formatList([t('halaqat.khatma.read', { done: readCount(khatma), total: JUZS }), t('halaqat.khatma.free', { count: freeCount(khatma) })])} />
        <View style={{ paddingHorizontal: 16, paddingBottom: 14 }}><Beads count={JUZS} max={JUZS} done={readCount(khatma)} size={6} palette={p} /></View>
      </View>
    </RowGroup> : <AddRow icon="book" title={t('halaqat.khatma.start')} detail={t('halaqat.khatma.noneSupervisor')} onPress={open} palette={p} />}
  </Section>;
}
