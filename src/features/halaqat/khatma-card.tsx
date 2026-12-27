import { Pressable, View } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { Medal } from '@/components/gilding/medallion';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-icon';
import { LineCount } from './gilded';
import { router } from 'expo-router';
import { Beads } from '@/components/craft/marks';
import { AddRow, Row, RowGroup, Section } from '@/components/craft/page';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { formatList, formatNumber, t } from '@/i18n';
import { freeCount, JUZS, readCount, sharesOf } from './khatma';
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
  if (p.gilding && khatma) {
    const read = readCount(khatma), title = khatma.completedAt ? t('halaqat.khatma.completed') : t('halaqat.khatma.title');
    const detail = khatma.completedAt ? t('halaqat.khatma.completedDetail') : t('halaqat.khatma.free', { count: freeCount(khatma) }), own = mine.length ? t('halaqat.khatma.yours', { list: formatList(mine.map((x) => t('halaqat.khatma.juz', { juz: x.juz }))) }) : '';
    return <Pressable accessibilityRole="button" accessibilityLabel={formatList([title, t('halaqat.khatma.read', { done: read, total: JUZS }), detail, ...(own ? [own] : [])])} onPress={open} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 16, opacity: pressed ? 0.7 : 1 })}>
      <Medal width={138} shares={sharesOf(khatma)} palette={p}><LineCount value={formatNumber(read)} /></Medal>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ color: p.foreground, fontSize: 22, lineHeight: 36, fontFamily: 'ReaderNaskhBold' }}>{title}</Text>
        <Text style={{ color: p.mutedForeground, fontSize: 14.5, lineHeight: 22 }}>{detail}</Text>
        {!!own && <Text style={{ color: p.ornament, fontSize: 14.5, lineHeight: 22, fontWeight: '600' }}>{own}</Text>}
      </View>
      <ReaderIcon name="chevron" color={p.ornament} size={18} />
    </Pressable>;
  }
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
