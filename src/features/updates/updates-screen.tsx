import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { useBack } from '@/components/back';
import { OpenPage } from '@/components/craft/surface';
import { BoardWords, ClaspButton, LeatherBoard } from '@/components/gilding/boards';
import { gild } from '@/features/quran-reader/gilding';
import { page, PageBar, Row, RowGroup, Section } from '@/components/craft/page';
import { Alert, Button } from '@/components/ui';
import { crashReportsSupported, setCrashReports, useCrashReports } from '@/features/crash/reporter';
import { SwitchRow } from '@/features/plans/components';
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
      <OpenPage palette={p}>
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
          <Button variant="ghost" palette={p} block onPress={cancel}>{t('updates.cancel')}</Button>
        </>}
        {update && stage === 'ready' && <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 21, textAlign: 'center' }}>{t('updates.installHint')}</Text>}
      </View>
      {!!changes.length && <Section title={t('updates.whatYouGet')} palette={p}><ChangeList versions={changes} headed={changes.length > 1} palette={p} /></Section>}
      <RowGroup palette={p}>
        {crashReportsSupported && <SwitchRow key="crash" icon="alert" label={t('updates.crash.title')} detail={t('updates.crash.detail')} checked={crashReports} onChange={setCrashReports} />}
        <Row key="credits" icon="book" title={t('updates.credits')} palette={p} onPress={() => router.push('/credits')} />
      </RowGroup>
      <Section title={t('updates.history')} palette={p}><ChangeHistory versions={changelog} palette={p} /></Section>
      </OpenPage>
    </ScrollView>
  </SafeAreaView>;
}
