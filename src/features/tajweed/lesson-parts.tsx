import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { Line } from '@/components/gilding/lines';
import { NumberSeal, sheetLine } from '@/components/gilding/sheet';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-icon';
import { readerLayout } from '@/features/quran-reader/design';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { tajweedColor } from '@/features/quran-reader/utils/tajweed';
import { formatList, t } from '@/i18n';
import { example, surahOf, unitsPerEm, type Example } from './examples';
import { figureHeight, MouthFigure } from './figure';
import { toldForWarsh, type MarkId, type Part, type PlaceId, type Source } from './lessons';
import { ruleColours } from './practice';
import type { Voice } from './voice';
import { QuranWords, wordsText } from './words';

/** What a lesson's pages are made of: its words, its examples to hear, its figure, and where it was read. */

export const page = { width: '100%', maxWidth: readerLayout.maxWidth, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 18, paddingBottom: 26, gap: 22 } as const;

/** A ruling's colour, the one it has in the coloured mushaf; gold where it has none (إظهار). */
const COLOURS: Partial<Record<MarkId, string>> = {
  idghamGhunna: 'idgh_ghn', idghamPlain: 'idgh_w_ghn', iqlab: 'iqlb', ikhfa: 'ikhf', mimIkhfa: 'ikhf_shfw', mimIdgham: 'idghm_shfw',
  natural: 'madda_normal', muttasil: 'madda_obligatory', munfasil: 'madda_permissible', lazim: 'madda_necessary',
};
export function useMarkColour(mark: MarkId | undefined) {
  const { palette: p, dark } = useReadingPreferences();
  return tajweedColor(mark && (COLOURS[mark] ?? mark), dark, p.ornament);
}
/** Each rule's colour in a surah practised on, by the rule's number. */
export function useRuleColours(): readonly string[] {
  const { palette: p, dark } = useReadingPreferences();
  return useMemo(() => ruleColours().map((rule) => tajweedColor(rule, dark, p.ornament)), [dark, p.ornament]);
}

/** A part's text: its paragraphs, and its list with each term in gold. */
export function Body({ part, palette: p }: { part: Part; palette: ReaderPalette }) {
  const { preferences: { riwayah } } = useReadingPreferences();
  const text = riwayah === 'warsh' && toldForWarsh(part.id) ? t(`tajweed.parts.${part.id}.warsh`) : t(`tajweed.parts.${part.id}.body`);
  return <View style={{ gap: 10 }}>{text.split('\n').map((line) => {
    const item = line.startsWith('• '), at = item ? line.indexOf(':') : -1, words = { color: p.foreground, fontSize: 18, lineHeight: 32 };
    if (!item) return <Text key={line} style={words}>{line}</Text>;
    return <View key={line} style={{ flexDirection: 'row', gap: 10 }}>
      <View aria-hidden style={{ width: 6, height: 6, marginTop: 14, backgroundColor: p.ornament, transform: [{ rotate: '45deg' }] }} />
      <Text style={[words, { flex: 1 }]}><Text style={[words, { color: p.ornament, fontWeight: '700' }]}>{line.slice(2, at + 1)}</Text>{line.slice(at + 1)}</Text>
    </View>;
  })}</View>;
}

/** The letters that call for a ruling, in its colour. */
export function Letters({ part, palette: p }: { part: Part; palette: ReaderPalette }) {
  const colour = useMarkColour(part.mark), letters = t(`tajweed.letters.${part.letters!}`);
  return <View accessible accessibilityLabel={formatList([t('tajweed.lesson.letters'), ...letters.split(' ')])} style={{ gap: 2 }}>
    <Text style={{ color: p.mutedForeground, fontSize: 15, lineHeight: 23, fontWeight: '600' }}>{t('tajweed.lesson.letters')}</Text>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 20 }}>
      {letters.split(' ').map((letter) => <Text key={letter} style={{ color: colour, fontSize: 30, lineHeight: 52, fontFamily: 'ReaderNaskhBold' }}>{letter}</Text>)}
    </View>
  </View>;
}

const placeOf = ({ ayahs: [[surah, ayah]] }: Example) => t('tajweed.lesson.place', { surah: surahOf(surah), ayah });

