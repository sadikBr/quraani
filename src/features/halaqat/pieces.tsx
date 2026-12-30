import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { Stone } from '@/components/gilding/metal';
import { sheetLine } from '@/components/gilding/sheet';
import { ReaderIcon, type ReaderIconName } from '@/features/quran-reader/components/ui/reader-icon';
import type { Material } from '@/features/quran-reader/gilding';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { t } from '@/i18n';
import { ATTENDANCE, type Attendance, type Grade } from './model';

/** What the pages of a halaqa are made of, beside its circle and its lawh. */

const enamel = (base: string, dark: string, light: string): Material => ({ base, dark, light });
const GREEN = enamel('#17734A', '#04190F', '#C4EFD8'), AMBER = enamel('#B8690E', '#2B1602', '#FFE2B4'), RED = enamel('#A9261F', '#280604', '#FFCFC8');
/** The grades and the attendance as enamels, the same on every theme, as a teacher's marks are. */
const GRADES_IN: Record<Grade, Material> = { excellent: GREEN, good: enamel('#1C5C94', '#04142A', '#C6E0FA'), fair: AMBER, repeat: RED };
const ATTENDANCE_IN: Record<Attendance, Material> = { present: GREEN, late: AMBER, excused: enamel('#64707F', '#12171D', '#E2E8EE'), absent: RED };
export const GradeGem = ({ grade, size }: { grade: Grade; size: number }) => <Stone size={size} enamel={GRADES_IN[grade]} />;
export const AttendanceGem = ({ attendance, size }: { attendance: Attendance; size: number }) => <Stone size={size} enamel={ATTENDANCE_IN[attendance]} />;

/** A grade: its stone, and its name beside it. */
export function GradeMark({ grade, label, palette: p }: { grade: Grade; label?: string; palette: ReaderPalette }) {
  return <View style={s.mark}><GradeGem grade={grade} size={17} /><Text numberOfLines={1} style={{ color: p.foreground, fontSize: 14, lineHeight: 22, fontWeight: '600' }}>{label ?? t(`halaqat.grades.${grade}`)}</Text></View>;
}

/** Whether a student came: four words in a row, each with the place for its stone; the chosen one has it. */
export function AttendancePicker({ value, onChange, palette: p, name }: { value: Attendance | undefined; onChange: (value: Attendance) => void; palette: ReaderPalette; name: string }) {
  return <View accessibilityRole="radiogroup" accessibilityLabel={t('halaqat.attendance.label', { name })} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
    {ATTENDANCE.map((option) => {
      const on = option === value;
      return <Pressable key={option} accessibilityRole="radio" accessibilityLabel={t(`halaqat.attendance.${option}`)} accessibilityState={{ checked: on }} aria-checked={on} onPress={() => onChange(option)} hitSlop={{ top: 4, bottom: 4, left: 3, right: 3 }}
        style={({ pressed }) => [s.option, { opacity: pressed ? 0.6 : 1 }]}>
        {on ? <AttendanceGem attendance={option} size={18} /> : <View style={[s.socket, { borderColor: p.mutedForeground }]} />}
        <Text numberOfLines={1} style={{ color: on ? p.foreground : p.mutedForeground, fontSize: 14, lineHeight: 21, fontWeight: on ? '700' : '500' }}>{t(`halaqat.attendance.${option}`)}</Text>
      </Pressable>;
    })}
  </View>;
}

/** A line of a list, on the page itself: what marks it, its name in Naskh and a line under it, and what stands at its end. A hairline under it, unless it is the last. */
export function Line({ leading, title, detail, children, end, action, last, label, hint, role = 'button', disabled, onPress, palette: p }: {
  leading?: ReactNode; title: string; detail?: string; /** More under the detail. */ children?: ReactNode; end?: ReactNode; /** What a tap does, in gold, in place of the chevron. */ action?: string; last?: boolean;
  label?: string; hint?: string; role?: 'button' | 'link'; disabled?: boolean; onPress?: () => void; palette: ReaderPalette;
}) {
  const body = <>
    {leading}
    <View style={{ flex: 1, minWidth: 0 }}>
      <Text numberOfLines={1} style={{ color: p.foreground, fontSize: 19, lineHeight: 31, fontFamily: 'ReaderNaskhBold' }}>{title}</Text>
      {!!detail && <Text numberOfLines={2} style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 21 }}>{detail}</Text>}
      {children}
    </View>
    {end}
    {action ? <Text style={{ color: p.ornament, fontSize: 15.5, lineHeight: 24, fontWeight: '700' }}>{action}</Text> : onPress && <ReaderIcon name="chevron" color={p.mutedForeground} size={16} />}
  </>;
  const style = [s.line, { borderColor: sheetLine(p), borderBottomWidth: last ? 0 : 1 }];
  return onPress ? <Pressable accessibilityRole={role} accessibilityLabel={label} accessibilityHint={hint} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={({ pressed }) => [style, { opacity: disabled ? 0.5 : pressed ? 0.6 : 1 }]}>{body}</Pressable>
    : <View style={style}>{body}</View>;
}

/** Something to do beside the main thing: an icon and a word, in gold. */
export function WordButton({ icon, children, label, tone, disabled, onPress, palette: p }: { icon?: ReaderIconName; children: string; label?: string; tone?: string; disabled?: boolean; onPress: () => void; palette: ReaderPalette }) {
  const color = tone ?? p.ornament;
  return <Pressable accessibilityRole="button" accessibilityLabel={label ?? children} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} hitSlop={6} style={({ pressed }) => [s.word, { opacity: disabled ? 0.45 : pressed ? 0.6 : 1 }]}>
    {icon && <ReaderIcon name={icon} color={color} size={16} />}<Text style={{ color, fontSize: 15.5, lineHeight: 24, fontWeight: '600' }}>{children}</Text>
  </Pressable>;
}
/** A line of words under what hangs from a page's head. */
export const Under = ({ children, palette: p }: { children: string; palette: ReaderPalette }) => <Text style={{ color: p.mutedForeground, fontSize: 14.5, lineHeight: 23, textAlign: 'center' }}>{children}</Text>;

const s = StyleSheet.create({
  mark: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36 },
  socket: { width: 16, height: 16, margin: 1, borderRadius: 8, borderWidth: 1.2, opacity: 0.55 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 72, paddingVertical: 10 },
  word: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, minHeight: 40 },
});
