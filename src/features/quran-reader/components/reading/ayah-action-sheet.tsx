import { editionForMushaf } from '../../riwayat';
import { readerElevation, readerShape, withAlpha } from '../../design';
import { useCallback, useEffect, useRef, useState, type ReactNode, type Ref } from 'react';
import { AccessibilityInfo, Animated, Modal, Platform, Pressable, ScrollView, StyleSheet, Text as NativeText, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import * as Clipboard from 'expo-clipboard';
import { ArabicText as Text } from '@/components/arabic-text';
import { AnimatedSafeAreaView, GestureDetector, GestureHandlerRootView, useSwipeToClose } from '@/components/swipe-to-close';
import { Cartouche, Rule } from '@/components/craft/marks';
import { SheetGrabber } from '@/components/craft/page';
import type { Ayah, Quran } from '@/lib/quranpedia/types';
import { quranpedia } from '../../services/reader-service';
import { useBookmarks } from '../../state/bookmarks-provider';
import { useReadingPreferences } from '../../state/reading-preferences-provider';
import { useQuranFont } from '../../hooks/use-quran-font';
import { ayahKey } from '../../utils/references';
import { ayahShareText } from '../../utils/ayah-actions';
import { SAJDA_SIGN, splitSajda } from '../../utils/sajda';
import type { ReaderPalette } from '../../theme';
import { ReaderIcon, type ReaderIconName } from '../ui/reader-chrome';
import { calligraphyStyle, surahNameGlyph } from '../../utils/reader-typography';
import { formatList, t } from '@/i18n';
import { gild } from '../../gilding';
import { groupsAt, noteAt } from '@/features/notes/model';
import { noteKey, useNotes } from '@/features/notes/provider';
import { useSurahFollows } from '@/features/recitation/use-listen';
import { Arcade } from './ayah/arcade';
import { Doors } from './ayah/doors';
import { useGroundPalette } from '@/components/gilding/context';
import { ClaspLabel, OnLeather } from '@/components/gilding/boards';
import { Leather, Seal } from '@/components/gilding/pieces';
import { ON_GOLD } from '@/components/gilding/metal';
import { ScienceView } from './ayah/science-view';
import { availableSciences, hafsNumbers, PROBED, SCIENCE_GROUPS, type Science } from './ayah/sciences';
import { InnerBack, Star, useRequest } from './ayah/shared';

/** The quoted ayah's size, and how many of its lines show before it fades. */
const QUOTE = 24, QUOTE_LINE = 48, QUOTE_LINES = 3;
const nativeDriver = Platform.OS !== 'web';

/**
 * What can be done with an ayah, opened by a long press on it. At the head, the ayah itself as
 * the mushaf writes it: its surah's name in calligraphy in the title's frame, where it is, and its
 * text in the Quran's face with its number (a long ayah fades after a few lines); under an ayah of
 * prostration, what is said in it. Then what is
 * done at once (listening, repeating, a bookmark, a copy, a share) side by side, and the ayah's
 * sciences as an arcade of three arches: each name a door that opens, in the sheet, what
 * Quranpedia holds of it (its tafsir, i'rab, qira'at, the ayahs like it, fatwas…), with the way
 * back to the arcade at its head.
 */
export function AyahActionSheet({ ayah, quran, palette, onClose, onListen, wholeSurah = false, location, onOpenAyah }: {
  ayah: Ayah; quran: Quran; palette: ReaderPalette; onClose: () => void;
  /** Where the ayah is, when not by its page ("الآية 5 · الحزب 2 · الثمن 1"). */
  location?: string;
  /** Listen from this ayah onward, or repeat this ayah alone (`single`). */
  onListen?: (ayah: Ayah, single: boolean) => void;
  /** Listening onward plays the surah's whole recording (repeating the ayah stays ayah by ayah). */
  wholeSurah?: boolean;
  /** Opens another ayah in the mushaf (an ayah like this one, an ayah of its topic). */
  onOpenAyah?: (ayah: Ayah) => void;
}) {
  const close = useRef<View>(null);
  const backButton = useRef<View>(null);
  const [science, setScience] = useState<Science | null>(null);
  // Whether the ayah is too long to quote whole; kept while a science is open, so the quote does
  // not unfold and fold again on the way back.
  const [long, setLong] = useState(false);
  const [shown] = useState(() => new Animated.Value(1));
  const { preferences } = useReadingPreferences();
  // A view's own step back (its list of books) answers before the sheet's.
  const innerBack = useRef<(() => void) | null>(null);
  const setInnerBack = useCallback((back: (() => void) | null) => { innerBack.current = back; }, []);
  const p = palette;
  const surahName = quran.surahs.find((s) => s.number === ayah.surahNumber)?.name ?? '';
  // Nasikh and mutashabih books are rare and not listed with the ayah: asked for once it opens.
  const probe = useRequest(`probe:${ayahKey(ayah)}`, async () => {
    const found = await Promise.all(PROBED.map(async (service) => {
      const answers = await Promise.allSettled(hafsNumbers(ayah).map((hafs) => quranpedia.getAyahBooks(ayah.surahNumber, hafs, service)));
      return answers.some((answer) => answer.status === 'fulfilled' && answer.value.data.length) ? [service] : [];
    }));
    return { data: found.flat() as Science[], stale: false };
  });
  const available = availableSciences(ayah, probe.data ?? []);
  const groups = SCIENCE_GROUPS.map((group) => ({ group, sciences: group.sciences.filter((entry) => available.has(entry)) }));

  const open = (next: Science | null) => { innerBack.current = null; setScience(next); };
  // The page that opens rises into place (not the first, which comes up with the sheet).
  const opened = useRef(false);
  const scroll = useRef<ScrollView>(null);
  useEffect(() => {
    if (!opened.current) { opened.current = true; return; }
    // From its top (which also tells the swipe it may close the sheet from the content).
    scroll.current?.scrollTo({ y: 0, animated: false });
    shown.setValue(0);
    Animated.timing(shown, { toValue: 1, duration: 220, useNativeDriver: nativeDriver }).start();
  }, [science, shown]);
  const back = () => { if (innerBack.current) innerBack.current(); else if (science) open(null); else onClose(); };
  // The focus follows the sheet's page: to the way back in a science, to the close button out of it.
  useEffect(() => {
    const target = science ? backButton.current : close.current;
    if (!target) return;
    if (Platform.OS === 'web') (target as unknown as { focus?: () => void }).focus?.();
    else AccessibilityInfo.sendAccessibilityEvent(target, 'focus');
  }, [science]);
  const swipe = useSwipeToClose(onClose);
  const reference = t('reader.ayah.reference', { surah: surahName, ayah: ayah.ayahNumber });
  // Cover the system bars with the backdrop; SafeAreaView keeps controls inset.
  return <Modal visible transparent statusBarTranslucent navigationBarTranslucent animationType="slide" onRequestClose={back} onShow={() => { if (Platform.OS === 'web') close.current?.focus(); else if (close.current) AccessibilityInfo.sendAccessibilityEvent(close.current, 'focus'); }}>
    <GestureHandlerRootView style={{ flex: 1 }}>
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.root, { backgroundColor: p.overlay }]}>
      <View style={styles.body}>
      <Pressable style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel={t('reader.actions.close')} onPress={onClose} />
      <GestureDetector gesture={swipe.gesture}><AnimatedSafeAreaView edges={['bottom']} accessibilityViewIsModal onAccessibilityEscape={back} onLayout={swipe.onSheetLayout}
        style={[styles.sheet, science && styles.tall, { backgroundColor: p.background, borderColor: p.border }, readerElevation(4, p), swipe.sheetStyle]} {...(Platform.OS === 'web' ? { dir: 'rtl' } : {})}>
        <View onLayout={swipe.onHeaderLayout}><Head palette={p} open={!science}>{(h) => science
          ? <View style={styles.scienceHead}>
            <RoundButton ref={backButton} icon="back" label={t('reader.sciences.back')} palette={h} onPress={back} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text accessibilityRole="header" numberOfLines={1} style={{ color: h.foreground, fontSize: 22, lineHeight: 36, fontFamily: 'ReaderNaskhBold' }}>{t(`reader.sciences.names.${science}`)}</Text>
              <Text numberOfLines={1} style={{ color: h.mutedForeground, fontSize: 13, lineHeight: 20 }}>{reference}</Text>
            </View>
            <RoundButton ref={close} icon="close" label={t('reader.actions.close')} palette={h} onPress={onClose} />
          </View>
          : <View style={styles.heading}>
            <View style={styles.side} />
            <View style={styles.title}>
              {p.gilding ? <SurahTitle surah={ayah.surahNumber} name={surahName} reference={reference} palette={h} /> : <Cartouche width={212} height={54} palette={h} filled>
                <SurahTitle surah={ayah.surahNumber} name={surahName} reference={reference} palette={h} />
              </Cartouche>}
              <Text style={[styles.reference, { color: h.mutedForeground }]}>{location ?? t('reader.ayah.location', { ayah: ayah.ayahNumber, page: ayah.pageNumber })}</Text>
            </View>
            <View style={styles.side}>
              <RoundButton ref={close} icon="close" label={t('reader.actions.close')} palette={h} onPress={onClose} />
            </View>
          </View>}</Head></View>
        <GestureDetector gesture={swipe.scrollGesture}><ScrollView ref={scroll} {...swipe.scrollProps} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          <Animated.View style={{ opacity: shown, transform: [{ translateY: shown.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }}>
            <InnerBack.Provider value={setInnerBack}>
              {science
                ? <View style={{ paddingTop: 8 }}>
                  <ScienceView science={science} ayah={ayah} quran={quran} palette={p} onOpenAyah={onOpenAyah} />
                  <Text style={[styles.edition, { color: p.mutedForeground, marginTop: 28 }]}>{t('reader.related.sources', { references: formatList(hafsNumbers(ayah).map((hafs) => `${ayah.surahNumber}:${hafs}`)) })}</Text>
                </View>
                : <Hub ayah={ayah} quran={quran} surahName={surahName} palette={p} onListen={onListen} wholeSurah={wholeSurah} groups={groups} onOpen={open} long={long} onLong={() => setLong(true)}
                  onNote={() => { onClose(); router.push({ pathname: '/ayah-note', params: { surah: ayah.surahNumber, ayah: ayah.ayahNumber } }); }}
                  onTalqin={() => { onClose(); router.push({ pathname: '/talqin', params: { surah: ayah.surahNumber, ayah: ayah.ayahNumber, riwayah: preferences.riwayah } }); }}
                  onShare={() => { onClose(); router.push({ pathname: '/share-ayah', params: { surah: ayah.surahNumber, ayah: ayah.ayahNumber } }); }} />}
            </InnerBack.Provider>
          </Animated.View>
        </ScrollView></GestureDetector>
      </AnimatedSafeAreaView></GestureDetector>
      </View>
    </SafeAreaView>
    </GestureHandlerRootView>
  </Modal>;
}

/** The sheet's head: in the gilding design a strip of leather, closed by a line of gold unless what follows lies on the same leather (`open`). `children` draw what is on it in the palette that reads there. */
function Head({ palette: p, open, children }: { palette: ReaderPalette; open: boolean; children: (palette: ReaderPalette) => ReactNode }) {
  if (!p.gilding) return <><SheetGrabber palette={p} />{children(p)}</>;
  return <View style={{ borderTopLeftRadius: readerShape.sheet, borderTopRightRadius: readerShape.sheet, overflow: 'hidden', marginBottom: open ? 0 : 10 }}>
    <Leather palette={p} />
    <OnLeather><OnHead palette={p}>{children}</OnHead></OnLeather>
    {!open && <GoldEdge palette={p} />}
  </View>;
}
/** The line of gold that closes a piece of leather. */
const GoldEdge = ({ palette: p }: { palette: ReaderPalette }) => <View aria-hidden style={{ height: 5 }}><View style={{ height: 1.6, backgroundColor: withAlpha(gild(p).foil, 0.95) }} /><View style={{ height: 0.8, marginTop: 1.6, backgroundColor: withAlpha(gild(p).foil, 0.6) }} /></View>;
function OnHead({ palette, children }: { palette: ReaderPalette; children: (palette: ReaderPalette) => ReactNode }) {
  const p = useGroundPalette(palette);
  return <><SheetGrabber palette={p} />{children(p)}</>;
}

/** The surah's name in calligraphy in the title's frame (in Naskh until the font is there). */
function SurahTitle({ surah, name, reference, palette: p }: { surah: number; name: string; reference: string; palette: ReaderPalette }) {
  const font = useQuranFont();
  return font.loaded
    ? <Text accessibilityRole="header" accessibilityLabel={reference} style={[calligraphyStyle(34), { color: p.ornament, lineHeight: 46, textAlign: 'center' }]}>{surahNameGlyph(surah)}</Text>
    : <Text accessibilityRole="header" accessibilityLabel={reference} numberOfLines={1} style={{ color: p.foreground, fontSize: 18, lineHeight: 30, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{name}</Text>;
}

/** The sheet's first page: the ayah, what is done with it at once, and the arcade of its sciences. */
function Hub({ ayah, quran, surahName, palette: p, onListen, wholeSurah, groups, onOpen, onShare, onNote, onTalqin, long, onLong }: {
  ayah: Ayah; quran: Quran; surahName: string; palette: ReaderPalette; onListen?: (ayah: Ayah, single: boolean) => void; wholeSurah: boolean;
  groups: Parameters<typeof Arcade>[0]['groups']; onOpen: (science: Science) => void; onShare: () => void;
  /** Its note and groups; its talqin (each a page of its own). */
  onNote: () => void; onTalqin: () => void;
  /** The ayah is cut to its first lines; `onLong` once its whole text is found too tall. */
  long: boolean; onLong: () => void;
}) {
  const { preferences: { repeat } } = useReadingPreferences();
  const font = useQuranFont();
  // Without the reciter's timings, a whole surah's recording can only start from its top.
  const follows = useSurahFollows(quran, wholeSurah && !!onListen);
  const fromTop = wholeSurah && follows === false;
  const { bookmarks, toggle, ready, error: bookmarkError } = useBookmarks();
  const [message, setMessage] = useState('');
  const bookmarked = bookmarks.includes(ayahKey(ayah));
  const { notes } = useNotes();
  const note = noteAt(notes, noteKey(ayah)), inGroups = groupsAt(notes, noteKey(ayah));
  const copy = async () => {
    try {
      const ok = await Clipboard.setStringAsync(ayahShareText(ayah, surahName)); setMessage(ok ? t('reader.actions.copied') : t('reader.actions.copyFailed'));
    } catch { setMessage(t('reader.actions.copyFailed')); }
  };
  const listenTitle = fromTop ? t('recitation.ayahSheet.wholeSurah') : t('recitation.ayahSheet.fromHere');
  const listenDetail = !wholeSurah ? t('recitation.ayahSheet.fromHereDetail') : fromTop ? t('recitation.ayahSheet.wholeSurahDetail') : t('recitation.ayahSheet.fromHereSurahDetail');
  const repeatDetail = repeat > 1 ? t('recitation.ayahSheet.repeatAyahDetail', { count: repeat }) : t('recitation.ayahSheet.repeatAyahEndless');
  const sajda = splitSajda(ayah.text);
  const listening = onListen && (() => onListen(ayah, false));
  const quote = (on: ReaderPalette, ground: string | null) => font.loaded && <View style={[styles.quote, long && { maxHeight: QUOTE_LINE * QUOTE_LINES }]}>
      {/* Measured whole only until it is cut: once its box is capped, Android measures the text to
          the cap, and deciding again from that would undo the cut, in a loop. */}
      <Text onLayout={(event) => { if (!long && event.nativeEvent.layout.height > QUOTE_LINE * QUOTE_LINES + 4) onLong(); }}
        style={{ fontFamily: font.fontFamily, fontSize: QUOTE, lineHeight: QUOTE_LINE, color: on.foreground, textAlign: 'center', writingDirection: 'rtl' }}>
        {font.display(sajda.text)}{!!sajda.sign && <NativeText style={{ color: on.ornament }}>{sajda.sign}</NativeText>}{' '}<NativeText style={{ color: on.ornament }}>{ayah.marker}</NativeText>
      </Text>
      {long && ground && <Fade color={ground} />}
    </View>;
  return <View>
    {p.gilding ? <AyahOnLeather palette={p} long={long} action={listening && <Pressable accessibilityRole="button" accessibilityLabel={listenTitle} accessibilityHint={listenDetail} onPress={listening} style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}><ClaspLabel palette={p}>{t('reader.actions.listen')}</ClaspLabel></Pressable>}>
      {(on) => quote(on, null)}
    </AyahOnLeather> : quote(p, p.background)}
    {!!sajda.sign && <View style={[styles.sajda, { backgroundColor: withAlpha(p.ornament, 0.08), borderColor: withAlpha(p.ornament, 0.4) }]}>
      <View style={styles.sajdaHead}>
        {font.loaded && <NativeText aria-hidden style={{ fontFamily: font.fontFamily, fontSize: 22, lineHeight: 34, color: p.ornament }}>{SAJDA_SIGN}</NativeText>}
        <Text accessibilityRole="header" style={{ flex: 1, color: p.foreground, fontSize: 17, lineHeight: 30, fontFamily: 'ReaderNaskhBold' }}>{t('reader.sajda.title')}</Text>
      </View>
      <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 21 }}>{t('reader.sajda.lead')}</Text>
      <Text selectable style={{ color: p.foreground, fontSize: 18, lineHeight: 34, fontFamily: 'ReaderNaskh', textAlign: 'center' }}>{t('reader.sajda.dua')}</Text>
      <Text style={{ color: p.mutedForeground, fontSize: 12, lineHeight: 18, textAlign: 'center' }}>{t('reader.sajda.source')}</Text>
    </View>}
    {p.gilding ? <View style={{ height: 16 }} /> : <Rule palette={p} style={styles.rule} />}
    <Actions palette={p} items={[
      // In the gilding design listening is the clasp under the ayah.
      ...(listening && !p.gilding ? [{ icon: 'play', label: t('reader.actions.listen'), spoken: listenTitle, hint: listenDetail, onPress: listening }] satisfies Action[] : []),
      ...(onListen ? [
        { icon: 'loop', label: t('reader.actions.repeat'), spoken: t('recitation.ayahSheet.repeatAyah'), hint: repeatDetail, onPress: () => onListen(ayah, true) },
        { icon: 'headphones', label: t('talqin.title'), spoken: formatList([t('talqin.title'), t('talqin.detail')]), onPress: onTalqin }] satisfies Action[] : []),
      { icon: bookmarked && !p.gilding ? 'check' : 'bookmark', short: bookmarked ? undefined : t('reader.actions.bookmarkShort'), label: bookmarked ? t('reader.actions.bookmarked') : t('reader.actions.bookmark'), spoken: bookmarked ? t('reader.actions.removeBookmark') : t('reader.actions.bookmark'), selected: bookmarked, disabled: !ready, onPress: () => toggle(ayahKey(ayah)) },
      { icon: 'note', label: inGroups[0]?.name ?? t('notes.open'), spoken: t('notes.openLabel'), selected: !!note || inGroups.length > 0, onPress: onNote },
      { icon: 'copy', short: t('reader.actions.copyShort'), label: t('reader.actions.copy'), onPress: () => void copy() },
      { icon: 'share', label: t('reader.actions.share'), onPress: onShare },
    ]} />
    {!!note && <Pressable accessibilityRole="button" accessibilityLabel={t('notes.edit')} onPress={onNote} style={({ pressed }) => [styles.note, { borderColor: withAlpha(p.ornament, 0.6), backgroundColor: pressed ? p.accent : 'transparent' }]}>
      <Text numberOfLines={4} style={{ color: p.foreground, fontSize: 14, lineHeight: 23 }}>{note}</Text>
    </Pressable>}
    {!!message && <Text accessibilityLiveRegion="polite" style={[styles.feedback, { color: p.primary }]}>{message}</Text>}
    {bookmarkError && <Text accessibilityRole="alert" style={[styles.feedback, { color: p.destructive }]}>{t('reader.actions.bookmarkStorageError')}</Text>}
    {p.gilding ? <Text accessibilityRole="header" style={{ color: p.foreground, fontSize: 20, lineHeight: 34, fontFamily: 'ReaderNaskhBold', marginTop: 16, marginBottom: 10 }}>{t('reader.sciences.title')}</Text> :
      <View style={styles.arcadeHead}>
        <View style={[styles.line, { backgroundColor: withAlpha(p.ornament, 0.35) }]} />
        <Star size={10} palette={p} />
        <Text accessibilityRole="header" style={{ color: p.foreground, fontSize: 17, lineHeight: 30, fontFamily: 'ReaderNaskhBold' }}>{t('reader.sciences.title')}</Text>
        <Star size={10} palette={p} />
        <View style={[styles.line, { backgroundColor: withAlpha(p.ornament, 0.35) }]} />
      </View>}
    {p.gilding ? <Doors groups={groups} palette={p} onOpen={onOpen} /> : <Arcade groups={groups} palette={p} onOpen={onOpen} />}
    <Text style={[styles.edition, { color: p.mutedForeground }]}>{t('common.riwayahOf', { riwayah: editionForMushaf(quran.id).label })}</Text>
  </View>;
}

