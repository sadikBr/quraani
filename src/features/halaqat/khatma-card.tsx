import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { AddRow, Section } from '@/components/craft/page';
import { Cord } from '@/components/gilding/pieces';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-icon';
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
    {khatma ? <Pressable accessibilityRole="link" onPress={open} style={({ pressed }) => ({ gap: 10, opacity: pressed ? 0.6 : 1 })}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ color: p.foreground, fontSize: 19, lineHeight: 31, fontFamily: 'ReaderNaskhBold' }}>{khatma.completedAt ? t('halaqat.khatma.completed') : mine.length ? formatList(mine.map((x) => t('halaqat.khatma.juz', { juz: x.juz }))) : t('halaqat.khatma.number', { number: khatma.number })}</Text>
          <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 21 }}>{khatma.completedAt ? t('halaqat.khatma.completedDetail') : formatList([t('halaqat.khatma.read', { done: readCount(khatma), total: JUZS }), t('halaqat.khatma.free', { count: freeCount(khatma) })])}</Text>
        </View>
        <ReaderIcon name="chevron" color={p.mutedForeground} size={16} />
      </View>
      <Cord value={readCount(khatma) / JUZS} palette={p} />
    </Pressable> : <AddRow icon="book" title={t('halaqat.khatma.start')} detail={t('halaqat.khatma.noneSupervisor')} onPress={open} palette={p} />}
  </Section>;
}
