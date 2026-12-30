import { useRef, type PropsWithChildren, type ReactNode, type RefObject } from 'react';
import { AccessibilityInfo, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { ArabicText as Text } from '@/components/arabic-text';
import { AnimatedSafeAreaView, GestureDetector, GestureHandlerRootView, useSwipeToClose } from '@/components/swipe-to-close';
import { khatam } from '@/components/craft/art';
import { PageBar, SheetGrabber, SheetTitle, page } from '@/components/craft/page';
import { ArchPanel } from '@/components/craft/panels';
import { OnSurface } from '@/components/craft/surface';
import { OnLeather } from '@/components/gilding/boards';
import { useGroundPalette } from '@/components/gilding/context';
import { Leather } from '@/components/gilding/pieces';
import { useReadingPreferences } from '../quran-reader/state/reading-preferences-provider';
import { IconButton, type ReaderIconName } from '../quran-reader/components/ui/reader-chrome';
import { readerElevation, readerLayout, readerShape, withAlpha } from '../quran-reader/design';
import { Button } from '@/components/ui';
import type { AyahSpan, ReadingPlan, SequentialPlan } from './types';
import type { PlanIndex } from './engine';
import { formatList, t } from '@/i18n';


/**
 * A goal's page: the way back to the goals and its settings, its name in Naskh with what it is
 * doing (reading, memorizing, paused…) and its riwayah, then the goal itself.
 */
export function DetailScreen({ plan, onBack, onSettings, hero, children }: PropsWithChildren<{ plan: ReadingPlan; onBack: () => void; onSettings: () => void; /** What hangs from the head of the page. */ hero?: ReactNode }>) {
  const { palette: p } = useReadingPreferences();
  const settings = <IconButton name="settings" label={t('plans.detail.settings')} palette={p} onPress={onSettings} />;
  return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar flush title={plan.name} palette={p} back={{ label: t('plans.back'), onPress: onBack }} actions={settings} />
    <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      {hero}
      <View style={[page.content, { gap: 26, paddingTop: hero ? 24 : 18 }]}><OnSurface>{children}</OnSurface></View>
    </ScrollView>
  </SafeAreaView>;
}

/** How much of each of the thirty ajza' a set of ayahs covers (0 to 1). */
export function juzShares(index: PlanIndex, spans: AyahSpan[]) {
  return index.juzs.slice(0, -1).map((start, i) => {
    const end = index.juzs[i + 1];
    return spans.reduce((n, r) => n + Math.max(0, Math.min(end, r.end) - Math.max(start, r.start)), 0) / (end - start);
  });
}

/**
 * The mushaf as a ring of thirty stars, one a juz', read from the top and onwards to the left as
 * the pages turn. A star fills with gold as its juz' is done (`done`, 0 to 1); `held` (0 to 1)
 * draws a juz' that is the goal's to go through, outlined in gold while it waits (what is
 * memorized and not yet revised); the juz' one is in is ringed. What the ring stands for is
 * written in its middle (`children`); `label` says it all aloud, and with `percent` (what the
 * middle shows) the ring is read as a progress bar.
 */
export function JuzRing({ done, held, current, size = 244, label, percent, children }: { done: number[]; held?: number[]; current?: number; size?: number; label: string; percent?: number; children?: ReactNode }) {
  const { palette: p } = useReadingPreferences();
  const c = size / 2, radius = c - 13, a = size > 220 ? 5.2 : 4.4;
  const star = (i: number) => { const angle = -Math.PI / 2 - (i * 2 * Math.PI) / 30; return { x: c + radius * Math.cos(angle), y: c + radius * Math.sin(angle) }; };
  return <View accessible accessibilityRole={percent === undefined ? 'image' : 'progressbar'} accessibilityLabel={label}
    accessibilityValue={percent === undefined ? undefined : { min: 0, max: 100, now: percent }} style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <Svg width={size} height={size} style={StyleSheet.absoluteFill} aria-hidden>
      <Circle cx={c} cy={c} r={radius} fill="none" stroke={withAlpha(p.ornament, 0.3)} strokeWidth={1} />
      <Circle cx={c} cy={c} r={radius - 19} fill="none" stroke={withAlpha(p.ornament, 0.18)} strokeWidth={1} strokeDasharray="1 5" strokeLinecap="round" />
      {Array.from({ length: 30 }, (_, i) => {
        const { x, y } = star(i), share = Math.min(1, done[i] ?? 0), mine = held ? Math.min(1, held[i] ?? 0) : 1;
        const full = share >= 0.999;
        // A juz' begun is washed with gold as far as it is done; one not the goal's stays a faint outline.
        const fill = full ? p.ornament : share > 0 ? withAlpha(p.ornament, 0.2 + 0.55 * share) : mine > 0 && held ? withAlpha(p.ornament, 0.12) : p.card;
        const stroke = mine > 0 ? withAlpha(p.ornament, full || held ? 0.95 : 0.6) : withAlpha(p.mutedForeground, 0.35);
        // A juz' that is not the goal's is drawn smaller, so the ring shows at a glance what the goal goes through.
        return <Path key={i} d={khatam(x, y, mine > 0 ? a : a * 0.62)} fill={fill} stroke={stroke} strokeWidth={1} strokeLinejoin="round" />;
      })}
      {current !== undefined && current >= 0 && <Circle cx={star(current).x} cy={star(current).y} r={a * 2.2} fill="none" stroke={p.primary} strokeWidth={1.6} />}
    </Svg>
    <View style={{ alignItems: 'center', maxWidth: size - 70 }}>{children}</View>
  </View>;
}

/**
 * A goal's progress seen through an arched window: the ring (`figure`), then a word for where
 * the goal stands, a line under it, and its figures (`stats`) at the foot.
 */
export function HeroPanel({ figure, title, detail, stats, children }: { figure: ReactNode; title: string; detail?: string; stats?: ReactNode; children?: ReactNode }) {
  const { palette: p } = useReadingPreferences();
  return <ArchPanel palette={p} rise={46} contentStyle={d.hero}>
    {figure}
    <Text accessibilityRole="header" style={{ color: p.foreground, fontSize: 22, lineHeight: 36, fontFamily: 'ReaderNaskhBold', textAlign: 'center', marginTop: 6 }}>{title}</Text>
    {!!detail && <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 22, textAlign: 'center' }}>{detail}</Text>}
    {children}
    {stats && <View style={[d.heroStats, { borderColor: withAlpha(p.ornament, 0.3) }]}>{stats}</View>}
  </ArchPanel>;
}

