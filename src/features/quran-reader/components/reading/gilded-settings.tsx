import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { ArabicText as Text } from '@/components/arabic-text';
import { claspPath, Fillet, useSize, useSvgId } from '@/components/gilding/metal';
import { Leather, Picture, Volume, type VolumeKind } from '@/components/gilding/pieces';
import { leaves } from '@/components/gilding/pictures';
import { t } from '@/i18n';
import { readerElevation, withAlpha } from '../../design';
import { gild, readingPalette } from '../../gilding';
import type { Riwayah } from '../../riwayat';
import type { ReaderPalette } from '../../theme';
import type { ReaderMode } from '../../types/reader';
import { SurahName } from '../ui/surah-name';

/** The parts of the reading settings: what is chosen from is shown as the thing itself. */

/** Each riwayah's mushaf, by the pattern on its cover. */
export const RIWAYAH_VOLUMES: Record<Riwayah, VolumeKind> = { warsh: 'khatma', hafs: 'revision' };

/** The ribbon that marks what is read in, out of its foot. */
function Ribbon({ palette: p }: { palette: ReaderPalette }) {
  const { enamel } = gild(p);
  return <Svg width={12} height={22} aria-hidden><Path d="M 1 0 H 11 V 21 L 6 16 L 1 21 Z" fill={enamel.base} /><Path d="M 3 0 V 18 M 9 0 V 18" stroke={enamel.light} strokeOpacity={0.35} strokeWidth={0.7} /></Svg>;
}
/** Under each thing to choose, always as high: the ribbon of the one chosen, then its name and a line on it. */
function Caption({ label, detail, foot = 0, selected, palette: p }: { label: string; detail?: string; /** The shadow under the thing, which the ribbon lies on. */ foot?: number; selected: boolean; palette: ReaderPalette }) {
  return <View style={{ alignItems: 'center' }}>
    <View style={{ height: 26, marginTop: -foot - 2 }}>{selected && <Ribbon palette={p} />}</View>
    <Text style={{ color: selected ? p.ornament : p.foreground, fontSize: 18, lineHeight: 32, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{label}</Text>
    {!!detail && <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 21, textAlign: 'center' }}>{detail}</Text>}
  </View>;
}

