import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { SwitchMark } from '@/components/ui';
import { Line } from '@/components/gilding/lines';
import { IconSeal, sheetLine } from '@/components/gilding/sheet';
import { formatList } from '@/i18n';
import type { ReaderPalette } from '../../theme';
import type { ReaderIconName } from '../ui/reader-icon';
import { WordChoice } from '../ui/library-chrome';

/** The lines of the settings, on the page itself: each opens with its figure on a star of leather. */

interface Head { icon?: ReaderIconName; /** What opens it, in place of a figure. */ leading?: ReactNode; title: string; detail?: string; last?: boolean; palette: ReaderPalette }

/** One of two or three ways: its name, and the ways as words under it, the chosen one over a stroke of gold. */
export function ChoiceLine<T extends string>({ icon, leading, title, detail, last, label = title, options, value, onChange, palette: p }: Head & { /** Its name when read out, if it needs more. */ label?: string; options: readonly { value: T; label: string }[]; value: T; onChange: (value: T) => void }) {
  return <View style={[s.choice, { borderColor: sheetLine(p), borderBottomWidth: last ? 0 : 1 }]}>
    {leading ?? (icon && <IconSeal icon={icon} palette={p} />)}
    <View style={{ flex: 1, minWidth: 0 }}>
      <View style={s.beside}>
        <Text style={{ color: p.foreground, fontSize: 19, lineHeight: 31, fontFamily: 'ReaderNaskhBold' }}>{title}</Text>
        <WordChoice options={options} value={value} onChange={onChange} label={label} size={17} palette={p} />
      </View>
      {!!detail && <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 21 }}>{detail}</Text>}
    </View>
  </View>;
}

/** What is on or off. */
export function SwitchLine({ icon, leading, title, detail, last, checked, onChange, palette: p }: Head & { checked: boolean; onChange: (checked: boolean) => void }) {
  return <Line role="switch" leading={leading ?? (icon && <IconSeal icon={icon} on={checked} palette={p} />)} title={title} detail={detail} lines={4} label={title} hint={detail} last={last}
    checked={checked} onPress={() => onChange(!checked)} end={<SwitchMark checked={checked} palette={p} />} palette={p} />;
}

/** What opens a choice of its own: what is chosen now, in gold under its name. */
export function ValueLine({ icon, leading, title, value, last, onPress, palette: p }: Omit<Head, 'detail'> & { value: string; onPress: () => void }) {
  return <Line leading={leading ?? (icon && <IconSeal icon={icon} palette={p} />)} title={title} label={formatList([title, value])} last={last} onPress={onPress} palette={p}>
    <Text numberOfLines={3} style={{ color: p.ornament, fontSize: 15, lineHeight: 23, fontWeight: '600' }}>{value}</Text>
  </Line>;
}

const s = StyleSheet.create({
  choice: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 72, paddingVertical: 10 },
  // The ways go under the name where both do not fit on one line.
  beside: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 14 },
});
