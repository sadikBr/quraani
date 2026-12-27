import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { LeatherPanel } from '@/components/gilding/boards';
import { Medal } from '@/components/gilding/medallion';
import { Clasp } from '@/components/gilding/metal';
import { ReaderIcon, type ReaderIconName } from '@/features/quran-reader/components/ui/reader-chrome';
import { gild } from '@/features/quran-reader/gilding';
import type { ReaderPalette } from '@/features/quran-reader/theme';

/**
 * The adhkar of this part of the day in the gilding design: a medallion with a part a dhikr, each
 * gilded as it is said; in its window the collection's name and how far along it is, and at its
 * foot the clasp that opens it.
 */
export function AdhkarMedal({ icon, title, detail, action, shares, complete, label, onPress, palette: p }: {
  icon: ReaderIconName; title: string; detail: string; action: string; /** How much of each dhikr is said, 0 to 1. */ shares: readonly number[]; complete: boolean; label: string; onPress: () => void; palette: ReaderPalette;
}) {
  const { width: screen } = useWindowDimensions(), width = Math.min(screen - 20, 390), { foil, hide, hideMuted, enamel } = gild(p), small = width < 340;
  return <Pressable accessibilityRole="link" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => ({ alignItems: 'center', paddingTop: 6, paddingBottom: 26, opacity: pressed ? 0.94 : 1 })}>
    <Medal width={width} shares={shares} palette={p}>
      <ReaderIcon name={icon} color={foil} size={small ? 28 : 34} />
      <Text maxFontSizeMultiplier={1.15} numberOfLines={2} style={{ color: hide, fontSize: small ? 20 : 24, lineHeight: small ? 34 : 40, marginTop: 2, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{title}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        {complete && <ReaderIcon name="check" color={foil} size={18} />}
        <Text maxFontSizeMultiplier={1.15} style={{ color: complete ? foil : hideMuted, fontSize: 15.5, lineHeight: 24, textAlign: 'center' }}>{detail}</Text>
      </View>
    </Medal>
    <View style={[s.clasp, { marginTop: -width * 0.115 }]}>
      <Clasp enamel={enamel} />
      <Text style={{ color: '#FFFFFF', fontSize: 19, lineHeight: 30, fontWeight: '600' }}>{action}</Text>
    </View>
  </Pressable>;
}

/** The other collections and the misbaha, on a panel of leather. */
export function AdhkarPanel({ children, palette }: { children: ReactNode; palette: ReaderPalette }) {
  return <LeatherPanel palette={palette} style={{ gap: 4, paddingVertical: 16 }}>{children}</LeatherPanel>;
}

const s = StyleSheet.create({ clasp: { height: 56, minWidth: 214, paddingHorizontal: 44, alignItems: 'center', justifyContent: 'center' } });
