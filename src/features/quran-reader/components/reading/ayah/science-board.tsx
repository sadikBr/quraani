import { Fragment } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg from 'react-native-svg';
import { ArabicText as Text } from '@/components/arabic-text';
import { Fillet, useSize } from '@/components/gilding/metal';
import { Leather } from '@/components/gilding/pieces';
import { t } from '@/i18n';
import { readerElevation, withAlpha } from '../../../design';
import { gild } from '../../../gilding';
import type { ReaderPalette } from '../../../theme';
import type { Science, ScienceGroup } from './sciences';

/** Names on one line, at most; more go on to the next, shared out evenly. */
const ACROSS = 4;
function linesOf(sciences: Science[]): Science[][] {
  const lines = Math.ceil(sciences.length / ACROSS), across = Math.ceil(sciences.length / lines);
  return Array.from({ length: lines }, (_, i) => sciences.slice(i * across, (i + 1) * across));
}

/**
 * The ayah's sciences in the gilding design: one board of leather ruled in gold as a manuscript's
 * table is, a band for each group under its name in gold, and in it the names of what it opens.
 * Only what the ayah has is there. The counterpart of `Arcade`.
 */
export function ScienceBoard({ groups, palette: p, onOpen }: {
  groups: { group: ScienceGroup; sciences: Science[] }[]; palette: ReaderPalette; onOpen: (science: Science) => void;
}) {
  const { size, onLayout } = useSize(), { foil, hide } = gild(p), rule = withAlpha(foil, 0.5);
  return <View onLayout={onLayout} style={[{ borderRadius: 8, padding: 11 }, readerElevation(2, p)]}>
    <Leather palette={p} style={{ borderRadius: 8 }} />
    {size && <Svg aria-hidden width={size.width} height={size.height} style={{ position: 'absolute', left: 0, top: 0 }}><Fillet w={size.width} h={size.height} radius={8} inset={6} color={foil} /></Svg>}
    {groups.filter(({ sciences }) => sciences.length).map(({ group, sciences }, i) => <View key={group.id} style={i > 0 && { borderTopWidth: 1, borderColor: rule }}>
      <Text accessibilityRole="header" maxFontSizeMultiplier={1.4} style={[s.group, { color: foil }]}>{t(`reader.sciences.groups.${group.id}`)}</Text>
      {linesOf(sciences).map((line, n) => <View key={n} style={s.line}>
        {line.map((science, j) => <Fragment key={science}>
          {j > 0 && <View aria-hidden style={[s.rule, { backgroundColor: rule }]} />}
          <Pressable accessibilityRole="button" accessibilityLabel={t(`reader.sciences.names.${science}`)} accessibilityHint={t(`reader.sciences.hints.${science}`)} onPress={() => onOpen(science)}
            style={({ pressed }) => [s.science, { backgroundColor: pressed ? withAlpha(hide, 0.14) : 'transparent' }]}>
            <Text maxFontSizeMultiplier={1.4} style={[s.name, { color: hide }]}>{t(`reader.sciences.names.${science}`)}</Text>
          </Pressable>
        </Fragment>)}
      </View>)}
    </View>)}
  </View>;
}

const s = StyleSheet.create({
  group: { fontSize: 16, lineHeight: 26, fontFamily: 'ReaderNaskhBold', textAlign: 'center', paddingTop: 10 },
  line: { flexDirection: 'row', alignItems: 'stretch', paddingBottom: 6 },
  rule: { width: 1, marginVertical: 15 },
  // As wide as its name asks, and a share of what is left.
  science: { flexGrow: 1, flexShrink: 1, minHeight: 50, paddingHorizontal: 5, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 17, lineHeight: 25, fontFamily: 'ReaderNaskhSemibold', textAlign: 'center' },
});
