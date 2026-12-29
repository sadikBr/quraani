import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { page, PageBar } from '@/components/craft/page';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { t } from '@/i18n';
import { usePrayers } from './provider';
import { QiblaCompass } from './qibla-compass';

/** The qibla from the place of the prayer times, on a page of its own. */
export function QiblaScreen() {
  const { palette: p } = useReadingPreferences();
  const { state } = usePrayers();
  const back = () => { if (router.canGoBack()) router.back(); else router.replace('/prayers'); };
  return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar title={t('prayers.qibla.title')} palette={p} back={{ label: t('common.back'), onPress: back }} />
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[page.content, { flexGrow: 1, justifyContent: 'center', paddingTop: 10 }]}>
      {state.location && <QiblaCompass place={state.location} palette={p} />}
    </ScrollView>
  </SafeAreaView>;
}