/** The ayah on the leather of the sheet's head, as the mushaf's cover holds what is being read; hanging from its foot, the clasp that recites it. */
function AyahOnLeather({ palette, long, action, children }: { palette: ReaderPalette; long: boolean; action?: ReactNode; children: (palette: ReaderPalette) => ReactNode }) {
  return <View style={{ marginHorizontal: -16 }}>
    <View>
      <Leather palette={palette} />
      <View style={{ paddingHorizontal: 20, paddingTop: 2, paddingBottom: action ? 34 : 14 }}><OnLeather><OnGround palette={palette}>{children}</OnGround></OnLeather></View>
      {/* The last line shown of a long ayah sinks into the leather, with no edge to be seen on its grain. */}
      {long && <View aria-hidden pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: action ? 22 : 4, height: QUOTE_LINE + 26 }}><Svg width="100%" height="100%">
        <Defs><LinearGradient id="ayahSinks" x1="0" y1="0" x2="0" y2="1">{([[0, 0], [0.55, 0.72], [0.78, 0.94], [1, 0]] as const).map(([at, share]) => <Stop key={at} offset={at} stopColor={gild(palette).leather.base} stopOpacity={share} />)}</LinearGradient></Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#ayahSinks)" />
      </Svg></View>}
      <GoldEdge palette={palette} />
    </View>
    {action && <View style={{ alignItems: 'center', marginTop: -28 }}>{action}</View>}
  </View>;
}
const OnGround = ({ palette, children }: { palette: ReaderPalette; children: (palette: ReaderPalette) => ReactNode }) => children(useGroundPalette(palette));

