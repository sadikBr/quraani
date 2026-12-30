import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { Rail } from '@/components/gilding/pieces';
import type { ReaderPalette } from '../../theme';

/** The seven sizes in the gilding design: the letter small at one end and large at the other, between them a wire of gold with its stone at the size chosen. `children`, the control itself, lies over it unseen. */
export function SizeRail({ step, palette: p, children }: { step: number; palette: ReaderPalette; children: ReactNode }) {
  // eslint-disable-next-line no-restricted-syntax -- a letter shown for its size, not interface text
  const letter = (fontSize: number) => <Text aria-hidden accessibilityElementsHidden importantForAccessibility="no" style={{ color: p.mutedForeground, fontSize, lineHeight: 44, fontFamily: 'ReaderNaskhBold' }}>ع</Text>;
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
    {letter(14)}
    <View style={{ flex: 1, height: 44, justifyContent: 'center' }}>
      <Rail value={step / 6} stops={7} palette={p} />
      <View style={[StyleSheet.absoluteFill, { justifyContent: 'center' }]}>{children}</View>
    </View>
    {letter(27)}
  </View>;
}
