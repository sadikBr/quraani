import { View } from 'react-native';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { Row, RowGroup } from '@/components/craft/page';
import { Surface } from '@/components/craft/surface';
import { Line } from '@/components/gilding/lines';
import { IconSeal } from '@/components/gilding/sheet';
import { Button } from '@/components/ui';
import { clock, dayOf } from '@/features/account/devices-section';
import { useAccount } from '@/features/account/provider';
import { useActivity } from '@/features/activity/provider';
import { localDate } from '@/features/plans/dates';
import { shortDate } from '@/features/plans/presentation';
import { legible } from '@/features/quran-reader/colors';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { t } from '@/i18n';
import { backupSupported } from './folder';
import { decline, turnOn, useBackup } from './store';

/** «اليوم الساعة 21:07», or «28 دجنبر». */
export const savedWhen = (at: number) => dayOf(at) === localDate() ? t('backup.lastToday', { time: clock(at) }) : t('backup.last', { date: shortDate(dayOf(at)) });
/** Copies failing for this long are told of on the home screen: one try may only be bad luck. */
const PATIENCE_MS = 24 * 3600_000;
/** Days with something recorded before the copies are offered: there is then something to lose. */
const WORTH = 3;

/** The way to the copies, with how they stand. */
export function BackupRow() {
  const { palette: p } = useReadingPreferences();
  const { ready, folder, savedAt, failing } = useBackup();
  if (!backupSupported || !ready) return null;
  return <Line leading={<IconSeal icon="smartphone" on={!!folder && !failing} palette={p} />} role="link" last palette={p} title={t('backup.rowTitle')} tone={failing ? legible(p.warning, p.card) : undefined}
    detail={failing ? t(`backup.problems.${failing.issue}`) : folder ? savedAt ? savedWhen(savedAt) : t('backup.on') : t('backup.off')} onPress={() => router.push('/backup')} />;
}

/**
 * On the home screen: that the copies have stopped; or, once, their offer to someone without an
 * account who has a few days of progress. Turned down, it does not come back.
 */
export function BackupCard() {
  const { palette: p } = useReadingPreferences();
  const { ready, folder, failing, declined } = useBackup();
  const { user } = useAccount(), { streak, ready: activityReady } = useActivity();
  if (!backupSupported || !ready) return null;
  // eslint-disable-next-line react-hooks/purity -- told of when the screen is next drawn
  if (folder) return failing && Date.now() - failing.since > PATIENCE_MS ? <RowGroup palette={p}><Row icon="alert" tone={legible(p.warning, p.card)} palette={p} title={t('backup.stopped')} detail={t('backup.stoppedDetail')} onPress={() => router.push('/backup')} /></RowGroup> : null;
  if (declined || user !== null || !activityReady || streak.total < WORTH) return null;
  return <Surface palette={p} style={{ gap: 12 }}>
    <View style={{ gap: 2 }}>
      <Text accessibilityRole="header" style={{ color: p.foreground, fontSize: 19, lineHeight: 32, fontFamily: 'ReaderNaskhBold' }}>{t('backup.offer.title')}</Text>
      <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 22 }}>{t('backup.offer.detail')}</Text>
    </View>
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <Button palette={p} onPress={() => void turnOn()}>{t('backup.offer.accept')}</Button>
      <Button variant="ghost" palette={p} onPress={decline}>{t('backup.offer.decline')}</Button>
    </View>
  </Surface>;
}
