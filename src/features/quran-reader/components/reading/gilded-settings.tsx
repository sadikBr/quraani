import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text as QuranText, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { ArabicText as Text } from '@/components/arabic-text';
import { claspPath, Fillet, useSize } from '@/components/gilding/metal';
import { Leather, Volume, type VolumeKind } from '@/components/gilding/pieces';
import { CheckMark } from '@/components/ui';
import { t } from '@/i18n';
import { readerElevation, withAlpha } from '../../design';
import { gild, readingPalette } from '../../gilding';
import { useQuranFont } from '../../hooks/use-quran-font';
import { useReaderContent } from '../../hooks/use-reader-content';
import type { Riwayah } from '../../riwayat';
import type { ReaderPalette } from '../../theme';
import type { ReaderMode } from '../../types/reader';
import { SurahName } from '../ui/surah-name';

/** The gilding design's parts of the reading settings: what is chosen from is shown as the thing itself. */

/** Each riwayah's mushaf, by the pattern on its cover. */
export const RIWAYAH_VOLUMES: Record<Riwayah, VolumeKind> = { warsh: 'khatma', hafs: 'revision' };

/** Under what is chosen from: its mark and its name, and a line on it. */
function Name({ label, detail, small = false, selected, palette: p }: { label: string; detail: string; small?: boolean; selected: boolean; palette: ReaderPalette }) {
  return <View style={{ alignItems: 'center' }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: small ? 6 : 8 }}>
      <CheckMark checked={selected} palette={p} radio size={18} />
      <Text style={{ color: p.foreground, fontSize: small ? 17 : 19, lineHeight: 32, fontFamily: selected ? 'ReaderNaskhBold' : 'ReaderNaskhSemibold' }}>{label}</Text>
    </View>
    <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 20, textAlign: 'center' }}>{detail}</Text>
  </View>;
}

/** A riwayah as a small mushaf: gilded, the one read in; the other in its leather alone. */
export function RiwayahBook({ id, width, selected, palette: p, onPress }: { id: Riwayah; width: number; selected: boolean; palette: ReaderPalette; onPress: () => void }) {
  return <Pressable accessibilityRole="radio" accessibilityLabel={t(`common.riwayah.${id}.label`)} accessibilityState={{ checked: selected }} aria-checked={selected} onPress={onPress}
    style={({ pressed }) => ({ width, alignItems: 'center', gap: 10, transform: [{ scale: pressed ? 0.98 : 1 }] })}>
    <Volume key={String(selected)} kind={RIWAYAH_VOLUMES[id]} width={Math.min(136, Math.round(width * 0.72))} value={selected ? 1 : 0} palette={p} />
    <Name label={t(`common.riwayah.${id}.name`)} detail={t(`settings.riwayah.from.${id}`)} selected={selected} palette={p} />
  </Pressable>;
}

const SHEET = { width: 122, height: 166 };
/**
 * A way of reading as a small leaf of the reader's own paper: Al-Fatiha as the printed mushaf sets
 * it, framed and headed with its name; or its text alone, larger, laid out as chosen.
 */
