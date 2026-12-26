import { memo } from 'react';
import Svg, { Circle, Path } from 'react-native-svg';
import { petal, petalAngle } from '@/features/memorization-map/flower';
import { mixColor, withAlpha } from '@/features/quran-reader/design';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import type { AyahState } from './results';

/** Petals at most: a longer recitation has several ayahs to each. */
const MOST = 24, LEAST = 5;

/** The recitation as a flower that opens a petal with each ayah: green when it went without a stop, gold when with one. */
export const SessionFlower = memo(function SessionFlower({ states, size, palette: p, complete }: { states: readonly AyahState[]; size: number; palette: ReaderPalette; complete: boolean }) {
  const n = Math.max(LEAST, Math.min(MOST, states.length)), c = size / 2, heart = size * 0.17;
  return <Svg width={size} height={size} aria-hidden>
    {Array.from({ length: n }, (_, i) => {
      // Fewer ayahs than petals: an ayah opens more than one.
      const from = Math.floor(i * states.length / n), to = Math.max(from + 1, Math.floor((i + 1) * states.length / n));
      const mine = states.slice(from, to), open = mine.every((x) => x !== 'open');
      const color = !open ? withAlpha(p.ornament, 0.16) : mine.includes('helped') ? mixColor(p.warning, p.ornament, 0.4) : mixColor(p.success, p.ornament, 0.18);
      return <Path key={i} d={petal(c, heart * 0.8, c * (open ? 0.96 : 0.6), petalAngle(i, n), n)} fill={color} stroke={p.background} strokeWidth={0.8} />;
    })}
    <Circle cx={c} cy={c} r={heart} fill={complete ? p.ornament : p.card} stroke={withAlpha(p.ornament, 0.75)} strokeWidth={1.2} />
  </Svg>;
});
