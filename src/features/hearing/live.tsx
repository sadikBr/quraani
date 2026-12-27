import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, ScrollView, StyleSheet, Text as QuranText, Vibration, View } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { page } from '@/components/craft/page';
import { Button, Progress } from '@/components/ui';
import type { PlanIndex } from '@/features/plans/engine';
import { placeLabel } from '@/features/practice/session-screen';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-chrome';
import { readerShape, withAlpha } from '@/features/quran-reader/design';
import { useQuranFont } from '@/features/quran-reader/hooks/use-quran-font';
import type { Riwayah } from '@/features/quran-reader/riwayat';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { useKeepAwakeWhileShown } from '@/hooks/use-keep-awake-while-shown';
import { t } from '@/i18n';
import { lettersOf, type Followed, type HeardWord, type Stop } from './follow';
import { streakAt } from './results';
import { SessionFlower } from './session-flower';

const nativeDriver = Platform.OS !== 'web';
/** The words before a stop to take it up again from. */
const LEAD = 3;

/** Whether the phone asks for less motion. */
export function useStill() {
  const [still, setStill] = useState(false);
  useEffect(() => { let active = true; void AccessibilityInfo.isReduceMotionEnabled().then((on) => { if (active) setStill(on); }); return () => { active = false; }; }, []);
  return still;
}

/** The microphone in rings that breathe while it waits, and grow with the voice (`level`) while it listens. */
export function Rings({ level, size, palette: p, children }: { level: Animated.Value | null; size: number; palette: ReaderPalette; children: React.ReactNode }) {
  const [breath] = useState(() => new Animated.Value(0));
  const still = useStill();
  useEffect(() => {
    if (level || still) return;
    const loop = Animated.loop(Animated.sequence([1, 0].map((toValue) => Animated.timing(breath, { toValue, duration: 1700, easing: Easing.inOut(Easing.sin), useNativeDriver: nativeDriver }))));
    loop.start();
    return () => loop.stop();
  }, [breath, level, still]);
  const by = still ? breath : level ?? breath, core = size * 0.46;
  return <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    {[0.94, 0.72].map((share, i) => <Animated.View key={share} style={{ position: 'absolute', width: size * share, height: size * share, borderRadius: size, backgroundColor: withAlpha(p.ornament, i ? 0.2 : 0.1),
      transform: [{ scale: by.interpolate({ inputRange: [0, 1], outputRange: [level ? 0.68 : 0.88, 1.04] }) }] }} />)}
    <View style={{ width: core, height: core, borderRadius: core, alignItems: 'center', justifyContent: 'center', backgroundColor: p.primary }}>{children}</View>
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
  const tone = state === 'held' ? p.destructive : p.ornament;
  if (!visible) return <View style={[s.blank, { width: 18 + length * 9, backgroundColor: withAlpha(tone, state === 'hidden' ? 0.12 : 0.2), borderColor: state === 'hidden' ? 'transparent' : tone }]} />;
  return <Animated.View style={[s.word, state === 'shown' && { borderBottomWidth: 2, borderColor: p.ornament }, { opacity: come, transform: [{ scale: come.interpolate({ inputRange: [0, 1], outputRange: [0.86, 1] }) }] }]}>
    <QuranText style={[s.text, { paddingHorizontal: 3, fontFamily: font, color: state === 'shown' ? p.ornament : marked ? p.warning : p.foreground }]}>{text}</QuranText>
  </Animated.View>;
});