/** The examples, two to a line where they fit: a touch plays the ayah each is from. */
export function Examples({ part, voice, palette: p }: { part: Part; voice: Voice; palette: ReaderPalette }) {
  const { preferences: { riwayah, warshScript } } = useReadingPreferences();
  const width = Math.min(useWindowDimensions().width, readerLayout.maxWidth) - 40;
  const ruling = useMarkColour(part.mark), naql = useMarkColour('warsh_naql');
  const all = part.examples!.map((id) => ({ id, shown: example(id, riwayah, warshScript) }));
  // Long ones take a line to themselves: of more than two words, or wider than half of it.
  const size = width < 300 ? 29 : 34, wide = ({ words, font }: Example) => words.length > 2 || (words.reduce((sum, w) => sum + w.width, 0) / unitsPerEm(font) + 0.3 * (words.length - 1)) * size > (width - 8) / 2;
  const lines: (typeof all)[] = [];
  for (const one of all) {
    const last = lines.at(-1), long = wide(one.shown);
    if (last && last.length === 1 && !wide(last[0].shown) && !long) last.push(one); else lines.push([one]);
  }
  return <View>
    <Text accessibilityRole="header" style={{ color: p.foreground, fontSize: 20, lineHeight: 34, fontFamily: 'ReaderNaskhBold' }}>{t('tajweed.lesson.examples')}</Text>
    <Text style={{ color: p.mutedForeground, fontSize: 14.5, lineHeight: 23 }}>{t('tajweed.lesson.listenHint')}</Text>
    <View style={{ marginTop: 6 }}>{lines.map((line, i) => <View key={line[0].id} style={[s.examples, { borderColor: sheetLine(p), borderBottomWidth: i === lines.length - 1 ? 0 : 1 }]}>
      {line.map(({ id, shown }) => <Heard key={id} name={id} example={shown} voice={voice} size={size} mark={id.startsWith('naql') ? naql : ruling} palette={p} />)}
    </View>)}</View>
  </View>;
}
function Heard({ name, example: shown, voice, size, mark, palette: p }: { name: string; example: Example; voice: Voice; size: number; mark: string; palette: ReaderPalette }) {
  const playing = voice.playing === name, failed = voice.failed === name, place = placeOf(shown);
  return <Pressable accessibilityRole="button" accessibilityLabel={playing ? t('tajweed.lesson.stop') : t('tajweed.lesson.listen', { words: wordsText(shown), place })} accessibilityState={{ busy: playing && voice.loading }}
    onPress={() => voice.toggle(name, shown.ayahs)} style={({ pressed }) => [s.example, { opacity: pressed ? 0.6 : 1 }]}>
    <QuranWords example={shown} size={size} ink={p.foreground} mark={mark} />
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <ReaderIcon name={playing ? 'pause' : 'headphones'} color={playing ? p.primary : p.ornament} size={15} />
      <Text numberOfLines={1} style={{ color: playing ? p.primary : p.mutedForeground, fontSize: 14, lineHeight: 21, fontWeight: playing ? '700' : '400' }}>{place}</Text>
    </View>
    {failed && <Text accessibilityLiveRegion="polite" style={{ color: p.destructive, fontSize: 14, lineHeight: 21, textAlign: 'center' }}>{t('tajweed.lesson.offline')}</Text>}
  </Pressable>;
}

/** The figure on the leather, and under it (`list`) its places by number, each with its letters; a touch on either shows the place. */
export function useFigure(part: Part) {
  const { palette: p } = useReadingPreferences();
  const { width: screen } = useWindowDimensions(), room = Math.min(screen, 460);
  const [picked, setPicked] = useState<{ part: string; place: PlaceId }>();
  if (!part.figure || !part.places) return null;
  const { figure, places } = part, chosen = picked?.part === part.id ? picked.place : places[0];
  const choose = (place: PlaceId) => setPicked({ part: part.id, place });
  // The head leaves the text in sight under it.
  const width = figure === 'front' ? room : Math.min(room * 0.86, 330);
  return {
    height: figureHeight(figure, width),
    board: <MouthFigure figure={figure} places={places} chosen={chosen} onChoose={choose} width={width} palette={p} />,
    list: <View>{places.map((place, i) => <Line key={place} leading={places.length > 1 ? <NumberSeal value={i + 1} on={place === chosen} palette={p} /> : undefined} title={t(`tajweed.places.${place}.letters`)} detail={t(`tajweed.places.${place}.name`)}
      chevron={false} label={t('tajweed.lesson.figurePlace', { place: t(`tajweed.places.${place}.name`), letters: t(`tajweed.places.${place}.letters`) })} last={i === places.length - 1} onPress={places.length > 1 ? () => choose(place) : undefined} palette={p} />)}</View>,
  };
}

/** Where a part was read, book by book. */
export function Sources({ sources, palette: p }: { sources: readonly Source[]; palette: ReaderPalette }) {
  return <View style={{ borderTopWidth: 1, borderColor: sheetLine(p), paddingTop: 12 }}>
    <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 23, fontWeight: '700' }}>{t('tajweed.lesson.sources')}</Text>
    {sources.map(([book, pages]) => <Text key={book} style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 23 }}>{t('tajweed.lesson.source', { book: t(`tajweed.books.${book}`), pages: pages.split(', ').join(t('tajweed.lesson.pageComma')) })}</Text>)}
  </View>;
}

const s = StyleSheet.create({
  examples: { flexDirection: 'row', gap: 8 },
  example: { flex: 1, minWidth: 0, minHeight: 104, alignItems: 'center', justifyContent: 'center', paddingTop: 4, paddingBottom: 12, gap: 2 },
});
