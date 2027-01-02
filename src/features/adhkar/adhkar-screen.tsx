import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { Alert, Button, Progress, SwitchMark } from '@/components/ui';
import { type Motif } from '@/components/craft/art';
import { page, PageBar, Row, RowGroup } from '@/components/craft/page';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { readerShape } from '@/features/quran-reader/design';
import { ReaderIcon, type ReaderIconName } from '@/features/quran-reader/components/ui/reader-chrome';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { useEmbedded } from '@/components/embedded';
import { OnSurface } from '@/components/craft/surface';
import { TodayRow } from '@/features/quran-reader/components/home/gilded-home';
import { CollectionShamsa } from './gilded-adhkar';
import { PlanDateField } from '@/features/plans/plan-date-field';
import { formatSize } from '@/features/recitation/recitation-settings';
import { usePrayers, useNow } from '@/features/prayers/provider';
import { prayerWindow } from '@/features/prayers/times';
import { formatList, t } from '@/i18n';
import { AUDIO_BYTES, collections, COLLECTION_IDS, type CollectionId } from './content';
import { collectionProgress, type CollectionProgress, type ReminderKind } from './progress';
import { useAdhkar } from './provider';
import { AdhkarReminderError, remindersSupported, requestAdhkarReminders } from './notifications';
import { cancelAudioDownload, deleteAudio, downloadAudio, downloadsSupported, useAudioDownload } from './downloads';

/**
 * Each collection's pattern, as on the home screen's tile: the sun's rosette for the morning, the
 * crescent for the evening, arches for the prayer, ripples for sleep, the star for waking.
 */
export const collectionMotifs: Record<CollectionId, Motif> = { morning: 'rosette', evening: 'crescent', afterPrayer: 'arches', sleep: 'ripple', waking: 'khatam' };

/** The adhkar of this part of the day (as on the home screen): the morning's until Dhuhr, after the prayer until Asr, the evening's until Isha, then sleep. */
export function adhkarNow(prayer: string | undefined, hour: number): CollectionId {
  if (prayer) {
    if (prayer === 'fajr' || prayer === 'sunrise') return 'morning';
    if (prayer === 'dhuhr') return 'afterPrayer';
    if (prayer === 'asr' || prayer === 'maghrib') return 'evening';
    return 'sleep';
  }
  if (hour >= 4 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 15) return 'afterPrayer';
  if (hour >= 15 && hour < 20) return 'evening';
  return 'sleep';
}

function useAdhkarNow(): CollectionId {
  const { state } = usePrayers();
  const now = useNow(60_000);
  const current = state.location ? prayerWindow(state.location, now, state).current?.prayer : undefined;
  return adhkarNow(current, now.getHours());
}

const openCollection = (id: CollectionId) => router.push({ pathname: '/adhkar/[id]', params: { id } });

/** A collection's state today, said in a line and read out. */
function describe(id: CollectionId, progress: CollectionProgress) {
  const title = t(`adhkar.collections.${id}.title`);
  const status = progress.complete ? t('adhkar.completed') : progress.started ? t('adhkar.progress', { done: progress.done, total: progress.total })
    : t('adhkar.size', { count: collections[id].length });
  return {
    title, status,
    detail: progress.started || progress.complete ? status : `${t(`adhkar.collections.${id}.detail`)} · ${status}`,
    label: t('adhkar.openLabel', { title, state: progress.complete ? t('adhkar.completed') : progress.started ? status : t('adhkar.notStarted') }),
  };
}

/**
 * The daily adhkar: the collection of this part of the day as an arched door, the others as rows
 * (each a string of beads, one a dhikr, filled as they are said today), the misbaha, then the
 * reminders and the recordings, quietly.
 */
export function AdhkarScreen({ onScrolled }: { /** On the home screen: whether the medallion has gone under the head. */ onScrolled?: (scrolled: boolean) => void }) {
  const { palette: p } = useReadingPreferences();
  const { error } = useAdhkar();
  const embedded = useEmbedded();
  const now = useAdhkarNow();
  const Frame = embedded ? View : SafeAreaView;
  return <Frame style={{ flex: 1, backgroundColor: p.background }}>
    {!embedded && <PageBar flush title={t('adhkar.title')} palette={p} back={{ label: t('common.backToReading'), onPress: () => router.dismissTo('/') }} />}
    <ScrollView showsVerticalScrollIndicator={false} scrollEventThrottle={16} onScroll={(event) => onScrolled?.(event.nativeEvent.contentOffset.y > 3)} contentContainerStyle={[page.content, { paddingTop: 8, gap: 26 }]}>
      {error && <Alert variant="destructive" palette={p}>{t('adhkar.storageError')}</Alert>}
      <View style={{ marginHorizontal: -16 }}><FeaturedShamsa id={now} palette={p} /></View>
      <View style={{ gap: 4 }}>
        {COLLECTION_IDS.filter((id) => id !== now).map((id) => <CollectionLine key={id} id={id} palette={p} />)}
        <MisbahaLine palette={p} />
        <TodayRow title={t('duas.title')} detail={t('duas.link')} share={0} done={false} label={formatList([t('duas.title'), t('duas.link')])} onPress={() => router.push('/duas')} palette={p} />
        <TodayRow title={t('ruqya.title')} detail={t('ruqya.link')} share={0} done={false} label={formatList([t('ruqya.title'), t('ruqya.link')])} onPress={() => router.push('/ruqya')} palette={p} />
      </View>
      <OnSurface>
        <Reminders palette={p} />
        <OfflineAudio palette={p} />
      </OnSurface>
      <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 21, textAlign: 'center', paddingHorizontal: 12 }}>{t('adhkar.source')}</Text>
    </ScrollView>
  </Frame>;
}

