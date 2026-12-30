import { useState, type ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { ArabicText as Text } from '@/components/arabic-text';
import { SHAMSA, Shamsa } from '@/components/gilding/pieces';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { withAlpha } from '@/features/quran-reader/design';
import { gild } from '@/features/quran-reader/gilding';

/**
 * Whose account it is, in the medallion a mushaf bears on its first leaf with its owner's name: the
 * photo in its window or, without one, `children` (the name's first letter). All gold, or bare
 * leather while there is nobody (`empty`). `busy` veils the photo while a new one goes up.
 */
export function Portrait({ width, photo, cacheKey, empty = false, busy = false, label, palette: p, children }: {
  width: number; photo?: string; cacheKey?: string; empty?: boolean; busy?: boolean; label?: string; palette: ReaderPalette; children: ReactNode;
}) {
  // A link that no longer loads (offline, expired) shows the letter instead.
  const [failed, setFailed] = useState<string | undefined>(undefined);
  const shown = photo && failed !== photo ? photo : undefined, window = Math.round(SHAMSA.window * width / SHAMSA.size);
  return <View accessible={!!label} accessibilityRole={label ? 'image' : undefined} accessibilityLabel={label} style={{ marginBottom: (SHAMSA.foot - SHAMSA.size) * width / SHAMSA.size }}><Shamsa width={width} value={empty ? 0 : 1} palette={p}>
    {shown ? <Image source={{ uri: shown, cacheKey }} style={{ width: window, height: window, borderRadius: window / 2 }} contentFit="cover" transition={160} onError={() => setFailed(shown)} accessible={false} /> : children}
    {busy && <View style={[StyleSheet.absoluteFill, { borderRadius: window / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: withAlpha(p.background, 0.55) }]}><ActivityIndicator color={p.foreground} /></View>}
  </Shamsa></View>;
}
/** The first letter of the name, for a portrait without a photo. */
export function Initial({ children, width, palette: p }: { children: string; width: number; palette: ReaderPalette }) {
  return <Text style={{ color: gild(p).foil, fontSize: Math.round(width * 0.23), lineHeight: Math.round(width * 0.37), fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{children}</Text>;
}
export const usePortraitWidth = () => { const { width, height } = useWindowDimensions(); return Math.round(Math.min(300, width * 0.72, height * 0.33)); };

/** A person in a list: their photo in a small circle with a gold rim, or their name's first letter. */
export function PersonPhoto({ size = 36, photo, cacheKey, initial, palette: p }: {
  size?: number; photo?: string; cacheKey?: string; initial: string; palette: ReaderPalette;
}) {
  const [failed, setFailed] = useState<string | undefined>(undefined);
  const shown = photo && failed !== photo ? photo : undefined;
  return <View aria-hidden importantForAccessibility="no-hide-descendants" style={{
    width: size, height: size, borderRadius: size / 2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center',
    backgroundColor: withAlpha(p.ornament, 0.14), borderWidth: 1, borderColor: withAlpha(p.ornament, 0.5),
  }}>
    {shown ? <Image source={{ uri: shown, cacheKey }} style={{ width: size, height: size }} contentFit="cover" transition={120} onError={() => setFailed(shown)} accessible={false} />
      : <Text style={{ color: p.ornament, fontSize: Math.round(size * 0.44), lineHeight: Math.round(size * 0.72), fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{initial}</Text>}
  </View>;
}
