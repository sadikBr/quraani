import { isDarkColor, mixColor, withAlpha } from '@/features/quran-reader/design';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import type { Strength } from './strength';

/** A petal's colour: mastered, green; waiting for its revision, pale gold; a hesitation, amber; a mistake, rose. */
export function petalColor(strength: Strength, p: ReaderPalette) {
  switch (strength) {
    case 'strong': return mixColor(p.success, p.ornament, 0.18);
    case 'due': return mixColor(p.card, p.ornament, isDarkColor(p.background) ? 0.5 : 0.42);
    case 'shaky': return mixColor(p.warning, p.ornament, 0.25);
    case 'weak': return mixColor(mixColor(p.destructive, p.ornament, 0.2), p.card, 0.14);
    default: return withAlpha(p.ornament, 0.13);
  }
}