/** The adhkar of this part of the day: their medallion, gilded as far as they are said, and its clasp. */
function FeaturedShamsa({ id, palette: p }: { id: CollectionId; palette: ReaderPalette }) {
  const { state, today } = useAdhkar();
  const progress = collectionProgress(state, id, today), { title, status, label } = describe(id, progress);
  return <CollectionShamsa title={title} detail={status} share={progress.done / Math.max(1, progress.total)} action={progress.complete ? undefined : progress.started ? t('adhkar.resume') : t('adhkar.begin')}
    label={label} onPress={() => openCollection(id)} palette={p} />;
}
/** Another collection, a line as on «اليوم»: its rosette gilded as far as it is said. */
function CollectionLine({ id, palette: p }: { id: CollectionId; palette: ReaderPalette }) {
  const { state, today } = useAdhkar();
  const progress = collectionProgress(state, id, today), { title, detail, label } = describe(id, progress);
  return <TodayRow title={title} detail={detail} share={progress.done / Math.max(1, progress.total)} done={progress.complete} action={progress.started && !progress.complete ? t('adhkar.resume') : undefined} label={label} onPress={() => openCollection(id)} palette={p} />;
}
function MisbahaLine({ palette: p }: { palette: ReaderPalette }) {
  const { state } = useAdhkar();
  const title = t('adhkar.misbaha.title'), detail = state.misbaha ? t('adhkar.misbaha.count', { count: state.misbaha }) : t('adhkar.misbaha.empty');
  return <TodayRow title={title} detail={detail} share={(state.misbaha % MISBAHA_ROUND) / MISBAHA_ROUND} done={false} label={t('adhkar.openLabel', { title, state: detail })} onPress={() => router.push('/misbaha')} palette={p} />;
}
/** The beads of a round of the misbaha. */
const MISBAHA_ROUND = 33;





/** The head of a quiet group: its icon, its name, what it does. */
function GroupHead({ title, detail, palette: p, children }: { icon: ReaderIconName; title: string; detail: string; palette: ReaderPalette; children?: ReactNode }) {
  // A group is headed as any part of a page is.
  return <View style={{ gap: 2, paddingBottom: 4 }}>
    <Text accessibilityRole="header" style={{ color: p.foreground, fontSize: 20, lineHeight: 34, fontFamily: 'ReaderNaskhBold' }}>{title}</Text>
    <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 22 }}>{detail}</Text>
    {children}
  </View>;
}

/** Said under a group's head when it can only be used in the phone app. */
function PhoneOnly({ text, palette: p }: { text: string; palette: ReaderPalette }) {
  return <View style={s.phoneOnly}>
    <ReaderIcon name="info" color={p.mutedForeground} size={13} />
    <Text style={{ flex: 1, color: p.mutedForeground, fontSize: 12, lineHeight: 18 }}>{text}</Text>
  </View>;
}

