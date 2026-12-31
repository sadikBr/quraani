import { ActivityIndicator, Pressable, StyleSheet, Text as NativeText, View, useWindowDimensions } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { Clasp } from '@/components/gilding/metal';
import { Binding, BINDING, Rosette, type BindingKind } from '@/components/gilding/pieces';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-chrome';
import { SurahName } from '@/features/quran-reader/components/ui/surah-name';
import { gild } from '@/features/quran-reader/gilding';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { surahNameWidth } from '@/features/quran-reader/utils/reader-typography';
import { t } from '@/i18n';
import type { GoalProgressProps } from './goal-card';

/** The surahs a recurring reading returns to, for its binding's title frame. */
export interface VolumeSurahs { numbers: number[]; /** The first one's name. */ name?: string }

/** What a binding has in the middle of its front board: how far along the goal is, or the surah it returns to. */
function Title({ k, percent, surahs, palette: p }: { k: number; percent?: string; surahs?: VolumeSurahs; palette: ReaderPalette }) {
  const { foil } = gild(p);
  if (surahs?.numbers.length === 1 && surahs.name) {
    const [number] = surahs.numbers, room = BINDING.title.width * k;
    return <SurahName number={number} name={surahs.name} size={Math.min(32, Math.floor(40 * room / Math.max(1, surahNameWidth(number, 40))))} color={foil} align="center" />;
  }
  if (surahs) return <Text numberOfLines={1} style={{ color: foil, fontSize: 16, lineHeight: 24, fontWeight: '600' }}>{t('reader.jump.surahCount', { count: surahs.numbers.length })}</Text>;
  return percent ? <NativeText accessible={false} style={{ color: foil, fontSize: 28 * k, lineHeight: 35 * k, fontFamily: 'MarkaziSemiBold' }}>{percent}</NativeText> : null;
}

/** Each end of a portion kept on one line, so that a long one breaks after its arrow. */
const together = (text: string) => text.includes(' ← ') ? text.split(' ← ').map((end) => end.replaceAll(' ', '\u00a0')).join('\u00a0← ') : text;

/**
 * A goal: its binding opened out across the page. Its front board is gilded as
 * far along as the goal is; on its back board, within the frame, are its name, today's portion (and
 * a recurring reading's last days as rosettes), and the way into today's reading.
 */
export function GildedGoal({ name, kind, detail, done, progress, start, muted, label, hint, surahs, disabled = false, onPress, palette: p }: {
  name: string; kind: BindingKind; detail: string; done: boolean; progress?: GoalProgressProps; start?: { label: string; ready: boolean; onPress: () => void };
  muted: boolean; label: string; hint?: string; surahs?: VolumeSurahs; disabled?: boolean; onPress: () => void; palette: ReaderPalette;
}) {
  const width = Math.min(useWindowDimensions().width, 520), k = width / BINDING.width, narrow = width < 350, { foil, hide, hideMuted, enamel, leather } = gild(p);
  const trail = progress?.trail, read = trail?.filter((x) => x === 'done').length ?? 0;
  const value = trail ? read / Math.max(1, trail.length) : progress?.share ?? (progress?.done ?? 0) / Math.max(1, progress?.count ?? 1);
  const { board } = BINDING;
  // Laid from the left, as the binding is drawn: in a right-to-left parent a phone would count `left` from the right.
  return <View style={{ direction: 'ltr', alignSelf: 'center', marginBottom: -8, opacity: muted ? 0.55 : 1 }}>
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityHint={hint} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}>
      <Binding kind={kind} width={width} value={value} palette={p}><Title k={k} percent={progress?.value} surahs={surahs} palette={p} /></Binding>
    </Pressable>
    <View pointerEvents="box-none" style={[s.board, { left: board.x * k, top: board.y * k, width: board.width * k, height: board.height * k, gap: narrow ? 5 : 10 }]}>
      <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden style={{ alignItems: 'center' }}>
        <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: hide, fontSize: narrow ? 18 : 22, lineHeight: narrow ? 28 : 36, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{name}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          {done && <ReaderIcon name="check" color={foil} size={16} />}
          <Text numberOfLines={2} style={{ flexShrink: 1, color: done ? foil : hideMuted, fontSize: narrow ? 13 : 15, lineHeight: narrow ? 19 : 22, textAlign: 'center' }}>{together(detail)}</Text>
        </View>
        {trail && trail.length > 1 && <View style={{ flexDirection: 'row', gap: 2, marginTop: 7 }}>{trail.map((state, i) => <Rosette key={i} value={state === 'done' ? 1 : state === 'partial' ? 0.5 : 0} size={Math.floor((board.width * k - 12) / Math.max(7, trail.length)) - 2} palette={p} base={leather.base} />)}</View>}
      </View>
      {start && <Pressable accessibilityRole="button" accessibilityLabel={start.label} disabled={!start.ready} onPress={start.onPress} hitSlop={6} style={({ pressed }) => [s.start, { height: narrow ? 34 : 40, opacity: pressed ? 0.85 : 1 }]}>
        <Clasp enamel={enamel} />
        {start.ready ? <Text style={{ color: gild(p).onEnamel, fontSize: 16, lineHeight: 24, fontWeight: '600' }}>{t('home.now.begin')}</Text> : <ActivityIndicator size="small" color={gild(p).onEnamel} />}
      </Pressable>}
    </View>
  </View>;
}

const s = StyleSheet.create({
  board: { position: 'absolute', direction: 'rtl', alignItems: 'center', justifyContent: 'center' },
  start: { minWidth: 116, paddingHorizontal: 28, alignItems: 'center', justifyContent: 'center' },
});
