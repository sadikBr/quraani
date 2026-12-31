import { memo } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { Riwayah } from '@/features/quran-reader/riwayat';
import { unitsPerEm, wordPaths, type DrawnWord, type Example } from './examples';

/** The room a line of the mushaf's letters takes over and under its baseline, for their size. */
const OVER = 1.28, UNDER = 0.78, SIDE = 0.12;
const wordHeight = (size: number) => Math.round(size * (OVER + UNDER));

/** The colour of what is marked: one, or one for each rule by its number. */
type Marks = string | readonly string[];

/** One word of the Quran, drawn: its letters in `ink`, what is marked in it in `mark`. */
export const QuranWord = memo(function QuranWord({ word, font, size, ink, mark }: { word: DrawnWord; font: Riwayah; size: number; ink: string; mark: Marks }) {
  const { ink: letters, marks } = wordPaths(word, font), em = unitsPerEm(font), k = size / em, side = SIDE * em;
  // Marks reach past a word's own width: the drawing is wider than the room it takes.
  return <View style={{ width: word.width * k, height: wordHeight(size), direction: 'ltr' }}>
    <Svg aria-hidden width={word.width * k + 2 * SIDE * size} height={wordHeight(size)} viewBox={`${-side} ${-OVER * em} ${word.width + 2 * side} ${(OVER + UNDER) * em}`} style={{ position: 'absolute', left: -SIDE * size, top: 0 }}>
      {!!letters && <Path d={letters} fill={ink} />}
      {marks.map(({ mark: number, path }) => <Path key={number} d={path} fill={typeof mark === 'string' ? mark : mark[number - 1]} />)}
    </Svg>
  </View>;
});

/** Words of the Quran on a line, from the right; read out as their text. */
export function QuranWords({ example, size, ink, mark, style }: { example: Example; size: number; ink: string; mark: Marks; style?: StyleProp<ViewStyle> }) {
  return <View accessible accessibilityRole="text" accessibilityLabel={wordsText(example)} style={[s.line, { columnGap: size * 0.26 }, style]}>
    {example.words.map((word, i) => <QuranWord key={i} word={word} font={example.font} size={size} ink={ink} mark={mark} />)}
  </View>;
}
export const wordsText = (example: Example) => example.words.map((w) => w.text).join(' ');

const s = StyleSheet.create({ line: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center' } });