/** A riwayah as a small mushaf, its name in the middle of its cover: gilded, the one read in; the other in its leather alone. */
export function RiwayahBook({ id, width, selected, palette: p, onPress }: { id: Riwayah; width: number; selected: boolean; palette: ReaderPalette; onPress: () => void }) {
  const w = Math.min(160, Math.round(width * 0.8)), { foil, hideMuted } = gild(p);
  return <Pressable accessibilityRole="radio" accessibilityLabel={t(`common.riwayah.${id}.label`)} accessibilityState={{ checked: selected }} aria-checked={selected} onPress={onPress}
    style={({ pressed }) => ({ width, alignItems: 'center', transform: [{ scale: pressed ? 0.98 : 1 }] })}>
    <View>
      <Volume key={String(selected)} kind={RIWAYAH_VOLUMES[id]} width={w} value={selected ? 1 : 0} palette={p} />
      <View pointerEvents="none" style={{ direction: 'ltr', ...StyleSheet.absoluteFill }}>
        <View style={{ position: 'absolute', left: w * 0.2, top: w * 0.4, width: w * 0.52, height: w * 0.36, alignItems: 'center', justifyContent: 'center' }}>
          <Text allowFontScaling={false} numberOfLines={1} style={{ color: selected ? foil : hideMuted, fontSize: Math.round(w * 0.145), lineHeight: Math.round(w * 0.32), fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{t(`common.riwayah.${id}.name`)}</Text>
        </View>
      </View>
    </View>
    <Caption label={t(`common.riwayah.${id}.label`)} foot={Math.round(w * 0.1)} selected={selected} palette={p} />
  </Pressable>;
}

/** A page of the open mushaf as it was drawn, and where the text lies on it in each way of reading. */
const PAGE = { width: 180, height: 236, page: { x: 18, y: 47, width: 144, height: 168 }, text: { x: 14, y: 15, width: 152, height: 206 } } as const;
/** The leather round the pages. */
const BOARD = 8;
/**
 * The two ways of reading, as the facing pages of an open mushaf on the reader's own paper:
 * Al-Fatiha as the printed mushaf sets it, framed and headed with its name; and its text alone,
 * larger, in the script and the layout chosen. The page not read in is fainter.
 */
export function OpenMushaf({ mode, flowing, script, palette: p, onChange }: { mode: ReaderMode; flowing: boolean; script: keyof typeof leaves; palette: ReaderPalette; onChange: (mode: ReaderMode) => void }) {
  const { size, onLayout } = useSize(), id = useSvgId(), paper = readingPalette(p);
  const w = size ? (size.width - BOARD * 2) / 2 : 0, k = w / PAGE.width, h = PAGE.height * k;
  const leaf = (value: ReaderMode) => {
    const on = value === mode, page = value === 'page', at = PAGE[value], picture = leaves[script][page ? 'page' : flowing ? 'flowing' : 'ayah'];
    // The right page's inner side is its left, and the left page's its right.
    const inner = page ? 0 : 1;
    return <Pressable key={value} accessibilityRole="radio" accessibilityLabel={t(`settings.mode.${value}.label`)} accessibilityHint={t(`settings.mode.${value}.detail`)} accessibilityState={{ checked: on }} aria-checked={on} onPress={() => onChange(value)}
      style={({ pressed }) => ({ flex: 1, alignItems: 'center', opacity: pressed ? 0.7 : 1 })}>
      <View pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden aria-hidden style={{ direction: 'ltr', width: w, height: h, backgroundColor: paper.background }}>
        <View style={{ ...StyleSheet.absoluteFill, opacity: on ? 1 : 0.5 }}>
          {page && <Svg width={w} height={h} style={{ position: 'absolute', left: 0, top: 0 }}>
            <Fillet w={w} h={h} radius={3} inset={8 * k} color={p.ornament} />
            <Path d={claspPath(78 * k, 20 * k)} transform={`translate(${51 * k} ${18 * k})`} fill={withAlpha(p.ornament, 0.1)} stroke={p.ornament} strokeWidth={0.8} />
          </Svg>}
          {page && <View style={{ position: 'absolute', left: 0, right: 0, top: 18 * k, height: 20 * k, alignItems: 'center', justifyContent: 'center' }}><SurahName number={1} name="" size={13 * k} color={p.ornament} align="center" /></View>}
          <View style={{ position: 'absolute', left: at.x * k, top: at.y * k, width: at.width * k, height: at.height * k }}><Picture source={picture.ink} tint={paper.foreground} /><Picture source={picture.marks} tint={p.ornament} /></View>
        </View>
        <Svg width={w} height={h} style={{ position: 'absolute', left: 0, top: 0 }}>
          <Defs><LinearGradient id={`fold${value}${id}`} x1={inner} y1="0" x2={1 - inner} y2="0"><Stop offset="0" stopColor="#000000" stopOpacity={0.3} /><Stop offset="0.05" stopColor="#000000" stopOpacity={0.13} /><Stop offset="0.16" stopColor="#000000" stopOpacity={0} /></LinearGradient></Defs>
          <Rect width={w} height={h} fill={`url(#fold${value}${id})`} />
        </Svg>
      </View>
      <View style={{ height: BOARD }} />
      <Caption label={t(`settings.mode.${value}.label`)} detail={t(`settings.mode.${value}.detail`)} selected={on} palette={p} />
    </Pressable>;
  };
  return <View onLayout={onLayout} accessibilityRole="radiogroup" accessibilityLabel={t('settings.mode.title')}>
    {w > 0 && <>
      <View style={[{ position: 'absolute', left: 0, right: 0, top: 0, height: h + BOARD * 2, borderRadius: 7 }, readerElevation(2, p)]}>
        <Leather palette={p} style={{ borderRadius: 7 }} />
      </View>
      <View style={{ flexDirection: 'row', paddingHorizontal: BOARD, paddingTop: BOARD }}>{(['page', 'text'] as const).map(leaf)}</View>
    </>}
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
