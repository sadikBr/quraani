import { useState, type Ref } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import type { Ayah } from '@/lib/quranpedia/types';
import { Board, boardHeight } from '@/components/gilding/board';
import { Picture } from '@/components/gilding/pieces';
import { pictures } from '@/components/gilding/pictures';
import { calligraphyStyle, surahNameGlyph } from '../../utils/reader-typography';
import { cardLineHeight, cardMinimumHeight, cardQuranFontSize, type AyahCardColors, type AyahCardFormat, type CardTranslation } from '../../utils/ayah-card';
import { parallelAyahs } from '../../utils/ayah-actions';
import { QuranniLogo } from '../ui/quranni-logo';
import { useReadingPreferences } from '../../state/reading-preferences-provider';
import { quranScriptForMushaf } from '../../utils/quran-script';
import { formatList, t } from '@/i18n';

/** Where the words stand on the board, at a width of 360: clear of its corners, which are deeper on the tall one. */
const PLACE = {
  status: { head: 106, foot: 92, side: 47, title: 58, gap: 14, logo: 24 },
  square: { head: 54, foot: 54, side: 40, title: 40, gap: 4, logo: 18 },
} as const;

/**
 * The card is the board of a bound mushaf: gold strapwork pressed into the corners of the leather,
 * and on its field the surah's name in gold, then the ayah, as large as there is room for.
 * Everything is measured to the card's width (`s`), so it is the same at any size.
 */
export function AyahShareCard({ ayah, surahName, colors, format, translation, showBrand, width, cardRef, onLayout, onBoardReady, onBrandReady, onError, revision }: {
  ayah: Ayah; surahName: string; colors: AyahCardColors; format: AyahCardFormat;
  translation: CardTranslation | null; showBrand: boolean; width: number;
  cardRef: Ref<View>; onLayout: (event: LayoutChangeEvent) => void;
  /** The leather, and the app's mark, once they show: the image is made only then. */
  onBoardReady: () => void; onBrandReady: () => void; onError: () => void;
  /** Raised to load its pictures again. */
  revision: number;
}) {
  const [words, setWords] = useState(0);
  const s = width / 360, at = PLACE[format];
  const height = boardHeight(format, width, words);
  const fontSize = cardQuranFontSize(ayah.text, !!translation, format) * s;
  // The letters as chosen for reading (the Warsh text can be drawn with the Madinah font).
  const { preferences: { warshScript } } = useReadingPreferences();
  const script = quranScriptForMushaf(ayah.mushafId, warshScript);
  return <View ref={cardRef} collapsable={false} testID="ayah-share-card" onLayout={onLayout} style={{ width, height, backgroundColor: colors.base }}>
    <Board key={`${format}${revision}`} shape={format} width={width} height={height} color={colors.base} onDisplay={onBoardReady} onError={onError} />
    {/* Its own height, for the board to grow with a long ayah; never shorter than the card. */}
    <View onLayout={(event) => setWords(event.nativeEvent.layout.height)}
      style={{ minHeight: cardMinimumHeight(width, format), alignItems: 'center', paddingTop: at.head * s, paddingBottom: (showBrand ? at.foot : at.head - 10) * s, paddingHorizontal: at.side * s }}>
      <Text allowFontScaling={false} accessibilityLabel={surahName} style={[calligraphyStyle(at.title * s), { color: colors.accent }]}>{surahNameGlyph(ayah.surahNumber)}</Text>
      {/* The square card has no room to say it twice: there the ayah's own mark says its number. */}
      {format === 'status' && <Text allowFontScaling={false} style={[styles.label, { fontSize: 13 * s, lineHeight: 21 * s, color: colors.muted, fontFamily: 'UiSansSemiBold' }]}>{t('share.card.ayah', { ayah: ayah.ayahNumber })}</Text>}
      <View style={{ flexGrow: 1, alignSelf: 'stretch', justifyContent: 'center', paddingVertical: at.gap * s, gap: (format === 'square' ? 8 : 14) * s }}>
        <Text allowFontScaling={false} testID="share-card-quran" style={{ fontFamily: script.fontFamily, fontSize, lineHeight: fontSize * cardLineHeight(format), color: colors.text, writingDirection: 'rtl', textAlign: 'center', includeFontPadding: false }}>
          {script.display(ayah.text)}<Text style={{ color: colors.accent }}>{`\u00A0${ayah.marker}`}</Text>
        </Text>
        {translation && <View style={{ gap: 8 * s, alignItems: 'center' }}>
          <View style={{ width: 20 * s, height: 20 * s }}><Picture source={pictures.flower} /></View>
          <Text allowFontScaling={false} style={{ fontSize: 13.5 * s, lineHeight: 21 * s, color: colors.text, textAlign: 'center', writingDirection: 'ltr' }}>{translation.text}</Text>
          <Text allowFontScaling={false} style={[styles.label, { fontSize: 10 * s, lineHeight: 17 * s, color: colors.muted }]}>{`${t('share.card.translation', { source: translation.source })}\n${t('share.card.numbering', { refs: formatList(parallelAyahs(ayah).map((n) => `${ayah.surahNumber}:${n}`)) })}`}</Text>
        </View>}
      </View>
      {showBrand && <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 * s }}>
        <QuranniLogo key={revision} size={at.logo * s} onDisplay={onBrandReady} onError={onError} />
        <Text allowFontScaling={false} style={[styles.label, { fontSize: 13 * s, lineHeight: 21 * s, color: colors.accent, fontFamily: 'UiSansSemiBold' }]}>{t('common.appName')}</Text>
      </View>}
    </View>
  </View>;
}

const styles = StyleSheet.create({ label: { fontFamily: 'UiSans', writingDirection: 'rtl', textAlign: 'center', includeFontPadding: false } });
