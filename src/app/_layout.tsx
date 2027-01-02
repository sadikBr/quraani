import { BookmarksProvider } from '@/features/quran-reader/state/bookmarks-provider';
import { DarkTheme, DefaultTheme, LocaleProvider, router, Stack, ThemeProvider, usePathname, useRootNavigationState } from 'expo-router';
import Head from 'expo-router/head';
import { ReadingPreferencesProvider, useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { useEffect } from 'react';
import { I18nManager, Platform, Pressable, ScrollView, StyleSheet, Text, View, useColorScheme } from 'react-native';
import type { ErrorBoundaryProps } from 'expo-router';
import { installCrashReporter, noteScreen, reportError } from '@/features/crash/reporter';
import { useOnboarding } from '@/features/onboarding/store';
import { ReminderRenewalObserver } from '@/features/reminders/observer';
import { BackupObserver } from '@/features/backup/observer';
import { UpdatesProvider } from '@/features/updates/provider';
import { WhatsNew } from '@/features/updates/changes';
import { UpdateOffer } from '@/features/updates/offer';
import { PlansProvider, PlanNotificationObserver } from '@/features/plans/provider';
import { ActivityProvider } from '@/features/activity/provider';
import { WirdWidgetObserver } from '@/features/widgets/wird-widget';
import { AdhkarNotificationObserver, AdhkarProvider } from '@/features/adhkar/provider';
import { PracticeProvider } from '@/features/practice/provider';
import { HalaqaNotificationObserver, HalaqatProvider } from '@/features/halaqat/provider';
import { MemberRecordObserver } from '@/features/halaqat/member-record';
import { PrayerNotificationObserver, PrayersProvider } from '@/features/prayers/provider';
import { AlarmRingingObserver, AlarmsProvider } from '@/features/alarms/provider';
import { NotesProvider } from '@/features/notes/provider';
import { MutunProvider } from '@/features/mutun/provider';
import { TajweedNotificationObserver, TajweedProvider } from '@/features/tajweed/provider';
import { RamadanProvider } from '@/features/ramadan/provider';
import { FastingNotificationObserver, FastingProvider } from '@/features/fasting/provider';
import { ReadingPlacesProvider } from '@/features/quran-reader/state/reading-places-provider';
import { Shade } from '@/features/brightness/shade';
import { useBrightnessReady } from '@/features/brightness/store';
import { AccountProvider } from '@/features/account/provider';
import { darkHead } from '@/features/quran-reader/gilding';
import { readerThemes } from '@/features/quran-reader/theme';
import { readerShape } from '@/features/quran-reader/design';
import { localeInfo, t } from '@/i18n';

installCrashReporter();
SplashScreen.preventAutoHideAsync();

// Native builds also force RTL through the expo-localization config plugin.
// Expo Go applies these persisted preferences on the next full app launch.
if (Platform.OS !== 'web') {
  I18nManager.allowRTL(true);
  I18nManager.forceRTL(true);
}

export default function RootLayout() {
  const { fresh } = useOnboarding();
  return <>
    {Platform.OS === 'web' && <Head><title>{t('common.appName')}</title></Head>}
    {/* The data providers stay put when the riwayah changes (sync writes into their stores); the
        screens below the bookmarks start afresh with each riwayah. */}
    <AccountProvider><ReadingPreferencesProvider><PlansProvider><ActivityProvider><AdhkarProvider><PracticeProvider><HalaqatProvider><PrayersProvider><AlarmsProvider><UpdatesProvider fresh={fresh}><NotesProvider><RamadanProvider><FastingProvider><TajweedProvider><MutunProvider><ReadingPlacesProvider><BookmarksProvider>
      <RootNavigator />
    </BookmarksProvider></ReadingPlacesProvider></MutunProvider></TajweedProvider></FastingProvider></RamadanProvider></NotesProvider></UpdatesProvider></AlarmsProvider></PrayersProvider></HalaqatProvider></PracticeProvider></AdhkarProvider></ActivityProvider></PlansProvider></ReadingPreferencesProvider></AccountProvider>
  </>;
}

function RootNavigator() {
  const { dark, palette } = useReadingPreferences();
  const baseTheme = dark ? DarkTheme : DefaultTheme;
  const [fontsLoaded, fontError] = useFonts({
    ReaderNaskh: require('@/assets/fonts/NotoNaskhArabic-Regular.ttf'),
    ReaderNaskhSemibold: require('@/assets/fonts/NotoNaskhArabic-SemiBold.ttf'),
    ReaderNaskhBold: require('@/assets/fonts/NotoNaskhArabic-Bold.ttf'),
    // Interface text: IBM Plex Sans Arabic; standalone numbers: Geist (Universal UI).
    UiSans: require('@expo-google-fonts/ibm-plex-sans-arabic/400Regular/IBMPlexSansArabic_400Regular.ttf'),
    UiSansMedium: require('@expo-google-fonts/ibm-plex-sans-arabic/500Medium/IBMPlexSansArabic_500Medium.ttf'),
    UiSansSemiBold: require('@expo-google-fonts/ibm-plex-sans-arabic/600SemiBold/IBMPlexSansArabic_600SemiBold.ttf'),
    UiSansBold: require('@expo-google-fonts/ibm-plex-sans-arabic/700Bold/IBMPlexSansArabic_700Bold.ttf'),
    UiNumeric: require('@expo-google-fonts/geist/400Regular/Geist_400Regular.ttf'),
    UiNumericMedium: require('@expo-google-fonts/geist/500Medium/Geist_500Medium.ttf'),
    UiNumericSemiBold: require('@expo-google-fonts/geist/600SemiBold/Geist_600SemiBold.ttf'),
    UiNumericBold: require('@expo-google-fonts/geist/700Bold/Geist_700Bold.ttf'),
    // The gilding design: Amiri for names and titles, Markazi Text for the rest.
    Amiri: require('@expo-google-fonts/amiri/400Regular/Amiri_400Regular.ttf'),
    AmiriBold: require('@expo-google-fonts/amiri/700Bold/Amiri_700Bold.ttf'),
    Markazi: require('@expo-google-fonts/markazi-text/400Regular/MarkaziText_400Regular.ttf'),
    MarkaziMedium: require('@expo-google-fonts/markazi-text/500Medium/MarkaziText_500Medium.ttf'),
    MarkaziSemiBold: require('@expo-google-fonts/markazi-text/600SemiBold/MarkaziText_600SemiBold.ttf'),
    MarkaziBold: require('@expo-google-fonts/markazi-text/700Bold/MarkaziText_700Bold.ttf'),
  });
  if (!fontsLoaded && !fontError) return null;
  return (
    <LocaleProvider direction="rtl">
      <View style={{ flex: 1, ...Platform.select({ native: { direction: 'rtl' as const } }) }} {...(Platform.OS === 'web' ? { dir: 'rtl', lang: localeInfo().tag } : {})}>
        {/* The head of every page is leather, dark in nearly every theme. */}
        <StatusBar style={darkHead(palette, dark) ? 'light' : 'dark'} hidden={false} />
        <ThemeProvider value={{ ...baseTheme, colors: { ...baseTheme.colors, background: palette.background, card: palette.card, text: palette.foreground, border: palette.border, primary: palette.primary } }}>
          <Stack screenOptions={{ headerShown: false }} />
          <PlanNotificationObserver />
          <AdhkarNotificationObserver />
          <TajweedNotificationObserver />
          <FastingNotificationObserver />
          <HalaqaNotificationObserver />
          <MemberRecordObserver />
          <PrayerNotificationObserver />
          <AlarmRingingObserver />
          <WirdWidgetObserver />
          <ReminderRenewalObserver />
          <BackupObserver />
          <FirstScreen />
          <WhatsNew />
          <UpdateOffer />
        </ThemeProvider>
        <Shade />
      </View>
    </LocaleProvider>
  );
}

/**
 * Opens the welcome on the app's first run, in place of the mushaf (a link or a notification goes
 * where it leads), and takes the splash screen away once the right screen is under it.
 */
function FirstScreen() {
  const { fresh, needed } = useOnboarding();
  const path = usePathname();
  const ready = !!useRootNavigationState()?.key, lit = useBrightnessReady();
  const waiting = !lit || fresh === undefined || (needed && path === '/');
  useEffect(() => { noteScreen(path); }, [path]);
  useEffect(() => { if (ready && needed && path === '/') router.replace('/welcome'); }, [ready, needed, path]);
  useEffect(() => { if (!waiting) void SplashScreen.hideAsync(); }, [waiting]);
  return null;
}

/**
 * Last line of defence: in a release build an uncaught render error would
 * close the app. Show what happened and let the reader try again instead.
 * It renders outside every provider, so it uses only plain components and
 * the static light/dark palettes rather than the reader's preference.
 */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  const c = readerThemes[useColorScheme() === 'dark' ? 'dark' : 'light'];
  useEffect(() => { reportError(error, { fatal: true }); void SplashScreen.hideAsync(); }, [error]);
  return <ScrollView style={{ flex: 1, backgroundColor: c.background }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 28, gap: 14 }}>
    <Text accessibilityRole="header" style={{ color: c.foreground, fontSize: 24, fontWeight: '600', textAlign: 'center', writingDirection: 'rtl' }}>{t('app.error.title')}</Text>
    <Text style={{ color: c.mutedForeground, fontSize: 15, lineHeight: 26, textAlign: 'center', writingDirection: 'rtl' }}>{t('app.error.message')}</Text>
    <Text selectable style={{ color: c.mutedForeground, fontSize: 12, lineHeight: 20, padding: 12, borderRadius: readerShape.control, borderWidth: StyleSheet.hairlineWidth, borderColor: c.border, backgroundColor: c.card, textAlign: 'left', writingDirection: 'ltr', fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }) }}>{String(error?.message ?? error)}</Text>
    <Pressable accessibilityRole="button" onPress={retry} style={({ pressed }) => ({ alignSelf: 'stretch', minHeight: 48, paddingHorizontal: 28, borderRadius: readerShape.control, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primary, opacity: pressed ? 0.8 : 1 })}>
      <Text style={{ color: c.primaryForeground, fontSize: 15, fontWeight: "600" }}>{t('common.retry')}</Text>
    </Pressable>
  </ScrollView>;
}
