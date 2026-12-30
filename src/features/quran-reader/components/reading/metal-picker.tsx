import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { MetalContext } from '@/components/gilding/context';
import { Picture, Relief, Rosette } from '@/components/gilding/pieces';
import { pictures } from '@/components/gilding/pictures';
import { t } from '@/i18n';
import { gild } from '../../gilding';
import { metalChoices, type MetalChoice, type ReaderPalette } from '../../theme';

const DISC = 68, ROSETTE = 50;

/** What the gilding is laid in: as each theme has it, or gold, silver or rose gold in them all. Each is shown as a gilded rosette on the leather; the first has petals of all three. */
export function MetalPicker<T extends MetalChoice = MetalChoice>({ metal, choices = metalChoices as readonly MetalChoice[] as readonly T[], onChange, palette: p }: { metal: T; choices?: readonly T[]; onChange: (metal: T) => void; palette: ReaderPalette }) {
  return <View accessibilityRole="radiogroup" accessibilityLabel={t('settings.metal.title')} style={{ flexDirection: 'row', justifyContent: 'space-between', maxWidth: 420, width: '100%', alignSelf: 'center' }}>
    {choices.map((id) => {
      const on = id === metal, label = t(`settings.metal.${id as MetalChoice}`);
      return <Pressable key={id} accessibilityRole="radio" accessibilityLabel={label} accessibilityState={{ checked: on }} aria-checked={on} onPress={() => onChange(id)}
        style={({ pressed }) => ({ flex: 1, alignItems: 'center', gap: 6, transform: [{ scale: pressed ? 0.96 : 1 }] })}>
        <View pointerEvents="none" style={{ padding: 3, borderRadius: DISC, borderWidth: 2, borderColor: on ? p.ornament : 'transparent' }}>
          <View style={{ width: DISC, height: DISC, borderRadius: DISC / 2, backgroundColor: gild(p).leather.base, alignItems: 'center', justifyContent: 'center' }}>
            <View style={StyleSheet.absoluteFill}><Relief pair={pictures.disc} material={gild(p).leather} /></View>
            {id === 'theme' ? <View>
              <In metal="silver"><Rosette value={1} size={ROSETTE} palette={p} base={gild(p).leather.base} /></In>
              <In metal="copper"><Picture source={pictures.rosette.gold[6]} /></In>
              <In metal="gold"><Picture source={pictures.rosette.gold[2]} /></In>
            </View> : <In metal={id}><Rosette value={1} size={ROSETTE} palette={p} base={gild(p).leather.base} /></In>}
          </View>
        </View>
        <Text numberOfLines={2} style={{ color: on ? p.foreground : p.mutedForeground, fontSize: 14, lineHeight: 20, fontWeight: on ? '700' : '500', textAlign: 'center' }}>{label}</Text>
      </Pressable>;
    })}
  </View>;
}
const In = ({ metal, children }: { metal: 'gold' | 'silver' | 'copper'; children: ReactNode }) => <MetalContext.Provider value={metal}>{children}</MetalContext.Provider>;
