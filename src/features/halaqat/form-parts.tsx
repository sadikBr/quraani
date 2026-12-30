import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { ON_GOLD } from '@/components/gilding/metal';
import { GOAL, Picture } from '@/components/gilding/pieces';
import { pictures } from '@/components/gilding/pictures';
import { ArabicText as Text } from '@/components/arabic-text';
import { khatam } from '@/components/craft/art';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { useBoardWidth } from '@/features/practice/pieces';
import { withAlpha } from '@/features/quran-reader/design';
import { gild } from '@/features/quran-reader/gilding';
import { rtlInput } from '@/lib/ui-text-alignment';
import { WEEKDAYS } from '@/features/plans/recurring';
import { t } from '@/i18n';
import { NAME_LIMIT, REMINDER_LEADS, type ReminderLead } from './model';
import { HalaqaBoard, type Seat } from './ring';

/** The halaqa's name, written in the middle of its circle on its board, as its pages show it. */
export function NameBoard({ seats, value, onChange, palette: p }: { seats: Seat[]; value: string; onChange: (value: string) => void; palette: ReaderPalette }) {
  const k = useBoardWidth() / GOAL.width, { foil, hideMuted } = gild(p), long = value.length > 16;
  return <HalaqaBoard seats={seats} palette={p}>
    <Text style={{ color: hideMuted, fontSize: 15, lineHeight: 22 }}>{t('halaqat.form.name')}</Text>
    <TextInput accessibilityLabel={t('halaqat.form.name')} value={value} onChangeText={(text) => onChange(text.replace(/\n/g, ' '))} placeholder={t('halaqat.form.namePlaceholder')} placeholderTextColor={withAlpha(hideMuted, 0.6)} maxLength={NAME_LIMIT} multiline numberOfLines={3} submitBehavior="blurAndSubmit" returnKeyType="done" selectionColor={foil}
      style={{ width: 144 * k, minHeight: 44 * k, maxHeight: 96 * k, padding: 0, color: foil, fontSize: long ? 20 : 25, lineHeight: long ? 31 : 39, fontFamily: 'ReaderNaskhBold', textAlign: 'center', textAlignVertical: 'center', writingDirection: 'rtl' }} />
  </HalaqaBoard>;
}

/** A name written on the page itself, over a line of gold. */
export function InkField({ label, hint, value, onChange, placeholder, autoComplete, onSubmit, palette: p }: { label: string; hint?: string; value: string; onChange: (value: string) => void; placeholder?: string; autoComplete?: 'name'; onSubmit?: () => void; palette: ReaderPalette }) {
  return <View style={{ gap: 2 }}>
    <Text style={{ color: p.mutedForeground, fontSize: 15, lineHeight: 23, fontWeight: '600' }}>{label}</Text>
    <TextInput accessibilityLabel={label} accessibilityHint={hint} value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={withAlpha(p.mutedForeground, 0.6)} maxLength={NAME_LIMIT} selectionColor={p.primary} returnKeyType="done"
      autoCapitalize="words" autoComplete={autoComplete} textContentType={autoComplete} onSubmitEditing={onSubmit} style={[s.name, { color: p.foreground, borderColor: withAlpha(p.ornament, 0.7) }]} />
    {!!hint && <Text style={{ marginTop: 4, color: p.mutedForeground, fontSize: 14, lineHeight: 21 }}>{hint}</Text>}
  </View>;
}

/**
 * The days of the week as an arcade of seven arches, from the reading start: a day the halaqa
 * meets on is a dark arch, its letter in gold; the others are drawn in a line, to be chosen.
 */
export function DayArcade({ days, onChange, palette: p }: { days: number[]; onChange: (days: number[]) => void; palette: ReaderPalette }) {
  return <View style={s.stars}>{WEEKDAYS.map((day) => {
    const on = days.includes(day.value);
    return <Pressable key={day.value} accessibilityRole="checkbox" accessibilityLabel={day.label} accessibilityState={{ checked: on }} aria-checked={on} hitSlop={{ top: 4, bottom: 4 }}
      onPress={() => onChange(on ? days.filter((d) => d !== day.value) : [...days, day.value].sort((a, b) => a - b))} style={({ pressed }) => ({ flex: 1, alignItems: 'center', gap: 4, opacity: pressed ? 0.6 : 1 })}>
      <View style={s.star}>
        <View style={StyleSheet.absoluteFill}><Picture source={on ? pictures.goldStar : pictures.khatam.gold} /></View>
        <Text style={{ color: on ? ON_GOLD : p.mutedForeground, fontSize: 19, lineHeight: 28, fontFamily: 'ReaderNaskhBold' }}>{day.short}</Text>
      </View>
      <Text numberOfLines={1} style={{ color: on ? p.foreground : p.mutedForeground, fontSize: 12.5, lineHeight: 18 }}>{t(`halaqat.form.dayNames.${day.value}`)}</Text>
    </Pressable>;
  })}</View>;
}

/**
 * When the reminder comes, as a thread running up to the session: from two hours before it (at
 * the reading start) to its start, a star. The chosen bead is gold, haloed.
 */
export function LeadTrack({ value, onChange, palette: p }: { value: ReminderLead; onChange: (lead: ReminderLead) => void; palette: ReaderPalette }) {
  const stops = [...REMINDER_LEADS].reverse();
  const inset = `${50 / stops.length}%` as const;
  return <View accessibilityRole="radiogroup" accessibilityLabel={t('halaqat.reminders.lead')} style={s.track}>
    <View style={[s.thread, { backgroundColor: withAlpha(p.ornament, 0.4), start: inset, end: inset }]} />
    {stops.map((lead) => {
      const on = lead === value;
      return <Pressable key={lead} accessibilityRole="radio" accessibilityLabel={t(`halaqat.reminders.leads.${lead}`)} accessibilityState={{ checked: on }} aria-checked={on}
        onPress={() => onChange(lead)} style={({ pressed }) => [s.stop, { opacity: pressed ? 0.7 : 1 }]}>
        <Svg width={26} height={26} aria-hidden>
          {on && <Circle cx={13} cy={13} r={11.5} fill={p.card} stroke={withAlpha(p.ornament, 0.55)} strokeWidth={1} />}
          {lead === 0
            ? <Path d={khatam(13, 13, on ? 5.6 : 4.6)} fill={on ? p.ornament : p.card} stroke={p.ornament} strokeWidth={1.1} strokeLinejoin="round" />
            : <Circle cx={13} cy={13} r={on ? 7 : 5.5} fill={on ? p.ornament : p.card} stroke={p.ornament} strokeWidth={1.2} />}
        </Svg>
        <Text numberOfLines={1} style={{ color: on ? p.foreground : p.mutedForeground, fontSize: 12.5, lineHeight: 18, fontWeight: on ? '700' : '400', textAlign: 'center' }}>
          {t(`halaqat.reminders.short.${lead}`)}
        </Text>
      </Pressable>;
    })}
  </View>;
}

const s = StyleSheet.create({
  name: { minHeight: 52, borderBottomWidth: 1.4, paddingHorizontal: 0, paddingVertical: 4, fontSize: 23, fontFamily: 'ReaderNaskhBold', ...rtlInput },
  stars: { flexDirection: 'row', marginHorizontal: -4 },
  // As large as seven of them have room for.
  star: { width: '100%', maxWidth: 48, aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  track: { flexDirection: 'row' },
  thread: { position: 'absolute', top: 16.25, height: 1.5 },
  stop: { flex: 1, minWidth: 0, alignItems: 'center', gap: 4, paddingTop: 4, paddingBottom: 2 },
});