export function ModeLeaf({ mode, flowing, selected, palette: p, onPress }: { mode: ReaderMode; flowing: boolean; selected: boolean; palette: ReaderPalette; onPress: () => void }) {
  const label = t(`settings.mode.${mode}.label`), detail = t(`settings.mode.${mode}.detail`), paper = readingPalette(p);
  const { content } = useReaderContent(), { loaded, fontFamily, display } = useQuranFont();
  const surah = content?.data.quran.surahs[0], { width: w, height: h } = SHEET, page = mode === 'page', band = { width: 58, height: 15 };
  const style = { color: paper.foreground, fontFamily, writingDirection: 'rtl' as const, includeFontPadding: false, textAlign: 'center' as const };
  const ayah = (n: number, last: string) => { const a = surah!.ayahs[n]; return <QuranText key={n}>{display(a.text)}<QuranText style={{ color: p.ornament }}>{'\u00A0'}{a.marker}{last}</QuranText></QuranText>; };
  return <Pressable accessibilityRole="radio" accessibilityLabel={label} accessibilityHint={detail} accessibilityState={{ checked: selected }} aria-checked={selected} onPress={onPress}
    style={({ pressed }) => ({ flex: 1, alignItems: 'center', gap: 8, transform: [{ scale: pressed ? 0.98 : 1 }] })}>
    <View pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden aria-hidden style={{ padding: 4, borderRadius: 9, borderWidth: 2, borderColor: selected ? p.ornament : 'transparent' }}>
      <View style={[{ width: w, height: h, borderRadius: 4, backgroundColor: paper.background, borderWidth: StyleSheet.hairlineWidth, borderColor: withAlpha(p.foreground, 0.22) }, readerElevation(2, p)]}>
        {page && <Svg width={w} height={h} style={{ position: 'absolute', left: 0, top: 0 }}>
          <Fillet w={w - 1} h={h - 1} radius={3} inset={5} color={p.ornament} />
          <Path d={claspPath(band.width, band.height)} transform={`translate(${(w - 1 - band.width) / 2} 14)`} fill={withAlpha(p.ornament, 0.1)} stroke={p.ornament} strokeWidth={0.8} />
        </Svg>}
        {page && <View style={{ position: 'absolute', left: 0, right: 0, top: 13, height: band.height + 2, alignItems: 'center', justifyContent: 'center' }}><SurahName number={1} name={surah?.name ?? ''} size={10} color={p.ornament} align="center" /></View>}
        {loaded && surah && (page
          ? <View style={{ position: 'absolute', left: 12, right: 12, top: 34, height: h - 34 - 14 }}>
            <Fitted key={fontFamily} room={h - 34 - 14} size={10} ratio={1.85}>{(set) => <QuranText allowFontScaling={false} style={[style, set]}>{surah.ayahs.map((_, n) => ayah(n, ' '))}</QuranText>}</Fitted>
          </View>
          : <View style={{ flex: 1, paddingHorizontal: 7, paddingVertical: 8 }}>
            <Fitted key={`${fontFamily}${flowing}`} room={h - 16} size={17} ratio={1.85}>{(set) => flowing ? <QuranText allowFontScaling={false} style={[style, set]}>{[0, 1, 2].map((n) => ayah(n, ' '))}</QuranText>
              : [0, 1, 2].map((n) => <QuranText key={n} allowFontScaling={false} style={[style, set]}>{ayah(n, '')}</QuranText>)}</Fitted>
          </View>)}
      </View>
    </View>
    <Name label={label} detail={detail} small selected={selected} palette={p} />
  </Pressable>;
}

/** Text as large as `size` lets it be within `room`, whole: it is set smaller until it fits, and only then shown. */
function Fitted({ room, size: largest, ratio, children }: { room: number; size: number; ratio: number; children: (set: { fontSize: number; lineHeight: number }) => ReactNode }) {
  const [size, setSize] = useState(largest), [fits, setFits] = useState(false);
  return <View style={{ height: room, justifyContent: 'center', opacity: fits ? 1 : 0 }}>
    <View onLayout={({ nativeEvent: { layout: { height } } }) => {
      if (height > room && size > 5) { setFits(false); setSize(size - 0.4); } else if (height > 0) setFits(height <= room);
    }}>{children({ fontSize: size, lineHeight: size * ratio })}</View>
  </View>;
}

/** A leaf of the reader's paper set in tooled leather: what is written on it is seen as it will be read. */
export function LeafInLeather({ palette: p, children }: { palette: ReaderPalette; children: ReactNode }) {
  const { size, onLayout } = useSize();
  return <View onLayout={onLayout} style={[{ borderRadius: 8, padding: 15 }, readerElevation(2, p)]}>
    <Leather palette={p} style={{ borderRadius: 8 }} />
    {size && <Svg aria-hidden width={size.width} height={size.height} style={{ position: 'absolute', left: 0, top: 0 }}><Fillet w={size.width} h={size.height} radius={8} inset={5} color={gild(p).foil} /></Svg>}
    <View style={{ borderRadius: 3, paddingHorizontal: 12, paddingTop: 8, paddingBottom: 12, backgroundColor: readingPalette(p).background }}>{children}</View>
  </View>;
}
