import { Pressable, StyleSheet, View } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { Button } from '@/components/ui';
import { t } from '@/i18n';
import { readerElevation, readerShape, withAlpha } from '../../design';
import type { Place } from '../../state/reading-places';
import type { ReaderPalette } from '../../theme';
import { ReaderIcon } from '../ui/reader-chrome';

/** At the foot of the mushaf: another of the user's phones was read later, further on; go there, or stay. */
export function ElsewhereOffer({ place, surahName, bottom, palette: p, onGo, onDismiss }: {
  place: Place; surahName: string; bottom: number; palette: ReaderPalette; onGo: () => void; onDismiss: () => void;
}) {
  const where = t('reader.elsewhere.place', { surah: surahName, ayah: place.ayah });
  return <View pointerEvents="box-none" style={[s.frame, { bottom: bottom + 12 }]}>
    <View accessibilityLiveRegion="polite" style={[s.card, { backgroundColor: p.background, borderColor: withAlpha(p.ornament, 0.5) }, readerElevation(4, p)]}>
      <ReaderIcon name="smartphone" color={p.ornament} size={20} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ color: p.mutedForeground, fontSize: 12, lineHeight: 18 }}>{t('reader.elsewhere.title')}</Text>
        <Text numberOfLines={2} style={{ color: p.foreground, fontSize: 15, lineHeight: 24, fontWeight: '600' }}>{where}</Text>
      </View>
      <Button size="sm" palette={p} label={`${t('reader.elsewhere.go')}: ${where}`} onPress={onGo}>{t('reader.elsewhere.go')}</Button>
      <Pressable accessibilityRole="button" accessibilityLabel={t('reader.elsewhere.dismiss')} onPress={onDismiss} hitSlop={8} style={s.close}>
        <ReaderIcon name="close" color={p.mutedForeground} size={18} />
      </Pressable>
    </View>
  </View>;
}

const s = StyleSheet.create({
  frame: { position: 'absolute', left: 12, right: 12, alignItems: 'center', zIndex: 3 },
  card: { width: '100%', maxWidth: 520, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, paddingStart: 14, paddingEnd: 6, borderWidth: 1, borderRadius: readerShape.card },
  close: { width: 36, height: 40, alignItems: 'center', justifyContent: 'center' },
});
