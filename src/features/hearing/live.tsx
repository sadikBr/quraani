import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, ScrollView, StyleSheet, Text as QuranText, Vibration, View } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { page } from '@/components/craft/page';
import { LeatherBand, LeatherTool } from '@/components/gilding/boards';
import { Stone } from '@/components/gilding/metal';
import { LeatherFoot } from '@/components/gilding/sheet';
import { Progress } from '@/components/ui';
import type { PlanIndex } from '@/features/plans/engine';
import { GradeStone } from '@/features/practice/pieces';
import { placeLabel } from '@/features/practice/session-screen';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-chrome';
import { withAlpha } from '@/features/quran-reader/design';
import { gild } from '@/features/quran-reader/gilding';
import { useQuranFont } from '@/features/quran-reader/hooks/use-quran-font';
import type { Riwayah } from '@/features/quran-reader/riwayat';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { useKeepAwakeWhileShown } from '@/hooks/use-keep-awake-while-shown';
import { t } from '@/i18n';
import { lettersOf, type Followed, type HeardWord, type Stop } from './follow';
import { streakAt } from './results';

const nativeDriver = Platform.OS !== 'web';
/** The words before a stop to take it up again from. */
const LEAD = 3;

/** Whether the phone asks for less motion. */
function useStill() {
  const [still, setStill] = useState(false);
  useEffect(() => { let active = true; void AccessibilityInfo.isReduceMotionEnabled().then((on) => { if (active) setStill(on); }); return () => { active = false; }; }, []);
  return still;
}

/** The microphone as a stone set in gold, in rings that grow with the voice (`level`). */
function Voice({ level, size, palette: p }: { level: Animated.Value; size: number; palette: ReaderPalette }) {
  const { foil, enamel } = gild(p), core = Math.round(size * 0.62);
  return <View aria-hidden style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    {[1, 0.82].map((share, i) => <Animated.View key={share} style={{ position: 'absolute', width: size * share, height: size * share, borderRadius: size, borderWidth: 1.4, borderColor: withAlpha(foil, i ? 0.8 : 0.5), backgroundColor: withAlpha(foil, 0.1),
      transform: [{ scale: level.interpolate({ inputRange: [0, 1], outputRange: [i ? 0.8 : 0.68, 1.04] }) }] }} />)}
    <Stone size={core} enamel={enamel}><ReaderIcon name="mic" color={gild(p).onEnamel} size={Math.round(core * 0.42)} /></Stone>
  </View>;
}

/** The ayahs from the recitation's own words, by ayah. */
export function byAyah(words: readonly HeardWord[]) {
  const list: { ayah: number; words: { word: HeardWord; at: number }[] }[] = [];
  words.forEach((word, at) => { const last = list[list.length - 1]; if (last?.ayah === word.ayah) last.words.push({ word, at }); else list.push({ ayah: word.ayah, words: [{ word, at }] }); });
  return list;
}

type CellState = 'said' | 'hidden' | 'next' | 'held' | 'shown';
/**
 * One word of the ayah being recited. One not said yet is a blank as long as it is: its text is not
 * on the page at all, so nothing shows before it is said.
 */
const Cell = memo(function Cell({ text, length, state, marked, font, still, palette: p }: { text: string; length: number; state: CellState; marked: boolean; font: string | undefined; still: boolean; palette: ReaderPalette }) {
  const visible = state === 'said' || state === 'shown';
  const [come] = useState(() => new Animated.Value(visible ? 1 : 0));
  useEffect(() => {
    if (!visible) { come.setValue(0); return; }
    if (still) { come.setValue(1); return; }
    const animation = Animated.timing(come, { toValue: 1, duration: 260, easing: Easing.out(Easing.quad), useNativeDriver: nativeDriver });
    animation.start();
    return () => animation.stop();
  }, [come, still, visible]);
  if (!visible) return <View style={[s.blank, { width: 18 + length * 9, borderColor: state === 'held' ? p.destructive : withAlpha(p.ornament, state === 'next' ? 1 : 0.3), borderBottomWidth: state === 'hidden' ? 2 : 3.5 }]} />;
  return <Animated.View style={[s.word, state === 'shown' && { borderBottomWidth: 2, borderColor: p.ornament }, { opacity: come, transform: [{ scale: come.interpolate({ inputRange: [0, 1], outputRange: [0.86, 1] }) }] }]}>
    <QuranText style={[s.text, { paddingHorizontal: 3, fontFamily: font, color: state === 'shown' ? p.ornament : marked ? p.warning : p.foreground }]}>{text}</QuranText>
  </Animated.View>;
});