/** The foot of a long ayah, fading into the sheet: the rest is on the page behind. */
function Fade({ color }: { color: string }) {
  return <View aria-hidden pointerEvents="none" style={styles.fade}>
    <Svg width="100%" height="100%">
      <Defs>
        <LinearGradient id="ayahFade" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={color} stopOpacity={0} />
          <Stop offset="1" stopColor={color} stopOpacity={1} />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100%" height="100%" fill="url(#ayahFade)" />
    </Svg>
  </View>;
}

/** A square button of the sheet's head: the way back, or closing. */
function RoundButton({ ref, icon, label, palette: p, onPress }: { ref?: Ref<View>; icon: ReaderIconName; label: string; palette: ReaderPalette; onPress: () => void }) {
  return <Pressable ref={ref} accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={4}
    style={({ pressed }) => [styles.close, p.gilding && { borderRadius: 20 }, { borderColor: p.gilding ? withAlpha(p.ornament, 0.5) : p.border, backgroundColor: pressed ? p.accent : p.gilding ? 'transparent' : p.background }]}>
    <ReaderIcon name={icon} color={p.foreground} size={18} />
  </Pressable>;
}

interface Action { icon: ReaderIconName; label: string; /** Where there is room for one word only. */ short?: string; /** Read aloud instead of the label. */ spoken?: string; hint?: string; selected?: boolean; disabled?: boolean; onPress: () => void }
/** What is done with the ayah, all alike: four in a row, the rest centred under them; in the gilding design a row of stars, all on one line. */
function Actions({ items, palette: p }: { items: Action[]; palette: ReaderPalette }) {
  const [width, setWidth] = useState(0);
  if (!p.gilding) return <View style={styles.actions}>{items.map((item) => <ActionButton key={item.icon} {...item} palette={p} />)}</View>;
  const size = Math.min(58, Math.floor(width / 6) - 6);
  return <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)} style={styles.seals}>{width > 0 && items.map((item) => <SealAction key={item.icon} {...item} size={size} palette={p} />)}</View>;
}
/** One of them in the gilding design: its icon struck on a star of leather, all gold once it is on, and its name under it. */
function SealAction({ icon, label, short, spoken, hint, selected = false, disabled = false, size, onPress, palette: p }: Action & { size: number; palette: ReaderPalette }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={spoken ?? label} accessibilityHint={hint} accessibilityState={{ selected, disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [styles.seal, { opacity: disabled ? 0.4 : 1, transform: [{ scale: pressed ? 0.94 : 1 }] }]}>
    <Seal size={size} on={selected} palette={p}><ReaderIcon name={icon} color={selected ? ON_GOLD : gild(p).foil} size={Math.round(size * 0.36)} /></Seal>
    <Text numberOfLines={1} maxFontSizeMultiplier={1.15} style={{ color: p.foreground, fontSize: size < 52 ? 13 : 14, lineHeight: 21, fontWeight: selected ? '700' : '500', textAlign: 'center' }}>{short ?? label}</Text>
  </Pressable>;
}
/** One of them: its icon on a stone (gold once it is on), its name under it. */
function ActionButton({ icon, label, spoken, hint, selected = false, disabled = false, onPress, palette: p }: Action & { palette: ReaderPalette }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={spoken ?? label} accessibilityHint={hint} accessibilityState={{ selected, disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [styles.action, { opacity: disabled ? 0.4 : pressed ? 0.65 : 1 }]}>
    <View style={[styles.stone, { borderRadius: 26, backgroundColor: selected ? p.primary : withAlpha(p.ornament, 0.12) }]}><ReaderIcon name={icon} color={selected ? p.primaryForeground : p.ornament} size={21} /></View>
    <Text numberOfLines={1} style={{ color: p.foreground, fontSize: 13.5, lineHeight: 20, fontWeight: selected ? '700' : '500', textAlign: 'center' }}>{label}</Text>
  </Pressable>;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  body: { flex: 1, justifyContent: 'flex-end' },
  sheet: { width: '100%', maxWidth: 560, alignSelf: 'center', maxHeight: '88%', borderWidth: StyleSheet.hairlineWidth, borderBottomWidth: 0,
    borderTopLeftRadius: readerShape.sheet, borderTopRightRadius: readerShape.sheet,
    ...Platform.select({ native: { direction: 'rtl' as const } }) },
  tall: { height: '88%' },
  heading: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 10 },
  scienceHead: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12 },
  side: { width: 40 },
  title: { flex: 1, minWidth: 0, alignItems: 'center', gap: 4 },
  reference: { fontSize: 13, lineHeight: 20, textAlign: 'center' },
  close: { width: 40, height: 40, borderRadius: readerShape.control, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: 16, paddingBottom: 28 },
  quote: { overflow: 'hidden', paddingHorizontal: 4 },
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: Math.round(QUOTE_LINE * 0.8) },
  sajda: { marginTop: 14, borderWidth: StyleSheet.hairlineWidth, borderRadius: readerShape.card, paddingHorizontal: 14, paddingVertical: 12, gap: 6 },
  sajdaHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rule: { marginVertical: 14, marginHorizontal: 24 },
  note: { marginTop: 12, borderStartWidth: 2, paddingStart: 10, paddingVertical: 4 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', rowGap: 16 },
  action: { width: '25%', alignItems: 'center', gap: 8, paddingHorizontal: 2 },
  seals: { flexDirection: 'row', justifyContent: 'center', minHeight: 84 },
  seal: { flex: 1, maxWidth: 74, minWidth: 0, alignItems: 'center', gap: 7 },
  stone: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
  feedback: { fontSize: 12, lineHeight: 18, marginTop: 10, textAlign: 'center' },
  arcadeHead: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 24, marginBottom: 14 },
  line: { flex: 1, height: StyleSheet.hairlineWidth },
  edition: { fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 16 },
});
