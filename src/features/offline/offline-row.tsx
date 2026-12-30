import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { Button, Progress } from '@/components/ui';
import { Volume, type VolumeKind } from '@/components/gilding/pieces';
import { IconSeal, sheetLine } from '@/components/gilding/sheet';
import { readerShape } from '@/features/quran-reader/design';
import { ReaderIcon, type ReaderIconName } from '@/features/quran-reader/components/ui/reader-icon';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { formatSize } from '@/features/recitation/recitation-settings';
import { formatList, t } from '@/i18n';
import type { OfflineItem } from './catalog';
import { deleteItem, downloadItems, forgetJob, isRenewed, pauseItem, useOffline } from './store';

/** An item's name as the app calls it. */
export function itemName(item: OfflineItem): string {
  switch (item.kind) {
    case 'mushaf': return t(`offline.mushaf.${item.mushaf}`);
    case 'service': return t(`reader.sciences.names.${item.service}`);
    default: return item.title;
  }
}
/** The covers of the printed mushafs (the first two as in the reading settings). */
const COVERS: Record<Extract<OfflineItem, { kind: 'mushaf' }>['mushaf'], VolumeKind> = { warsh: 'khatma', hafs: 'revision', tajweed: 'wird' };
/** What tells it from others: a book's author, a translation's language. */
const about = (item: OfflineItem) => item.kind === 'book' ? formatList([item.author, item.year ? t('reader.sciences.books.died', { year: item.year }) : ''].filter(Boolean))
  : item.kind === 'translation' ? item.language : '';

/**
 * Something to keep on the phone: its name, its size or how its download goes, and at the end what
 * can be done with it. A tap downloads it (or goes on with it, or brings its corrected copy); once
 * there, it can be removed, after a question.
 */
export function OfflineRow({ item, lined = false, palette: p }: { item: OfflineItem; /** One of a long list: a star at its head, and a hairline under it. */ lined?: boolean; palette: ReaderPalette }) {
  const { saved, jobs, renewed } = useOffline();
  const [asking, setAsking] = useState(false);
  const have = saved.get(item.id), job = jobs.find((entry) => entry.item.id === item.id), name = itemName(item);
  const newer = !job && isRenewed(item, have, renewed), running = job?.state === 'downloading' || job?.state === 'preparing';
  const percent = Math.floor((job?.share ?? 0) * 100);
  const line = job?.problem ? t(`offline.problems.${job.problem}`)
    : job ? job.state === 'waiting' ? t('offline.item.waiting') : t(`offline.item.${job.state}`, { percent })
      : newer ? t('offline.item.renewed') : have ? t('offline.item.saved', { size: formatSize(have.bytes) }) : formatSize(item.bytes);
  const start = () => downloadItems([item]);
  const press = job ? job.state === 'paused' ? start : undefined : !have || newer ? start : undefined;
  const label = job ? t('offline.item.resume', { name }) : newer ? t('offline.item.update', { name }) : t('offline.item.download', { name });
  const body = <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
    <Text style={{ color: p.foreground, fontSize: 18, lineHeight: 29, fontFamily: 'ReaderNaskhBold' }}>{name}</Text>
    {!!about(item) && <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 21 }}>{about(item)}</Text>}
    <Text accessibilityLiveRegion={job?.problem ? 'polite' : 'none'} style={{ color: job?.problem ? p.destructive : have || job ? p.ornament : p.mutedForeground, fontSize: 14, lineHeight: 21, fontWeight: have || job ? '600' : '400' }}>{line}</Text>
  </View>;
  return <View style={[s.item, lined && { borderBottomWidth: 1, borderColor: sheetLine(p) }]}>
    <View style={s.row}>
      {/* Gilded once it is on the phone. */}
      {(item.kind === 'mushaf') && <View style={{ marginEnd: 10 }}><Volume key={String(!!have)} kind={COVERS[item.mushaf]} width={46} value={have ? 1 : 0} palette={p} /></View>}
      {lined && <View style={{ marginEnd: 10 }}><IconSeal icon={item.kind === 'book' ? 'book' : item.kind === 'translation' ? 'translate' : 'layers'} on={!!have} size={42} palette={p} /></View>}
      {press ? <Pressable accessibilityRole="button" accessibilityLabel={formatList([label, about(item), line].filter(Boolean))} onPress={press} style={({ pressed }) => [s.main, { opacity: pressed ? 0.6 : 1 }]}>
        {body}
        <Mark name={newer ? 'sync' : job ? 'play' : 'download'} color={p.ornament} />
      </Pressable> : <View accessible style={s.main}>{body}{have && !job && <Mark name="done" color={p.ornament} />}</View>}
      {job && job.state !== 'paused' ? <Act icon="pause" label={t('offline.item.stop', { name })} palette={p} onPress={() => pauseItem(item.id)} />
        : (job || have) && !asking && <Act icon="trash" label={t('offline.item.remove', { name })} palette={p} onPress={() => have ? setAsking(true) : forgetJob(item.id)} />}
    </View>
    {running && <Progress value={job.share} label={name} palette={p} />}
    {asking && <View style={{ gap: 8 }}>
      <Text accessibilityLiveRegion="polite" style={{ color: p.foreground, fontSize: 14, lineHeight: 22 }}>{t('offline.item.removeQuestion', { name })}</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Button variant="destructive" size="sm" palette={p} onPress={() => { setAsking(false); deleteItem(item.id); }}>{t('offline.item.confirm')}</Button>
        <Button variant="ghost" size="sm" palette={p} onPress={() => setAsking(false)}>{t('offline.item.keep')}</Button>
      </View>
    </View>}
  </View>;
}

function Mark({ name, color }: { name: ReaderIconName; color: string }) { return <View style={s.mark}><ReaderIcon name={name} color={color} size={21} /></View>; }
function Act({ icon, label, palette: p, onPress }: { icon: ReaderIconName; label: string; palette: ReaderPalette; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={4} style={({ pressed }) => [s.act, { backgroundColor: pressed ? p.accent : 'transparent' }]}>
    <ReaderIcon name={icon} color={p.mutedForeground} size={19} />
  </Pressable>;
}

const s = StyleSheet.create({
  item: { paddingVertical: 10, gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  main: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48 },
  mark: { width: 40, alignItems: 'center' },
  act: { width: 44, height: 44, borderRadius: readerShape.control, alignItems: 'center', justifyContent: 'center' },
});
