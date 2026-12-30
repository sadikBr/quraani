import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { page, PageBar } from '@/components/craft/page';
import { LeatherBand } from '@/components/gilding/boards';
import { sheetLine } from '@/components/gilding/sheet';
import { gild } from '@/features/quran-reader/gilding';
import { QuranniLogo } from '@/features/quran-reader/components/ui/quranni-logo';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { t } from '@/i18n';
import { CREDIT_SECTIONS } from './credits';

type SectionId = typeof CREDIT_SECTIONS[number]['id'];
type ItemId = typeof CREDIT_SECTIONS[number]['items'][number]['id'];

/**
 * «المصادر والتراخيص», set as the colophon on the last page of a manuscript: the thanks
 * on the leather, then each part's works one after another with their sources and licences, and at
 * the end the app's seal.
 */
export function CreditsScreen() {
  const { palette: p } = useReadingPreferences();
  return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar open back={{ label: t('common.back'), onPress: () => { if (router.canGoBack()) router.back(); else router.replace('/settings'); } }} title={t('credits.title')} palette={p} />
    <LeatherBand palette={p} style={{ paddingTop: 0 }}><Text style={{ color: gild(p).hide, fontSize: 17, lineHeight: 31, fontFamily: 'ReaderNaskhSemibold', textAlign: 'center' }}>{t('credits.subtitle')}</Text></LeatherBand>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[page.content, { gap: 26, paddingTop: 20 }]}>
      {CREDIT_SECTIONS.map((section) => <View key={section.id}>
        <Text accessibilityRole="header" style={{ color: p.ornament, fontSize: 22, lineHeight: 37, fontFamily: 'ReaderNaskhBold' }}>{t(`credits.sections.${section.id as SectionId}`)}</Text>
        {section.items.map((item, i) => {
          const title = t(`credits.items.${item.id as ItemId}.title`);
          return <View key={item.id} style={[s.item, { borderColor: sheetLine(p), borderBottomWidth: i === section.items.length - 1 ? 0 : 1 }]}>
            <Text style={{ color: p.foreground, fontSize: 18, lineHeight: 30, fontFamily: 'ReaderNaskhBold' }}>{title}</Text>
            {/* The work's own title and author, as published. */}
            <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 21, writingDirection: 'ltr' }}>{item.work}</Text>
            <Text style={{ color: p.foreground, fontSize: 14.5, lineHeight: 23 }}>{t(`credits.items.${item.id as ItemId}.detail`)}</Text>
            <View style={s.links}>
              <CreditLink label={t('credits.sourceLabel', { title })} url={item.source} palette={p}>{t('credits.source')}</CreditLink>
              {'licenceUrl' in item && <CreditLink label={t('credits.licenceLabel', { licence: item.licence })} url={item.licenceUrl} palette={p}>{item.licence}</CreditLink>}
              {'terms' in item && <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 21 }}>{t(`credits.terms.${item.terms}`)}</Text>}
            </View>
          </View>;
        })}
      </View>)}
      {/* The seal at the end of the book. */}
      <View style={s.seal}>
        <QuranniLogo color={p.ornament} size={40} />
        <Text style={{ color: p.foreground, fontSize: 20, lineHeight: 34, fontFamily: 'ReaderNaskhBold' }}>{t('common.appName')}</Text>
      </View>
    </ScrollView>
  </SafeAreaView>;
}

/** An external link, underlined so it reads as one. */
function CreditLink({ label, url, palette: p, children }: { label: string; url: string; palette: ReaderPalette; children: string }) {
  return <Pressable accessibilityRole="link" accessibilityLabel={label} hitSlop={6} onPress={() => void Linking.openURL(url)} style={({ pressed }) => [s.link, pressed && { opacity: 0.6 }]}>
    <Text style={{ color: p.ornament, fontSize: 14.5, lineHeight: 23, fontWeight: '600', textDecorationLine: 'underline' }}>{children}</Text>
  </Pressable>;
}

const s = StyleSheet.create({
  item: { paddingTop: 10, paddingBottom: 8, gap: 2 },
  links: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 20, rowGap: 0 },
  link: { minHeight: 32, justifyContent: 'center' },
  seal: { alignItems: 'center', gap: 10, paddingTop: 6 },
});