/** One of a hero's figures: what it is, then its value. */
export function HeroStat({ label, value }: { label: string; value: string }) {
  const { palette: p } = useReadingPreferences();
  return <View style={[d.grow, { alignItems: 'center', gap: 2 }]}>
    <Text numberOfLines={1} style={{ color: p.mutedForeground, fontSize: 12 }}>{label}</Text>
    <Text numberOfLines={1} style={{ color: p.foreground, fontSize: 16, lineHeight: 26, fontFamily: 'ReaderNaskhBold' }}>{value}</Text>
  </View>;
}

/** How far a khatma or a daily wird has gone in its round: its portions, its share, and each juz' of it. */
export function roundFigures(plan: SequentialPlan, index?: PlanIndex) {
  const finished = plan.cycle.sessions.filter(s => s.end <= plan.cycle.cursor).length;
  const total = plan.cycle.sessions.length;
  const fraction = Math.max(0, Math.min(1, (plan.cycle.cursor - plan.cycle.start) / Math.max(1, plan.totalAyahs - plan.cycle.start)));
  // Do not show 100% before the final ayah is actually completed.
  const percent = fraction === 1 ? 100 : Math.floor(fraction * 100);
  const read = index ? juzShares(index, [{ start: plan.cycle.start, end: plan.cycle.cursor }]) : [];
  const round = index ? juzShares(index, [{ start: plan.cycle.start, end: plan.totalAyahs }]) : undefined;
  const current = index && plan.cycle.cursor < plan.totalAyahs ? index.juzs.findIndex((start, i) => start <= plan.cycle.cursor && plan.cycle.cursor < index.juzs[i + 1]) : undefined;
  return { finished, total, fraction, percent, read, held: round?.some(x => x < 1) ? round : undefined, current,
    label: formatList([t('plans.detail.hero.progressLabel'), t('plans.percent', { percent }), t('plans.detail.hero.cycle', { cycle: plan.cycle.number })]) };
}

