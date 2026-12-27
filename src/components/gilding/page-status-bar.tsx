import { StatusBar } from 'expo-status-bar';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';

/** For a page with no head of its own: in the gilding design the others' heads are leather, dark in every theme, and this one's top is the page itself. */
export function PageStatusBar() {
  const { dark } = useReadingPreferences();
  return <StatusBar style={dark ? 'light' : 'dark'} />;
}