/**
 * Listening: each word comes as it is said and nothing before it; at a mistake the recitation is
 * held, as a teacher holds it, until the word is said right.
 */
export function Live({ index, followed, level, faint, finishing, riwayah, palette: p, onHint, onAccept, onFinish }: {
  index: PlanIndex; followed: Followed; level: Animated.Value; faint: boolean; finishing: boolean; riwayah: Riwayah; palette: ReaderPalette; onHint: () => void; onAccept: () => void; onFinish: () => void;
}) {
  useKeepAwakeWhileShown('hearing');
  const font = useQuranFont(riwayah), still = useStill();
  const scroll = useRef<ScrollView>(null), tops = useRef(new Map<number, number>()), height = useRef(0);
  const { words, at, stop } = followed;
  const ayahs = useMemo(() => byAyah(words), [words]);
  const now = words[Math.min(at, words.length - 1)].ayah, nth = ayahs.findIndex((a) => a.ayah === now);
  const streak = streakAt(words, at);
  const follow = useCallback(() => { const y = tops.current.get(now); if (y !== undefined) scroll.current?.scrollTo({ y: Math.max(0, y - height.current * 0.35), animated: !still }); }, [now, still]);
  useEffect(follow, [follow]);

  // Felt and seen: a shake at a stop, a tick when it is put right.
  const [shake] = useState(() => new Animated.Value(0));
  const held = stop ? `${stop.from}:${stop.tries}` : '', was = useRef('');
  useEffect(() => {
    const before = was.current; was.current = held;
    if (held === before) return;
    if (Platform.OS === 'android') Vibration.vibrate(held ? [0, 60, 80, 60] : 25);
    if (!held || still) return;
    const animation = Animated.sequence([1, -1, 0.7, -0.7, 0].map((toValue) => Animated.timing(shake, { toValue, duration: 65, useNativeDriver: nativeDriver })));
    animation.start();
    return () => animation.stop();
  }, [held, shake, still]);

  const message = followed.elsewhere !== undefined ? t('hearing.elsewhere', { place: placeLabel(index, followed.elsewhere) }) : followed.lost ? t('hearing.lost') : faint ? t('hearing.silent') : '';
  const marker = (ayah: number) => <QuranText style={{ color: p.ornament }}>{` ${(index.ayahs[ayah] as { marker?: string }).marker ?? ''}`}</QuranText>;
  return <View style={{ flex: 1 }}>
    <LeatherBand palette={p} style={{ paddingTop: 12, gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text style={{ flex: 1, color: gild(p).hide, fontSize: 18, lineHeight: 29, fontFamily: 'ReaderNaskhBold' }}>{t('hearing.ayahOf', { at: nth + 1, count: ayahs.length })}</Text>
        {streak >= 5 && <Text style={{ color: gild(p).foil, fontSize: 15, lineHeight: 23, fontWeight: '600' }}>{t('hearing.streak', { count: streak })}</Text>}
      </View>
      <Progress value={at / words.length} palette={p} label={t('hearing.ayahOf', { at: nth + 1, count: ayahs.length })} />
    </LeatherBand>
    <ScrollView ref={scroll} style={{ flex: 1 }} onLayout={(e) => { height.current = e.nativeEvent.layout.height; }} showsVerticalScrollIndicator={false} contentContainerStyle={[page.content, { gap: 6, paddingBottom: 40 }]}>
      {font.loaded && ayahs.slice(0, nth + 1).map((a) => a.ayah !== now || at >= words.length
        ? <QuranText key={a.ayah} style={[s.text, { textAlign: 'center', fontFamily: font.fontFamily, color: withAlpha(p.foreground, 0.72) }]}>
          {a.words.map(({ word, at: i }) => <QuranText key={i} style={word.slip || word.hinted ? { color: p.warning } : undefined}>{font.display(word.text)}</QuranText>)}
          {marker(a.ayah)}
        </QuranText>
        : <Animated.View key={a.ayah} accessible accessibilityLabel={a.words.some((x) => x.at < at) ? a.words.filter((x) => x.at < at || x.word.hinted).map((x) => x.word.text.trim()).join(' ') : t('hearing.hiddenLabel')}
          onLayout={(e) => { tops.current.set(a.ayah, e.nativeEvent.layout.y); follow(); }}
          style={[s.ayah, { transform: [{ translateX: shake.interpolate({ inputRange: [-1, 1], outputRange: [-9, 9] }) }] }]}>
          {a.words.map(({ word, at: i }) => {
            const inStop = !!stop && stop.kind !== 'unheard' && i >= stop.from && i <= stop.to;
            const state: CellState = i < at ? 'said' : word.hinted ? 'shown' : inStop ? 'held' : i === at ? 'next' : 'hidden';
            return <Cell key={i} text={font.display(word.text.trim())} length={lettersOf(word.text).length} state={state} marked={!!word.slip || !!word.hinted} font={font.fontFamily} still={still} palette={p} />;
          })}
        </Animated.View>)}
    </ScrollView>
    <LeatherFoot palette={p} style={s.foot}>
      {stop && !finishing ? <Held stop={stop} words={words} level={level} font={font.fontFamily} display={font.display} palette={p} onHint={onHint} onAccept={onAccept} onFinish={onFinish} /> : <>
        <Text accessibilityLiveRegion="polite" style={{ color: message ? gild(p).foil : gild(p).hide, fontSize: 15.5, lineHeight: 24, textAlign: 'center', fontWeight: message ? '700' : '400' }}>{finishing ? t('hearing.finishing') : message || t('hearing.listening')}</Text>
        <View style={s.controls}>
          <LeatherTool icon="eye" label={t('hearing.hintLabel')} disabled={finishing} onPress={onHint} palette={p}>{t('hearing.hint')}</LeatherTool>
          <Voice level={level} palette={p} size={104} />
          <LeatherTool icon="stop" disabled={finishing} onPress={onFinish} palette={p}>{t('hearing.finish')}</LeatherTool>
        </View>
      </>}
    </LeatherFoot>
  </View>;
}

/** Held at a mistake: what it is, where to take it up again from, and the ways on. It goes on listening. */
function Held({ stop, words, level, font, display, palette: p, onHint, onAccept, onFinish }: {
  stop: Stop; words: readonly HeardWord[]; level: Animated.Value; font: string | undefined; display: (text: string) => string; palette: ReaderPalette; onHint: () => void; onAccept: () => void; onFinish: () => void;
}) {
  const unheard = stop.kind === 'unheard', { hide, hideMuted, foil } = gild(p);
  const first = words[stop.from], lead = words.slice(Math.max(0, stop.from - LEAD), stop.from).filter((w) => w.ayah === first.ayah);
  const title = stop.tries > 0 ? t('hearing.stop.again') : unheard ? t('hearing.stop.unheard') : stop.kind === 'wrong' ? t('hearing.stop.wrong', { words: stop.heard ?? '' }) : t('hearing.stop.missed', { count: stop.to - stop.from + 1 });
  return <>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
      <GradeStone grade={unheard ? 'hesitant' : 'wrong'} size={30} />
      <Text accessibilityLiveRegion="assertive" style={{ flexShrink: 1, color: hide, fontSize: 19, lineHeight: 31, fontFamily: 'ReaderNaskhBold' }}>{title}</Text>
    </View>
    {lead.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
      <Text style={{ color: hideMuted, fontSize: 14.5 }}>{t('hearing.stop.from')}</Text>
      <QuranText style={{ color: foil, fontSize: 22, lineHeight: 44, fontFamily: font, writingDirection: 'rtl' }}>{display(lead.map((w) => w.text.trim()).join(' '))}</QuranText>
    </View> : <Text style={{ color: hideMuted, fontSize: 14.5, lineHeight: 23, textAlign: 'center' }}>{t('hearing.stop.start')}</Text>}
    <View style={s.controls}>
      <LeatherTool icon="eye" label={t('hearing.hintLabel')} onPress={onHint} palette={p}>{t('hearing.hint')}</LeatherTool>
      <LeatherTool icon="check" onPress={onAccept} palette={p}>{t('hearing.stop.right')}</LeatherTool>
      <LeatherTool icon="stop" onPress={onFinish} palette={p}>{t('hearing.finish')}</LeatherTool>
      <Voice level={level} palette={p} size={66} />
    </View>
    {stop.tries > 0 && <Text style={{ color: hideMuted, fontSize: 13, lineHeight: 20, textAlign: 'center' }}>{t('hearing.stop.tip')}</Text>}
  </>;
}

const s = StyleSheet.create({
  ayah: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', columnGap: 3 },
  text: { fontSize: 27, lineHeight: 56, writingDirection: 'rtl' },
  // Room at the sides: Android cuts off what of a letter reaches out of its text.
  word: { minHeight: 56, justifyContent: 'center' },
  // A line to write on, as long as the word.
  blank: { height: 40, marginBottom: 16, marginHorizontal: 3 },
  foot: { width: '100%', maxWidth: 560, alignSelf: 'center', gap: 4, paddingTop: 10, paddingBottom: 10 },
  controls: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
