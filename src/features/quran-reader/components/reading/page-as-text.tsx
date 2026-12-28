import { router } from 'expo-router';
import { StyleSheet, View, type GestureResponderEvent } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { Button } from '@/components/ui';
import { offlineSupported } from '@/features/offline/library';
import { t } from '@/i18n';
import { readerShape, withAlpha } from '../../design';
import type { ReaderPalette } from '../../theme';

/** Its buttons are its own: a touch on them does not call the reader's tools. */
const keep = (event: GestureResponderEvent) => event.stopPropagation();

/** Above a page shown as text because its print could not be had: why, and how to have it. */
export function PageAsText({ palette: p, onRetry }: { palette: ReaderPalette; onRetry: () => void }) {
  return <View onTouchStart={keep} onTouchEnd={keep} style={[s.note, { backgroundColor: withAlpha(p.ornament, 0.08) }]}>
    <Text accessibilityLiveRegion="polite" style={{ color: p.foreground, fontSize: 14, lineHeight: 23, textAlign: 'center' }}>{t('reader.printed.asText')}</Text>
    <View style={s.actions}>
      {offlineSupported && <Button size="sm" variant="outline" icon="download" palette={p} onPress={() => router.push('/settings?tab=offline')}>{t('reader.printed.download')}</Button>}
      <Button size="sm" variant="ghost" palette={p} onPress={onRetry}>{t('common.retry')}</Button>
    </View>
  </View>;
}

const s = StyleSheet.create({
  note: { gap: 8, marginTop: 12, paddingHorizontal: 16, paddingVertical: 12, borderRadius: readerShape.card, alignItems: 'center' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
});
