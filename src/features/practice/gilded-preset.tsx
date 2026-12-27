import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { Board, boardHeight } from '@/components/gilding/board';
import { Picture, Stamp } from '@/components/gilding/pieces';
import { pictures } from '@/components/gilding/pictures';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-chrome';
import { readerElevation, withAlpha } from '@/features/quran-reader/design';
import { gild } from '@/features/quran-reader/gilding';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { calligraphyStyle, surahNameGlyph } from '@/features/quran-reader/utils/reader-typography';
import { formatNumber } from '@/i18n';

/** What a suggestion bears: a juz' number or the places waiting in the ring of twelve, a surah's name, or a flower for what is one's own: open for all of it, a star for the new, a knot for the old. */
type Figure = { number: number } | { surah: number } | 'bloom' | 'star' | 'khatam';

/** A suggestion of the tasmee' in the gilding design: a small volume, its figure, name and start one under the other on its board. */
export function GildedPreset({ width, figure, title, detail, action, busy, palette: p }: { width: number; figure: Figure; title: string | null; detail: string; action: string; busy: boolean; palette: ReaderPalette }) {
  const { leather, hide, hideMuted, foil } = gild(p), s = width / 360;
  const height = boardHeight('square', width, 540 * s), size = Math.round(width * 0.38);
  return <View style={[{ width, height, borderRadius: 3 }, readerElevation(2, p)]}>
    <Board shape="square" width={width} height={height} color={leather.base} />
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'space-between', paddingTop: 68 * s, paddingBottom: 92 * s, paddingHorizontal: 40 * s }}>
      <View aria-hidden style={{ width: '100%', height: size, alignItems: 'center', justifyContent: 'center' }}>
        {typeof figure === 'string' ? figure === 'bloom' ? <View style={{ width: size, height: size }}><Picture source={pictures.bloom} /></View> : <Stamp name={figure} on size={size} palette={p} base={leather.base} />
          : 'surah' in figure ? <Text style={[calligraphyStyle(Math.round(size * 0.74)), { color: foil, textAlign: 'center' }]}>{surahNameGlyph(figure.surah)}</Text>
          : <Stamp name="ring" on size={size} palette={p} base={leather.base}><Text style={{ color: foil, fontSize: figure.number > 99 ? 21 : 27, lineHeight: 40, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{formatNumber(figure.number)}</Text></Stamp>}
      </View>
      <View style={{ alignItems: 'center', alignSelf: 'stretch' }}>
        {!!title && <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: hide, fontSize: 20, lineHeight: 32, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{title}</Text>}
        <Text numberOfLines={2} style={{ color: hideMuted, fontSize: 12.5, lineHeight: 18, textAlign: 'center' }}>{detail}</Text>
      </View>
      <View style={[styles.start, { borderColor: withAlpha(foil, 0.8) }]}>
        {busy ? <ActivityIndicator size="small" color={hide} /> : <ReaderIcon name="play" color={hide} size={12} />}
        <Text numberOfLines={1} style={{ color: hide, fontSize: 13, fontWeight: '600' }}>{action}</Text>
      </View>
    </View>
  </View>;
}

const styles = StyleSheet.create({ start: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 12, height: 30, borderRadius: 15, borderWidth: 1 } });
