import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { shadeOf } from './level';
import { useBrightness } from './store';

/** The shade over the whole app, last in its root: black, as clear as the rail says, and out of every touch's way. */
export function Shade() {
  const shade = shadeOf(useBrightness());
  return <View pointerEvents="none" aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[StyleSheet.absoluteFill, { zIndex: 9999, backgroundColor: '#000', opacity: shade }]} />;
}

/**
 * The same shade for what stands in a window of its own, over the app's (`app-modal.tsx`). It darkens
 * what is drawn there and nothing else: the page seen behind a sheet has its shade already.
 */
export function Shaded({ children }: { children: ReactNode }) {
  const shade = shadeOf(useBrightness());
  return <View style={{ flex: 1, filter: shade > 0 ? `brightness(${1 - shade})` : undefined }}>{children}</View>;
}