/** Primary actions are the `default` Button; the rest are `ghost` (destructive ones in `destructive` text). */
export function DetailAction({ label, onPress, icon, primary = false, disabled = false, destructive = false }: { label: string; onPress: () => void; icon?: ReaderIconName; primary?: boolean; disabled?: boolean; destructive?: boolean }) {
  const { palette: p } = useReadingPreferences();
  return <Button variant={primary ? 'default' : 'ghost'} size={primary ? 'lg' : 'default'} icon={icon} disabled={disabled} onPress={onPress} block tone={destructive ? p.destructive : undefined}>{label}</Button>;
}

function SheetHead({ onClose, closeRef }: { onClose: () => void; closeRef: RefObject<View | null> }) {
  const { palette } = useReadingPreferences(), p = useGroundPalette(palette);
  return <View style={{ paddingHorizontal: 16, paddingBottom: 12 }}>
    <Leather palette={palette} /><View aria-hidden style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 1.8, backgroundColor: p.ornament }} />
    <SheetGrabber palette={p} />
    <View style={{ paddingTop: 8 }}><SheetTitle title={t('plans.detail.settings')} palette={p} onClose={onClose} closeLabel={t('common.close')} closeRef={closeRef} /></View>
  </View>;
}

/** A goal's settings, in a sheet: its title in Naskh and the way to close it, then the settings. */
export function PlanSettingsSheet({ onClose, children }: PropsWithChildren<{ onClose: () => void }>) {
  const { palette } = useReadingPreferences();
  const close = useRef<View>(null);
  const swipe = useSwipeToClose(onClose);
  return <Modal transparent visible statusBarTranslucent navigationBarTranslucent animationType="slide" onRequestClose={onClose}
    onShow={() => { if (Platform.OS === 'web') close.current?.focus(); else if (close.current) AccessibilityInfo.sendAccessibilityEvent(close.current, 'focus'); }}>
    <GestureHandlerRootView style={{ flex: 1 }}>
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: palette.overlay }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'flex-end', alignItems: 'center' }}>
        <Pressable style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel={t('plans.detail.closeSettings')} onPress={onClose} />
        <GestureDetector gesture={swipe.gesture}><AnimatedSafeAreaView edges={['bottom']} accessibilityViewIsModal onAccessibilityEscape={onClose} onLayout={swipe.onSheetLayout} style={[d.sheet, { backgroundColor: palette.background, borderColor: palette.border }, readerElevation(4, palette), swipe.sheetStyle]} {...(Platform.OS === 'web' ? { dir: 'rtl' } : {})}>
          {/* In the gilding design, headed by leather closed by a line of gold, as the pages are. */}
          <View onLayout={swipe.onHeaderLayout} style={{ backgroundColor: palette.background, borderBottomWidth: 0 }}>
            <OnLeather><SheetHead onClose={onClose} closeRef={close} /></OnLeather>
          </View>
          <GestureDetector gesture={swipe.scrollGesture}><ScrollView {...swipe.scrollProps} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingTop: 10, gap: 18 }}>{children}</ScrollView></GestureDetector>
        </AnimatedSafeAreaView></GestureDetector>
      </KeyboardAvoidingView>
    </SafeAreaView>
    </GestureHandlerRootView>
  </Modal>;
}

export const d = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  grow: { flex: 1, minWidth: 0 },
  state: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, height: 26, borderRadius: readerShape.pill },
  dot: { width: 7, height: 7, borderRadius: 4 },
  hero: { alignItems: 'center', gap: 2, paddingTop: 52, paddingHorizontal: 18, paddingBottom: 18 },
  heroStats: { flexDirection: 'row', alignSelf: 'stretch', gap: 12, marginTop: 14, paddingTop: 14 },
  sheet: { width: '100%', maxWidth: readerLayout.maxWidth, maxHeight: '90%', borderTopLeftRadius: readerShape.sheet, borderTopRightRadius: readerShape.sheet, borderWidth: StyleSheet.hairlineWidth, borderBottomWidth: 0, overflow: 'hidden' },
});
