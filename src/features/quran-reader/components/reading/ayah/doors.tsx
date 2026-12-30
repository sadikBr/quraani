import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { Door, DOOR } from '@/components/gilding/pieces';
import { t } from '@/i18n';
import { withAlpha } from '../../../design';
import { gild } from '../../../gilding';
import type { ReaderPalette } from '../../../theme';
import type { Science, ScienceGroup } from './sciences';

/** The middle door is larger than those at its sides, as in the front of a mosque. */
const MIDDLE = 1.1, GAP = 7, LARGEST = 132;

/** The ayah's sciences in the gilding design: a door of tooled leather for each group, its name in gold under the arch and below it what it opens. Only what the ayah has is there. The counterpart of `Arcade`. */
export function Doors({ groups, palette: p, onOpen }: {
  groups: { group: ScienceGroup; sciences: Science[] }[]; palette: ReaderPalette; onOpen: (science: Science) => void;
}) {
  const [width, setWidth] = useState(0), { foil, hide } = gild(p);
  const shown = groups.filter(({ sciences }) => sciences.length), count = shown.length, three = count === 3;
  const side = Math.min(LARGEST, (width - GAP * (count - 1)) / (three ? 2 + MIDDLE : Math.max(1, count)));
  return <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)} style={s.doors}>
    {width > 0 && shown.map(({ group, sciences }, i) => {
      const w = Math.floor(side * (three && i === 1 ? MIDDLE : 1)), size = Math.max(11.5, Math.min(16.5, w * 0.128));
      return <Door key={group.id} width={w} palette={p}>
        <Text accessibilityRole="header" maxFontSizeMultiplier={1.1} style={[s.name, { color: foil, fontSize: size - 1.5, lineHeight: 23, fontFamily: 'ReaderNaskhBold' }]}>{t(`reader.sciences.groups.${group.id}`)}</Text>
        <View aria-hidden style={{ alignSelf: 'center', width: w * 0.3, height: 1, marginTop: 5, backgroundColor: withAlpha(foil, 0.6) }} />
        <View style={s.names}>{sciences.map((science) => <Pressable key={science} accessibilityRole="button" accessibilityLabel={t(`reader.sciences.names.${science}`)} accessibilityHint={t(`reader.sciences.hints.${science}`)}
          onPress={() => onOpen(science)} style={({ pressed }) => [s.science, { maxHeight: w * (DOOR.opening.height / DOOR.width) / 3, backgroundColor: pressed ? withAlpha(hide, 0.14) : 'transparent' }]}>
          <Text maxFontSizeMultiplier={1.15} style={[s.name, { color: hide, fontSize: size, lineHeight: size * 1.5, fontFamily: 'ReaderNaskhSemibold' }]}>{t(`reader.sciences.names.${science}`)}</Text>
        </Pressable>)}</View>
      </Door>;
    })}
  </View>;
}

const s = StyleSheet.create({
  doors: { flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', gap: GAP },
  names: { flex: 1, justifyContent: 'center', paddingTop: 2 },
  science: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 6 },
  name: { textAlign: 'center' },
});
