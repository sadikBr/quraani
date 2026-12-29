import Svg, { G, Rect } from 'react-native-svg';
import { View } from 'react-native';
import { gild, METALS } from '@/features/quran-reader/gilding';
import type { ReaderPalette } from '@/features/quran-reader/theme';

/** The chest of thirty volumes, small: each gilded from the right as far as its share. */
export function ChestMark({ values, width = 82, palette: p }: { values: readonly number[]; width?: number; palette: ReaderPalette }) {
  const { leather, metal } = gild(p), { flat, edge } = METALS[metal], frame = 6, gap = 2, cell = (width - frame * 2 - gap * 4) / 5, height = frame * 2 + cell * 6 + gap * 5;
  return <View aria-hidden style={{ width, height, direction: 'ltr' }}><Svg width={width} height={height}>
    <Rect x={0.5} y={0.5} width={width - 1} height={height - 1} rx={3} fill="#3B2414" stroke="#C99C47" strokeWidth={1} />
    <Rect x={3} y={3} width={width - 6} height={height - 6} rx={1.5} fill="#0A0A0C" stroke="#E9DFC8" strokeOpacity={0.7} strokeWidth={0.7} strokeDasharray="2 2.4" />
    {values.map((value, i) => {
      const x = frame + (4 - i % 5) * (cell + gap), y = frame + Math.floor(i / 5) * (cell + gap), gold = cell * Math.max(0, Math.min(1, value));
      return <G key={i}>
        <Rect x={x} y={y} width={cell} height={cell} rx={1} fill={leather.base} stroke={leather.light} strokeOpacity={0.25} strokeWidth={0.5} />
        {gold > 0 && <Rect x={x + cell - gold} y={y} width={gold} height={cell} rx={1} fill={flat} stroke={edge} strokeOpacity={0.7} strokeWidth={0.5} />}
      </G>;
    })}
  </Svg></View>;
}
