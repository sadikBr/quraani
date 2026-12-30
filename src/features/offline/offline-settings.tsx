import { useEffect, useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { Row, RowGroup, Section } from '@/components/craft/page';
import { Surface } from '@/components/craft/surface';
import { Button } from '@/components/ui';
import { ClaspLabel, LeatherBoard } from '@/components/gilding/boards';
import { gild } from '@/features/quran-reader/gilding';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { BackupRow } from '@/features/backup/backup-row';
import { formatSize } from '@/features/recitation/recitation-settings';
import { useKeepAwakeWhileShown } from '@/hooks/use-keep-awake-while-shown';
import { t } from '@/i18n';
import { essentials, FIRST_TAFSIR, MUSHAFS, type OfflineItem } from './catalog';
import { offlineSupported } from './library';
import { OfflineRow } from './offline-row';
import { downloadItems, loadList, useOffline } from './store';

/** Known before the source's list was read, so that the first button is there at once. */
const FALLBACK: readonly OfflineItem[] = [
  { id: FIRST_TAFSIR, kind: 'book', service: 'tafsir', book: 2012, title: 'التفسير الميسر', author: 'مجمع الملك فهد لطباعة المصحف الشريف', year: null, fundamental: true, bytes: 630_000 }, // eslint-disable-line no-restricted-syntax -- a book's title
  { id: 'service-meanings', kind: 'service', service: 'meanings', bytes: 750_000 },
];

export const LISTS = ['tafsir', 'sciences', 'translations'] as const;
export type ListId = typeof LISTS[number];
/** The list an item is chosen from (the mushafs are on the settings page itself). */
export const listOf = (item: OfflineItem): ListId | null => item.kind === 'translation' ? 'translations' : item.kind === 'service' ? 'sciences'
  : item.kind === 'book' ? item.service === 'tafsir' ? 'tafsir' : 'sciences' : null;

/**
 * The settings' «دون اتصال» tab: what reading needs first, in one button; what is coming; the
 * printed mushafs; the ways to the tafsirs, the sciences and the translations; the recordings,
 * which have their own pages; and the space it all takes.
 */
export function OfflineSettings() {
  const { palette: p, preferences: { riwayah } } = useReadingPreferences();
  const { saved, jobs, items } = useOffline();
  useEffect(() => { void loadList(); }, []);
  useKeepAwakeWhileShown('offline-settings', jobs.some((job) => job.state !== 'paused'));
  const first = useMemo(() => essentials(riwayah).flatMap((id) => items.find((item) => item.id === id) ?? FALLBACK.find((item) => item.id === id) ?? []), [riwayah, items]);
  if (!offlineSupported) return <Surface palette={p}><Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 22 }}>{t('offline.phoneOnly')}</Text></Surface>;
  const missing = first.filter((item) => !saved.has(item.id) && !jobs.some((job) => job.item.id === item.id));
  const mushafs = [...MUSHAFS].sort((a, b) => Number(b.mushaf === riwayah) - Number(a.mushaf === riwayah));
  // A mushaf on its way shows it in its own row.
  const coming = jobs.filter((job) => job.item.kind !== 'mushaf');
  const used = [...saved.values()].reduce((sum, value) => sum + value.bytes, 0);
  const count = (list: ListId) => [...saved.values()].filter((value) => listOf(value.item) === list).length;
  const way = (list: ListId, icon: 'book' | 'layers' | 'translate') => <Row key={list} icon={icon} role="link" palette={p} title={t(`offline.more.${list}`)}
    detail={count(list) ? t('offline.more.onPhone', { count: count(list) }) : t(`offline.more.${list}Detail`)} onPress={() => router.push({ pathname: '/offline', params: { list } })} />;
  return <>
    {missing.length > 0 && p.gilding && <LeatherBoard palette={p} action={<Pressable accessibilityRole="button" onPress={() => downloadItems(missing)} style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}>
      <ClaspLabel palette={p}>{t('offline.essentials.action', { size: formatSize(missing.reduce((sum, item) => sum + item.bytes, 0)) })}</ClaspLabel>
    </Pressable>}>
      <Text accessibilityRole="header" style={{ color: gild(p).foil, fontSize: 24, lineHeight: 40, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{t('offline.essentials.title')}</Text>
      <Text style={{ color: gild(p).hideMuted, fontSize: 14, lineHeight: 23, textAlign: 'center' }}>{t('offline.essentials.detail', { riwayah: t(`common.riwayah.${riwayah}.name`) })}</Text>
    </LeatherBoard>}
    {missing.length > 0 && !p.gilding && <Surface palette={p} style={{ gap: 12 }}>
      <View style={{ gap: 2 }}>
        <Text accessibilityRole="header" style={{ color: p.foreground, fontSize: 19, lineHeight: 32, fontFamily: 'ReaderNaskhBold' }}>{t('offline.essentials.title')}</Text>
        <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 22 }}>{t('offline.essentials.detail', { riwayah: t(`common.riwayah.${riwayah}.name`) })}</Text>
      </View>
      <Button size="lg" icon="download" palette={p} block onPress={() => downloadItems(missing)}>{t('offline.essentials.action', { size: formatSize(missing.reduce((sum, item) => sum + item.bytes, 0)) })}</Button>
    </Surface>}
    {coming.length > 0 && <Section title={t('offline.coming.title')} palette={p}><RowGroup palette={p}>{coming.map(({ item }) => <OfflineRow key={item.id} item={item} palette={p} />)}</RowGroup></Section>}
    {jobs.length > 0 && <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 21, marginTop: -14 }}>{t('offline.coming.keepOpen')}</Text>}
    <Section title={t('offline.mushaf.title')} palette={p}><RowGroup palette={p}>{mushafs.map((item) => <OfflineRow key={item.id} item={item} palette={p} />)}</RowGroup></Section>
    <Section title={t('offline.more.title')} palette={p}><RowGroup palette={p}>{way('tafsir', 'book')}{way('sciences', 'layers')}{way('translations', 'translate')}</RowGroup></Section>
    <Section title={t('offline.audio.title')} palette={p}><RowGroup palette={p}>
      <Row icon="headphones" role="link" palette={p} title={t('offline.audio.recitation')} detail={t('offline.audio.recitationDetail')} onPress={() => router.push('/settings?tab=recitation')} />
      <Row icon="beads" role="link" palette={p} title={t('offline.audio.adhkar')} detail={t('offline.audio.adhkarDetail')} onPress={() => router.push('/adhkar')} />
    </RowGroup></Section>
    <Section title={t('backup.title')} palette={p}><BackupRow /></Section>
    {used > 0 && <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 21, textAlign: 'center' }}>{t('offline.used', { size: formatSize(used) })}</Text>}
  </>;
}
