import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { useBack } from '@/components/back';
import { BoardWords, ClaspButton, LeatherBoard } from '@/components/gilding/boards';
import { Line, Under, WordButton } from '@/components/gilding/lines';
import { IconSeal } from '@/components/gilding/sheet';
import { gild } from '@/features/quran-reader/gilding';
import { page, PageBar, Section } from '@/components/craft/page';
import { Alert, SwitchMark } from '@/components/ui';
import { crashReportsSupported, setCrashReports, useCrashReports } from '@/features/crash/reporter';
import { shortDate } from '@/features/plans/presentation';
import { localDate } from '@/features/plans/dates';
import { QuranniLogo } from '@/features/quran-reader/components/ui/quranni-logo';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import changelog from '@/i18n/locales/ar/changelog';
import { t } from '@/i18n';
import { ChangeHistory, ChangeList, versionText } from './changes';
import { DownloadProgress } from './download-progress';
import { useUpdates } from './provider';

/**
 * The app itself: its version, a newer one when there is one (what it brings, then the way to
 * download and install it), the crash reports, and what each version changed.
 */
export function UpdatesScreen() {
  const { palette: p } = useReadingPreferences();
  const { supported, version, update, changes, stage, progress, checking, checkedAt, problem, check, download, cancel, install } = useUpdates();
  const crashReports = useCrashReports();
  const back = useBack();
  const issue = problem === 'check' ? t('updates.checkFailed') : problem ? t(`updates.errors.${problem}`) : '';
  return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar back={back} title={t('updates.title')} palette={p} />
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={page.content}>
      <View style={{ gap: 12 }}>
        <LeatherBoard palette={p} action={!supported ? undefined : !update ? <ClaspButton palette={p} disabled={checking} label={checking ? t('updates.checking') : t('updates.check')} onPress={() => void check()} />
          : stage === 'idle' ? <ClaspButton palette={p} label={t('updates.download')} onPress={() => void download()} />
            : stage === 'ready' ? <ClaspButton palette={p} label={t('updates.install')} onPress={() => void install()} /> : undefined}>
          <QuranniLogo color={gild(p).foil} size={52} />
          <Text style={{ color: gild(p).hideMuted, fontSize: 14, lineHeight: 22, marginTop: 8 }}>{update ? t('updates.available') : t('updates.current')}</Text>
          <BoardWords palette={p} title={t('updates.version', { version: versionText(update?.version ?? version) })}
            detail={update ? `${t('updates.current')}: ${versionText(version)} · ${t('updates.size', { size: Math.max(1, Math.round(update.size / 1048576)) })}`
              : !supported ? t('updates.unsupported') : checkedAt ? `${t('updates.upToDate')} · ${t('updates.checkedAt', { date: shortDate(localDate(new Date(checkedAt))) })}` : t('updates.neverChecked')} />
        </LeatherBoard>
        {!!issue && <Alert variant="destructive" palette={p}>{issue}</Alert>}
        {update && stage === 'downloading' && <>
          <DownloadProgress progress={progress} palette={p} />
          <WordButton icon="close" palette={p} onPress={cancel}>{t('updates.cancel')}</WordButton>
        </>}
        {update && stage === 'ready' && <Under palette={p}>{t('updates.installHint')}</Under>}
      </View>
      {!!changes.length && <Section title={t('updates.whatYouGet')} palette={p}><ChangeList versions={changes} headed={changes.length > 1} palette={p} /></Section>}
      <View>
        {crashReportsSupported && <Line role="switch" leading={<IconSeal icon="alert" on={crashReports} palette={p} />} title={t('updates.crash.title')} detail={t('updates.crash.detail')} lines={4} checked={crashReports} end={<SwitchMark checked={crashReports} palette={p} />} onPress={() => setCrashReports(!crashReports)} palette={p} />}
        <Line leading={<IconSeal icon="book" palette={p} />} title={t('updates.credits')} last palette={p} onPress={() => router.push('/credits')} />
      </View>
      <Section title={t('updates.history')} palette={p}><ChangeHistory versions={changelog} palette={p} /></Section>
    </ScrollView>
  </SafeAreaView>;
}
