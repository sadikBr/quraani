import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { ArabicText as Text } from '@/components/arabic-text';
import { claspPath, Fillet, useSize, useSvgId } from '@/components/gilding/metal';
import { Picture, Ribbon, Volume, type VolumeKind } from '@/components/gilding/pieces';
import { leaves } from '@/components/gilding/pictures';
import { t } from '@/i18n';
import { withAlpha } from '../../design';
import { gild } from '../../gilding';
import type { Riwayah } from '../../riwayat';
import type { ReaderPalette } from '../../theme';
import { SurahName } from '../ui/surah-name';

/** Each riwayah's mushaf, by the pattern on its cover. */
export const RIWAYAH_VOLUMES: Record<Riwayah, VolumeKind> = { warsh: 'khatma', hafs: 'revision' };

/** A riwayah as a mushaf, its name in the middle of its cover: gilded, the one read in, its ribbon hanging out; the other in its leather alone. */
export function RiwayahBook({ id, width: w, selected, palette: p, onPress }: { id: Riwayah; width: number; selected: boolean; palette: ReaderPalette; onPress: () => void }) {
  const { foil, hide, hideMuted } = gild(p), ink = selected ? foil : hide;
  const line = (words: string, size: number, color: string, up = 0) => <Text allowFontScaling={false} numberOfLines={1} style={{ color, fontSize: Math.round(w * size), lineHeight: Math.round(w * size * 1.55), fontFamily: 'ReaderNaskhBold', textAlign: 'center', marginTop: -Math.round(w * up) }}>{words}</Text>;
  return <Pressable accessibilityRole="radio" accessibilityLabel={t(`common.riwayah.${id}.label`)} accessibilityState={{ checked: selected }} aria-checked={selected} onPress={onPress}
    style={({ pressed }) => ({ width: w, paddingBottom: Math.round(w * 0.06), transform: [{ scale: pressed ? 0.98 : 1 }] })}>
    {/* It comes out from between the leaves, behind the cover. */}
    {selected && <View pointerEvents="none" style={{ direction: 'ltr', ...StyleSheet.absoluteFill }}><View style={{ position: 'absolute', left: w * 0.615, bottom: 0 }}><Ribbon width={Math.round(w * 0.085)} height={Math.round(w * 0.3)} palette={p} /></View></View>}
    <Volume key={String(selected)} kind={RIWAYAH_VOLUMES[id]} width={w} value={selected ? 1 : 0} palette={p} />
    <View pointerEvents="none" style={{ direction: 'ltr', ...StyleSheet.absoluteFill }}>
      {/* The medallion, as `Volume` was drawn. */}
      <View style={{ position: 'absolute', left: w * 0.26, top: w * 0.4, width: w * 0.392, height: w * 0.385, alignItems: 'center', justifyContent: 'center' }}>
        {line(t(`common.riwayah.${id}.name`), 0.135, ink)}{line(t(`common.riwayah.${id}.from`), 0.075, selected ? hide : hideMuted, 0.068)}
      </View>
    </View>
  </Pressable>;
}

/** The first page of the printed mushaf as it was drawn, and where its text lies on it. */
const PAGE = { width: 180, text: { x: 18, y: 47, width: 144, height: 168 } } as const;
/** The head of a page of the printed mushaf, as wide as the screen's: its frame, the surah's name in its title, and the text to where `height` cuts it. */
export function PrintedPage({ riwayah, height, palette: p }: { riwayah: Riwayah; height: number; palette: ReaderPalette }) {
  const { size, onLayout } = useSize(), id = useSvgId(), w = size?.width ?? 0, k = w / PAGE.width, { ink, marks } = leaves[riwayah];
  return <View onLayout={onLayout} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden style={{ height, overflow: 'hidden' }}>
    {w > 0 && <View style={{ direction: 'ltr', ...StyleSheet.absoluteFill }}>
      <Svg width={w} height={height + 40} style={{ position: 'absolute', left: 0, top: 0 }}>
        <Fillet w={w} h={height + 40} radius={4} inset={1} color={p.ornament} />
        <Path d={claspPath(78 * k, 20 * k)} transform={`translate(${51 * k} ${18 * k})`} fill={withAlpha(p.ornament, 0.1)} stroke={p.ornament} strokeWidth={1} />
      </Svg>
      <View style={{ position: 'absolute', left: 0, right: 0, top: 18 * k, height: 20 * k, alignItems: 'center', justifyContent: 'center' }}><SurahName number={1} name="" size={13 * k} color={p.ornament} align="center" /></View>
      <View style={{ position: 'absolute', left: PAGE.text.x * k, top: PAGE.text.y * k, width: PAGE.text.width * k, height: PAGE.text.height * k }}><Picture source={ink} tint={p.foreground} /><Picture source={marks} tint={p.ornament} /></View>
      <Svg width={w} height={FADE} style={{ position: 'absolute', left: 0, bottom: 0 }}>
        <Defs><LinearGradient id={`foot${id}`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={p.background} stopOpacity={0} /><Stop offset="1" stopColor={p.background} stopOpacity={1} /></LinearGradient></Defs>
        <Rect width={w} height={FADE} fill={`url(#foot${id})`} />
      </Svg>
    </View>}
  </View>;
}
const FADE = 72;
