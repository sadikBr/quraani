import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { page, PageBar, Section } from '@/components/craft/page';
import { LeatherBand } from '@/components/gilding/boards';
import { Line } from '@/components/gilding/lines';
import { IconSeal } from '@/components/gilding/sheet';
import { gild } from '@/features/quran-reader/gilding';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { formatList, t } from '@/i18n';
import { WHO_IDS, whoIcons } from './ruqya';

const NOTES = ['faith', 'words', 'doctor', 'envy', 'baqara'] as const;

/** «الرقية الشرعية»: who it is read over, then what to know before it. */
export function RuqyaScreen() {
  const { palette: p } = useReadingPreferences();
  return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar open title={t('ruqya.title')} palette={p} back={{ label: t('common.back'), onPress: () => router.canGoBack() ? router.back() : router.replace('/adhkar') }} />
    <LeatherBand palette={p} style={{ paddingTop: 0 }}><Text style={{ color: gild(p).hideMuted, fontSize: 16, lineHeight: 27 }}>{t('ruqya.intro')}</Text></LeatherBand>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[page.content, { paddingTop: 16 }]}>
      <Section title={t('ruqya.who')} palette={p} style={{ gap: 0 }}>
        {WHO_IDS.map((who, i) => <Line key={who} role="link" leading={<IconSeal icon={whoIcons[who]} palette={p} />} title={t(`ruqya.for.${who}.title`)} detail={t(`ruqya.for.${who}.detail`)} label={formatList([t(`ruqya.for.${who}.title`), t(`ruqya.for.${who}.detail`)])}
          last={i === WHO_IDS.length - 1} onPress={() => router.push({ pathname: '/ruqya/[who]', params: { who } })} palette={p} />)}
      </Section>
      <Section title={t('ruqya.before')} palette={p} style={{ gap: 12 }}>
        {NOTES.map((note) => <View key={note} style={{ flexDirection: 'row', gap: 12 }}>
          <View aria-hidden style={{ width: 9, height: 9, marginTop: 11, backgroundColor: p.ornament, transform: [{ rotate: '45deg' }] }} />
          <Text style={{ flex: 1, color: p.foreground, fontSize: 16.5, lineHeight: 29 }}>{t(`ruqya.notes.${note}`)}</Text>
        </View>)}
      </Section>
    </ScrollView>
  </SafeAreaView>;
}
