import { useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, FlatList, Platform, StyleSheet, View } from 'react-native';
import { Modal } from '@/components/app-modal';
import { KeyboardRoom } from '@/components/keyboard-room';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AnimatedSafeAreaView, GestureDetector, GestureHandlerRootView, useSwipeToClose } from '@/components/swipe-to-close';
import { ArabicText as Text } from '@/components/arabic-text';
import { pairs, SheetFoot, SheetHead, sheetShape, SurahPair } from '@/components/gilding/sheet';
import type { Quran } from '@/lib/quranpedia/types';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { readerElevation } from '@/features/quran-reader/design';
import { LibrarySearch } from '@/features/quran-reader/components/ui/library-chrome';
import { normalizeArabicSearch } from '@/features/quran-reader/utils/search';
import { formatNumber, t } from '@/i18n';

/**
 * Picks surahs to save for listening offline, two to a line: those already on the phone are gold
 * and cannot be picked again, and how many they are is said under the title.
 */
export function SurahDownloadSheet({ quran, available, saved, palette: p, onDownload, onClose }: {
  quran: Quran; available: number[]; saved: number[]; palette: ReaderPalette;
  onDownload: (surahs: number[]) => void; onClose: () => void;
}) {
  const [draft, setDraft] = useState<number[]>([]);
  const [query, setQuery] = useState('');
  const close = useRef<View>(null);
  const surahs = useMemo(() => quran.surahs.filter((s) => available.includes(s.number)), [quran, available]);
  const savedCount = available.filter((n) => saved.includes(n)).length;
  const filtered = useMemo(() => {
    const q = normalizeArabicSearch(query);
    return pairs(!q ? surahs : surahs.filter((s) => normalizeArabicSearch(s.name).includes(q) || String(s.number) === q || formatNumber(s.number) === query.trim()));
  }, [surahs, query]);
  const swipe = useSwipeToClose(onClose);
  return <Modal transparent visible animationType="slide" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}
    onShow={() => { if (Platform.OS === 'web') close.current?.focus(); else if (close.current) AccessibilityInfo.sendAccessibilityEvent(close.current, 'focus'); }}>
    <GestureHandlerRootView style={{ flex: 1 }}>
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: p.overlay }}>
      <KeyboardRoom style={styles.frame}>
        <GestureDetector gesture={swipe.gesture}><AnimatedSafeAreaView edges={['bottom']} accessibilityViewIsModal onLayout={swipe.onSheetLayout} onAccessibilityEscape={onClose}
          style={[sheetShape, styles.sheet, { backgroundColor: p.background }, readerElevation(4, p), swipe.sheetStyle]} {...(Platform.OS === 'web' ? { dir: 'rtl' } : {})}>
          <View onLayout={swipe.onHeaderLayout}>
            <SheetHead title={t('recitation.surahSheet.title')} palette={p} onClose={onClose} closeLabel={t('recitation.surahSheet.close')} closeRef={close}
              subtitle={!savedCount ? t('recitation.surahSheet.subtitle') : savedCount >= available.length ? t('recitation.settings.offline.complete') : t('recitation.settings.offline.saved', { count: savedCount })} />
            <View style={styles.search}><LibrarySearch palette={p} value={query} onChange={setQuery} label={t('recitation.surahSheet.searchLabel')} placeholder={t('recitation.surahSheet.searchPlaceholder')} /></View>
          </View>
          <GestureDetector gesture={swipe.scrollGesture}><FlatList {...swipe.scrollProps} data={filtered} keyExtractor={(line) => String(line[0].number)} extraData={draft}
            keyboardShouldPersistTaps="handled" initialNumToRender={12} windowSize={7} contentContainerStyle={styles.list}
            ListEmptyComponent={<Text style={{ color: p.mutedForeground, fontSize: 15, lineHeight: 24, textAlign: 'center', padding: 20 }}>{t('recitation.surahSheet.empty')}</Text>}
            renderItem={({ item }) => <SurahPair surahs={item} chosen={draft} kept={saved} keptLabel={t('recitation.surahSheet.onDevice')} palette={p}
              onToggle={(n) => setDraft((items) => items.includes(n) ? items.filter((x) => x !== n) : [...items, n])} />} /></GestureDetector>
          {draft.length > 0 && <SheetFoot palette={p} label={t('recitation.surahSheet.confirm', { count: draft.length })} onPress={() => onDownload([...draft].sort((a, b) => a - b))} />}
        </AnimatedSafeAreaView></GestureDetector>
      </KeyboardRoom>
    </SafeAreaView>
    </GestureHandlerRootView>
  </Modal>;
}

const styles = StyleSheet.create({
  frame: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  sheet: { height: '92%' },
  search: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 4 },
  list: { paddingHorizontal: 16, paddingBottom: 24 },
});
