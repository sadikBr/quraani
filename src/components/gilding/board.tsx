import { useRef } from 'react';
import { View } from 'react-native';
import { Image } from 'expo-image';
import type { Metal } from '@/features/quran-reader/gilding';
import { metalPictures } from './metal-pictures';
import { Picture } from './pieces';
import { pictures } from './pictures';

/**
 * A whole board of a binding, to write on: a cord of gold round it, gold strapwork in its corners,
 * and a plain field of leather between. It was made at a width of 360; for more height its head and
 * foot stay as they are and its straight sides grow. `status` is the card of a story, with deep
 * corners; `square` has them shallow.
 */
const BOARDS = {
  status: { height: 640, cord: 9.5, strands: 20, source: pictures.board.status },
  square: { height: 360, cord: 7.7, strands: 12, source: pictures.board.square },
} as const;
export type BoardShape = keyof typeof BOARDS;

/** The height a board `width` wide takes to hold `height`: the cord's strands must meet, so it grows by whole strands. */
export function boardHeight(shape: BoardShape, width: number, height: number): number {
  const { cord, height: least } = BOARDS[shape], s = width / 360;
  return (least + Math.max(0, Math.ceil((height / s - least) / cord - 0.1)) * cord) * s;
}

/** The board itself, `width` by `height` (see `boardHeight`). `onDisplay` once every part of it shows. */
export function Board({ shape, width, height, color, metal = 'gold', onDisplay, onError }: { shape: BoardShape; width: number; height: number; color: string; /** What its patterns are laid in (the square one). */ metal?: Metal; onDisplay?: () => void; onError?: () => void }) {
  const board = BOARDS[shape], s = width / 360, whole = board.height * s, source = metal === 'gold' ? board.source : metalPictures.get(board.source)?.[metal] ?? board.source;
  const end = whole / 2, middle = height - whole;
  // A length of the straight sides: whole strands of the cord, from the middle of the board.
  const length = board.strands * board.cord * s;
  const parts = [{ top: 0, height: end, from: 0 }, { top: height - end, height: end, from: end }];
  for (let top = end; top < end + middle - 0.5; top += length) parts.push({ top, height: Math.min(length, end + middle - top), from: end - length / 2 });
  const shown = useRef(new Set<number>());
  return <View pointerEvents="none" aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', left: 0, top: 0, width, height, backgroundColor: color, direction: 'ltr' }}>
    {parts.map((part, i) => <View key={i} style={{ position: 'absolute', left: 0, top: part.top, width, height: part.height, overflow: 'hidden' }}>
      <Image source={source} contentFit="fill" transition={0} loading="eager" cachePolicy="memory" style={{ position: 'absolute', left: 0, top: -part.from, width, height: whole }}
        onDisplay={() => { shown.current.add(i); if (parts.every((_, n) => shown.current.has(n))) onDisplay?.(); }} onError={onError} />
    </View>)}
  </View>;
}

/** The board small, whole, as it is chosen from. */
export function SmallBoard({ shape, width, color }: { shape: BoardShape; width: number; color: string }) {
  return <View aria-hidden style={{ width, height: boardHeight(shape, width, 0), backgroundColor: color, borderRadius: 3, overflow: 'hidden' }}><Picture source={pictures.board.small[shape]} /></View>;
}
