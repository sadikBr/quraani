import { useRef, type RefObject } from 'react';
import { AccessibilityInfo, Platform, ScrollView, View, useWindowDimensions } from 'react-native';
import { Modal } from '@/components/app-modal';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArabicText as Text } from '@/components/arabic-text';
import { Button } from '@/components/ui';
import { Rule } from '@/components/craft/marks';
import { OnWalnut } from '@/components/gilding/boards';
import { useGroundPalette } from '@/components/gilding/context';
import { Book, Walnut } from '@/components/gilding/pieces';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { t } from '@/i18n';

/**
 * A du'a to say on finishing the Quran, shown when a khatma is completed and from its page
 * afterwards. No one du'a is prescribed for it: the words say so, and offer one that is often said.
 */
export function KhatmDuaDialog({ onClose }: { onClose: () => void }) {
  const close = useRef<View>(null);
  const { width } = useWindowDimensions();
  return <Modal visible animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}
    onShow={() => { if (Platform.OS === 'web') close.current?.focus(); else if (close.current) AccessibilityInfo.sendAccessibilityEvent(close.current, 'focus'); }}>
    <OnWalnut><GildedKhatma width={Math.min(width, 440)} onClose={onClose} closeRef={close} /></OnWalnut>
  </Modal>;
}

/** The khatma finished: the mushaf gilded whole, on the walnut, and the du'a under it. */
function GildedKhatma({ width, onClose, closeRef }: { width: number; onClose: () => void; closeRef: RefObject<View | null> }) {
  const { palette } = useReadingPreferences();
  const p = useGroundPalette(palette);
  return <View style={{ flex: 1, backgroundColor: p.background }} {...(Platform.OS === 'web' ? { dir: 'rtl' } : {})}>
    <Walnut />
    <SafeAreaView style={{ flex: 1 }} accessibilityViewIsModal onAccessibilityEscape={onClose}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 24, paddingTop: 34, paddingBottom: 24, gap: 6 }}>
        <Text accessibilityRole="header" style={{ color: p.ornament, fontSize: 36, lineHeight: 60, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{t('khatma.dua.gilded')}</Text>
        <View style={{ alignItems: 'center', marginVertical: 8 }}><Book width={width * 0.8} palette={palette} /></View>
        <Text style={{ color: p.foreground, fontSize: 19, lineHeight: 34, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{t('khatma.dua.title')}</Text>
        <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 23, textAlign: 'center' }}>{t('khatma.dua.lead')}</Text>
        <Rule palette={{ ...p, gilding: true }} style={{ marginVertical: 8, marginHorizontal: 40 }} />
        <Text selectable style={{ color: p.foreground, fontSize: 19, lineHeight: 38, fontFamily: 'ReaderNaskh', textAlign: 'center' }}>{t('khatma.dua.text')}</Text>
      </ScrollView>
      <View style={{ alignItems: 'center', paddingTop: 10, paddingBottom: 14 }}><Button ref={closeRef} size="lg" palette={palette} onPress={onClose} style={{ minWidth: 240 }}>{t('khatma.dua.close')}</Button></View>
    </SafeAreaView>
  </View>;
}