/**
 * Listening: each word comes as it is said and nothing before it; at a mistake the recitation is
 * held, as a teacher holds it, until the word is said right. A petal opens with every ayah.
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
  const states = useMemo(() => ayahs.map((a) => a.words.some((x) => x.at >= at) ? 'open' as const : a.words.some((x) => x.word.slip || x.word.hinted) ? 'helped' as const : 'clean' as const), [ayahs, at]);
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
    <View style={[s.head, { borderColor: p.border }]}>
      <SessionFlower states={states} size={64} palette={p} complete={at >= words.length} />
      <View style={{ flex: 1, gap: 7 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={{ flex: 1, color: p.foreground, fontSize: 14, fontWeight: '600' }}>{t('hearing.ayahOf', { at: nth + 1, count: ayahs.length })}</Text>
          {streak >= 5 && <View style={[s.streak, { backgroundColor: withAlpha(p.success, 0.14) }]}><ReaderIcon name="sparkle" color={p.success} size={13} /><Text style={{ color: p.success, fontSize: 12, fontWeight: '600' }}>{t('hearing.streak', { count: streak })}</Text></View>}
        </View>
        <Progress value={at / words.length} palette={p} label={t('hearing.ayahOf', { at: nth + 1, count: ayahs.length })} />
      </View>
    </View>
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
    <View style={[s.foot, { backgroundColor: p.background, borderColor: stop && stop.kind !== 'unheard' ? p.destructive : p.border }]}>
      {stop && !finishing ? <Held stop={stop} words={words} level={level} font={font.fontFamily} display={font.display} palette={p} onHint={onHint} onAccept={onAccept} onFinish={onFinish} /> : <>
        <Text accessibilityLiveRegion="polite" style={{ color: message ? p.warning : p.mutedForeground, fontSize: 14, lineHeight: 22, textAlign: 'center', minHeight: 22, fontWeight: message ? '600' : '400' }}>{finishing ? t('hearing.finishing') : message || t('hearing.listening')}</Text>
        <View style={s.controls}>
          <View style={{ flex: 1 }}><Button variant="outline" icon="eye" palette={p} block disabled={finishing} label={t('hearing.hintLabel')} onPress={onHint}>{t('hearing.hint')}</Button></View>
          <Rings level={level} palette={p} size={104}><ReaderIcon name="mic" color={p.primaryForeground} size={24} /></Rings>
          <View style={{ flex: 1 }}><Button variant="outline" icon="stop" palette={p} block disabled={finishing} onPress={onFinish}>{t('hearing.finish')}</Button></View>
        </View>
      </>}
    </View>
  </View>;
}

/** Held at a mistake: what it is, where to take it up again from, and the ways on. It goes on listening. */
function Held({ stop, words, level, font, display, palette: p, onHint, onAccept, onFinish }: {
  stop: Stop; words: readonly HeardWord[]; level: Animated.Value; font: string | undefined; display: (text: string) => string; palette: ReaderPalette; onHint: () => void; onAccept: () => void; onFinish: () => void;
}) {
  const unheard = stop.kind === 'unheard', tone = unheard ? p.warning : p.destructive;
  const first = words[stop.from], lead = words.slice(Math.max(0, stop.from - LEAD), stop.from).filter((w) => w.ayah === first.ayah);
  const title = stop.tries > 0 ? t('hearing.stop.again') : unheard ? t('hearing.stop.unheard') : stop.kind === 'wrong' ? t('hearing.stop.wrong', { words: stop.heard ?? '' }) : t('hearing.stop.missed', { count: stop.to - stop.from + 1 });
  return <View style={{ gap: 10, width: '100%', maxWidth: 520, alignSelf: 'center' }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Rings level={level} palette={p} size={68}><ReaderIcon name="mic" color={p.primaryForeground} size={17} /></Rings>
      <View style={{ flex: 1 }}>
        <Text accessibilityLiveRegion="assertive" style={{ color: tone, fontSize: 16, lineHeight: 26, fontWeight: '700' }}>{title}</Text>
        {lead.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
          <Text style={{ color: p.mutedForeground, fontSize: 13 }}>{t('hearing.stop.from')}</Text>
          <QuranText style={{ color: p.foreground, fontSize: 19, lineHeight: 38, fontFamily: font, writingDirection: 'rtl' }}>{display(lead.map((w) => w.text.trim()).join(' '))}</QuranText>
        </View> : <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 22 }}>{t('hearing.stop.start')}</Text>}
      </View>
    </View>
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <View style={{ flex: 1 }}><Button icon="eye" palette={p} block label={t('hearing.hintLabel')} onPress={onHint}>{t('hearing.hint')}</Button></View>
      <View style={{ flex: 1 }}><Button variant="outline" icon="check" palette={p} block onPress={onAccept}>{t('hearing.stop.right')}</Button></View>
    </View>
    {stop.tries > 0 && <Text style={{ color: p.mutedForeground, fontSize: 12, lineHeight: 19, textAlign: 'center' }}>{t('hearing.stop.tip')}</Text>}
    <Button variant="ghost" size="sm" palette={p} onPress={onFinish}>{t('hearing.finish')}</Button>
  </View>;
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, width: '100%', maxWidth: 720, alignSelf: 'center' },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, paddingVertical: 3, borderRadius: readerShape.pill },
  ayah: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', columnGap: 3 },
  text: { fontSize: 27, lineHeight: 56, writingDirection: 'rtl' },
  // Room at the sides: Android cuts off what of a letter reaches out of its text.
  word: { minHeight: 56, justifyContent: 'center' },
  blank: { height: 30, marginVertical: 13, marginHorizontal: 2, borderRadius: readerShape.control, borderWidth: 1.5 },
  foot: { borderTopWidth: 1, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 6 },
  controls: { width: '100%', maxWidth: 520, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6 },
});
