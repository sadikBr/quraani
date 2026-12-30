import { StyleSheet } from 'react-native';
import { readerShape } from '../../design';

export const settingsStyles = StyleSheet.create({
  block: { paddingVertical: 14, gap: 10 },
  value: { fontSize: 12, lineHeight: 20, fontWeight: '600', paddingHorizontal: 10, paddingVertical: 1, borderRadius: readerShape.pill, overflow: 'hidden', textAlign: 'center' },
});
