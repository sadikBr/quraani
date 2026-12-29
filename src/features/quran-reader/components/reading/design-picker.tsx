import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { DesignContext } from '@/components/gilding/context';
import { Clasp } from '@/components/gilding/metal';
import { Cover, COVER, Rosette } from '@/components/gilding/pieces';
import { ArchPanel } from '@/components/craft/panels';
import { Beads } from '@/components/craft/marks';
import { CheckMark } from '@/components/ui';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { t } from '@/i18n';
import { readerLayout, readerShape, withAlpha } from '../../design';
import { gild } from '../../gilding';
import { useQuranFont } from '../../hooks/use-quran-font';
import { appDesigns, resolveReaderTheme, type AppDesign, type AutoThemes, type MetalChoice, type ReaderAppearance, type ReaderPalette } from '../../theme';
import { calligraphyStyle, surahNameGlyph } from '../../utils/reader-typography';

/** How the app is drawn: each design shown as the head of the home screen, in the colours chosen, so both choices are seen together. */
export function DesignPicker({ design, metal, appearance, auto, onChange, palette: p }: { design: AppDesign; metal: MetalChoice; appearance: ReaderAppearance; auto: AutoThemes; onChange: (design: AppDesign) => void; palette: ReaderPalette }) {
  const system = useColorScheme();
  const inner = Math.min(useWindowDimensions().width, readerLayout.maxWidth) - 32;
  const w = Math.min(240, Math.floor((inner - 12) / 2)), h = Math.round(w * 1.42);
  return <View accessibilityRole="radiogroup" accessibilityLabel={t('settings.design.title')} style={{ flexDirection: 'row', gap: 12 }}>
    {appDesigns.map((id) => {
      const on = id === design, look = resolveReaderTheme(appearance, system, id, metal, auto).palette;
      return <Pressable key={id} accessibilityRole="radio" accessibilityLabel={t(`settings.design.${id}.label`)} accessibilityHint={t(`settings.design.${id}.detail`)} accessibilityState={{ checked: on }} aria-checked={on} onPress={() => onChange(id)}
        style={({ pressed }) => ({ width: w, gap: 8, transform: [{ scale: pressed ? 0.98 : 1 }] })}>
        <View style={{ padding: 3, borderRadius: 17, borderWidth: 2, borderColor: on ? p.ornament : 'transparent' }}>
          <View pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden aria-hidden style={{ height: h, borderRadius: 12, overflow: 'hidden', backgroundColor: look.background, borderWidth: StyleSheet.hairlineWidth, borderColor: withAlpha(p.foreground, 0.2) }}>
            <DesignContext.Provider value={id}>{id === 'gilding' ? <GildingSketch w={w - 10} p={look} /> : <ArchesSketch w={w - 10} p={look} />}</DesignContext.Provider>
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <CheckMark checked={on} palette={p} radio size={18} />
          <Text style={{ color: p.foreground, fontSize: 17, lineHeight: 28, fontFamily: on ? 'ReaderNaskhBold' : 'ReaderNaskhSemibold' }}>{t(`settings.design.${id}.label`)}</Text>
        </View>
        <Text style={{ color: p.mutedForeground, fontSize: 12, lineHeight: 18, textAlign: 'center' }}>{t(`settings.design.${id}.detail`)}</Text>
      </Pressable>;
    })}
  </View>;
}

/** Al-Kahf, half way through the mushaf. */
const SURAH = 18, HALF = 0.49;

function GildingSketch({ w, p }: { w: number; p: ReaderPalette }) {
  const { loaded } = useQuranFont(), k = w / COVER.width, { foil, enamel } = gild(p);
  return <View style={{ marginTop: -10 * k }}>
    <Cover width={w} value={HALF} palette={p}>{loaded && <Text style={[calligraphyStyle(46 * k), { color: foil, textAlign: 'center' }]}>{surahNameGlyph(SURAH)}</Text>}</Cover>
    <View style={{ alignSelf: 'center', width: w * 0.56, height: 27, marginTop: -21 * k - 6 }}><Clasp enamel={enamel} /></View>
    <View style={{ paddingHorizontal: 12, paddingTop: 9, gap: 5 }}>{[1, 0.4].map((share) => <Line key={share} p={p} w={w}><Rosette value={share} size={22} palette={p} /></Line>)}</View>
  </View>;
}
function ArchesSketch({ w, p }: { w: number; p: ReaderPalette }) {
  const { loaded } = useQuranFont();
  return <View style={{ padding: 10, gap: 10 }}>
    <ArchPanel palette={p} rise={w * 0.2} contentStyle={{ alignItems: 'center', gap: 8, paddingHorizontal: 8, paddingBottom: 14 }}>
      {loaded && <Text style={[calligraphyStyle(26), { color: p.ornament, textAlign: 'center' }]}>{surahNameGlyph(SURAH)}</Text>}
      <View style={{ width: '62%', height: 20, borderRadius: readerShape.pill, backgroundColor: p.primary }} />
    </ArchPanel>
    <View style={{ paddingHorizontal: 4, gap: 11 }}>{[5, 2].map((done) => <View key={done} style={{ gap: 7 }}>
      <View style={{ height: 5, width: '46%', borderRadius: 3, backgroundColor: withAlpha(p.foreground, 0.55) }} />
      <Beads count={7} done={done} size={7} palette={p} />
    </View>)}</View>
  </View>;
}
const Line = ({ w, p, children }: { w: number; p: ReaderPalette; children: ReactNode }) => <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
  {children}
  <View style={{ gap: 4 }}><View style={{ height: 5, width: w * 0.36, borderRadius: 3, backgroundColor: withAlpha(p.foreground, 0.6) }} /><View style={{ height: 3.5, width: w * 0.24, borderRadius: 2, backgroundColor: withAlpha(p.foreground, 0.3) }} /></View>
</View>;
