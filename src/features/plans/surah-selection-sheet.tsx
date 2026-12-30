import { useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, FlatList, KeyboardAvoidingView, Modal, Platform, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AnimatedSafeAreaView, GestureDetector, GestureHandlerRootView, useSwipeToClose } from '@/components/swipe-to-close';
import { ArabicText as Text } from '@/components/arabic-text';
import { pairs, SheetFoot, SheetHead, sheetShape, SurahPair } from '@/components/gilding/sheet';
import { useReadingPreferences } from '../quran-reader/state/reading-preferences-provider';
import { LibrarySearch } from '../quran-reader/components/ui/library-chrome';
import { startChoices, filterStartChoices } from './start-point';
import type { PlanIndex } from './engine';
import { t } from '@/i18n';

/** Choosing the surahs of a recurring reading: two to a line, each one's star turning to gold. */
export function SurahSelectionSheet({ index, selected, onSave, onClose }: { index: PlanIndex; selected: number[]; onSave: (surahs: number[]) => void; onClose: () => void }) {
  const { palette: p } = useReadingPreferences();
  const [draft, setDraft] = useState(selected), [query, setQuery] = useState('');
  const close = useRef<View>(null);
  const choices = useMemo(() => startChoices(index, 'surah'), [index]);
  const filtered = useMemo(() => pairs(filterStartChoices(choices, index, query).map(({ number }) => ({ number, name: index.surahNames[number] }))), [choices, index, query]);
  const swipe = useSwipeToClose(onClose);
  return <Modal transparent visible animationType="slide" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}
    onShow={() => { if (Platform.OS === 'web') close.current?.focus(); else if (close.current) AccessibilityInfo.sendAccessibilityEvent(close.current, 'focus'); }}>
    <GestureHandlerRootView style={{ flex: 1 }}>
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: p.overlay }}>
      <KeyboardAvoidingView style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end' }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <GestureDetector gesture={swipe.gesture}><AnimatedSafeAreaView edges={['bottom']} accessibilityViewIsModal onLayout={swipe.onSheetLayout} onAccessibilityEscape={onClose} style={[sheetShape, s.sheet, { backgroundColor: p.background }, swipe.sheetStyle]} {...(Platform.OS === 'web' ? { dir: 'rtl' } : {})}>
          <View onLayout={swipe.onHeaderLayout}>
            <SheetHead title={t('plans.surahSheet.title')} subtitle={t('plans.surahSheet.subtitle')} palette={p} onClose={onClose} closeLabel={t('plans.surahSheet.close')} closeRef={close} />
            <View style={s.search}><LibrarySearch palette={p} value={query} onChange={setQuery} label={t('plans.surahSheet.searchLabel')} placeholder={t('plans.surahSheet.searchPlaceholder')} /></View>
          </View>
          <GestureDetector gesture={swipe.scrollGesture}><FlatList {...swipe.scrollProps} data={filtered} keyExtractor={(line) => String(line[0].number)} extraData={draft} keyboardShouldPersistTaps="handled" initialNumToRender={12} windowSize={5} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 16 }}
            ListEmptyComponent={<Text style={{ color: p.mutedForeground, fontSize: 15, textAlign: 'center', padding: 20 }}>{t('plans.surahSheet.empty')}</Text>}
            renderItem={({ item }) => <SurahPair surahs={item} chosen={draft} palette={p} onToggle={(n) => setDraft((items) => items.includes(n) ? items.filter((x) => x !== n) : [...items, n])} />} /></GestureDetector>
          {draft.length > 0 && <SheetFoot palette={p} label={t('plans.surahSheet.confirm', { count: draft.length })} onPress={() => onSave([...draft].sort((a, b) => a - b))} />}
        </AnimatedSafeAreaView></GestureDetector>
      </KeyboardAvoidingView>
    </SafeAreaView>
    </GestureHandlerRootView>
  </Modal>;
}

const s = StyleSheet.create({
  sheet: { height: '92%' },
  search: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 4 },
});