const clock = (hour: number, minute: number) => `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;

function Reminders({ palette: p }: { palette: ReaderPalette }) {
  const { state, setReminder, reminderError } = useAdhkar();
  const [message, setMessage] = useState('');
  const toggle = async (kind: ReminderKind, enabled: boolean) => {
    setMessage('');
    const current = state.reminders[kind];
    if (enabled) {
      try { await requestAdhkarReminders(); } catch (error) {
        setMessage(error instanceof AdhkarReminderError ? error.message : t('adhkar.reminders.unavailable'));
        return;
      }
    }
    setReminder(kind, { ...current, enabled });
  };
  return <View style={{ gap: 10 }}>
    <RowGroup palette={p}>
      <GroupHead key="head" icon="bell" title={t('adhkar.reminders.title')} detail={t('adhkar.reminders.description')} palette={p}>
        {!remindersSupported && <PhoneOnly text={t('adhkar.reminders.phoneOnly')} palette={p} />}
      </GroupHead>
      {remindersSupported && (['morning', 'evening'] as const).map((kind) => {
        const reminder = state.reminders[kind];
        return <View key={kind}>
          <Row role="switch"  title={t(`adhkar.reminders.${kind}`)} detail={reminder.enabled ? clock(reminder.hour, reminder.minute) : undefined}
            label={t(`adhkar.reminders.${kind}`)} selected={reminder.enabled} onPress={() => void toggle(kind, !reminder.enabled)}
            trailing={<SwitchMark checked={reminder.enabled} palette={p} />} palette={p} />
          {reminder.enabled && <View style={s.time}>
            <PlanDateField label={t('adhkar.reminders.time')} mode="time" value={clock(reminder.hour, reminder.minute)}
              onChange={(value) => { const [hour, minute] = value.split(':').map(Number); setReminder(kind, { ...reminder, hour, minute }); }} />
          </View>}
        </View>;
      })}
    </RowGroup>
    {!!message && <Alert variant="destructive" palette={p}>{message}</Alert>}
    {reminderError && <Alert variant="destructive" palette={p}>{t('adhkar.reminders.syncFailed')}</Alert>}
  </View>;
}

function OfflineAudio({ palette: p }: { palette: ReaderPalette }) {
  const download = useAudioDownload();
  const [confirming, setConfirming] = useState(false);
  const { active } = download;
  const complete = download.saved >= download.total;
  return <RowGroup palette={p}>
    <GroupHead key="head" icon="download" title={t('adhkar.audio.title')} detail={t('adhkar.audio.description')} palette={p}>
      {!downloadsSupported && <PhoneOnly text={t('adhkar.audio.phoneOnly')} palette={p} />}
    </GroupHead>
    {downloadsSupported && (active ? <View key="active" style={s.block}>
      <Text style={{ color: p.foreground, fontSize: 14, fontWeight: '500' }}>{t('adhkar.audio.progress', { done: Math.min(active.done + 1, active.total), total: active.total })}</Text>
      <Progress palette={p} label={t('adhkar.audio.title')} value={active.done / Math.max(1, active.total)} />
      <Text style={{ color: p.mutedForeground, fontSize: 13 }}>{t('adhkar.audio.keepOpen')}</Text>
      <Button variant="outline" palette={p} icon="close" onPress={cancelAudioDownload}>{t('adhkar.audio.cancel')}</Button>
    </View> : <View key="idle" style={s.block}>
      {download.saved > 0 && <View style={s.status}>
        <ReaderIcon name={complete ? 'done' : 'download'} color={p.ornament} size={16} />
        <Text style={{ flex: 1, color: p.foreground, fontSize: 14 }}>
          {complete ? t('adhkar.audio.saved', { size: formatSize(download.bytes) }) : t('adhkar.audio.partial', { done: download.saved, total: download.total, size: formatSize(download.bytes) })}
        </Text>
      </View>}
      {download.error && <Alert variant="destructive" palette={p}>{download.error === 'storage' ? t('adhkar.audio.storageError') : t('adhkar.audio.networkError')}</Alert>}
      {!complete && <Button palette={p} variant={'outline'} icon="download" block onPress={() => void downloadAudio()}>
        {download.saved > 0 ? t('adhkar.audio.resume') : t('adhkar.audio.download', { size: formatSize(AUDIO_BYTES) })}
      </Button>}
      {download.saved > 0 && (confirming ? <View style={[s.confirm, { borderColor: p.border }]}>
        <Text style={{ color: p.foreground, fontSize: 14 }}>{t('adhkar.audio.deleteConfirm')}</Text>
        <View style={s.confirmActions}>
          <Button variant="destructive" size="sm" palette={p} onPress={() => { deleteAudio(); setConfirming(false); }}>{t('recitation.settings.offline.confirmDelete')}</Button>
          <Button variant="ghost" size="sm" palette={p} onPress={() => setConfirming(false)}>{t('recitation.settings.offline.keep')}</Button>
        </View>
      </View> : <Button variant="ghost" palette={p} icon="trash" onPress={() => setConfirming(true)}>{t('adhkar.audio.delete')}</Button>)}
    </View>)}
  </RowGroup>;
}

const s = StyleSheet.create({
  pill: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 16, height: 34, borderRadius: readerShape.pill, borderWidth: 1 },
  done: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 34 },
  phoneOnly: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  time: { paddingBottom: 14 },
  block: { gap: 10, paddingVertical: 14 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  confirm: { gap: 10, padding: 14, borderWidth: StyleSheet.hairlineWidth, borderRadius: readerShape.lg },
  confirmActions: { flexDirection: 'row', gap: 8 },
});
