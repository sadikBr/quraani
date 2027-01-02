import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { useKeepAwakeWhileShown } from '@/hooks/use-keep-awake-while-shown';
import { ArabicText as Text } from '@/components/arabic-text';
import { page, PageBar } from '@/components/craft/page';
import { LeatherBand } from '@/components/gilding/boards';
import { useGroundPalette } from '@/components/gilding/context';
import { WordButton } from '@/components/gilding/lines';
import { LeatherFoot, NumberSeal } from '@/components/gilding/sheet';
import { Button, Empty } from '@/components/ui';
import { LettersMark, OnGround, TextSizeBar } from '@/features/adhkar/adhkar-session-screen';
import { DhikrText } from '@/features/adhkar/dhikr-text';
import { HeadButton } from '@/features/adhkar/gilded-adhkar';
import { TEXT_SCALES } from '@/features/adhkar/progress';
import { useAdhkar } from '@/features/adhkar/provider';
import { withAlpha } from '@/features/quran-reader/design';
import { gild } from '@/features/quran-reader/gilding';
import { ReaderIcon, type ReaderIconName } from '@/features/quran-reader/components/ui/reader-icon';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { openSection } from '@/features/tajweed/contents';
import { useTajweed } from '@/features/tajweed/provider';
import { t } from '@/i18n';
import { rangeOf } from './book-screen';
import { BOOK_UNITS, bookOf, chapterAt, isBookId, isPoem, lessonOn, type Book, type Chapter, type HadithPart, type Verse } from './books';
import { isKnown, knownIn } from './progress';
import { useMutun } from './provider';

/** A chapter of a book, or a hadith: to read, to test oneself on with its words out of sight, and to mark as memorised. */
export function TextScreen() {
  useKeepAwakeWhileShown('mutun');
  const { palette: p } = useReadingPreferences();
  const { book: id, unit } = useLocalSearchParams<{ book?: string; unit?: string }>(), { ready } = useMutun();
  const at = Number(unit), found = isBookId(id) && Number.isInteger(at) && at >= 1 && at <= BOOK_UNITS[id];
  if (found) return ready ? <Reading key={`${id}${at}`} book={bookOf(id)} start={at} /> : <SafeAreaView style={{ flex: 1, backgroundColor: p.background }} />;
  return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar title={t('mutun.title')} palette={p} back={{ label: t('mutun.back'), onPress: () => router.replace('/mutun') }} />
    <View style={page.content}><Empty icon="alert" palette={p} title={t('mutun.missing')} description={t('mutun.missingDetail')} /></View>
  </SafeAreaView>;
}

function Reading({ book, start }: { book: Book; start: number }) {
  const { palette: p } = useReadingPreferences(), { foil, hideMuted } = gild(p);
  const { open } = useMutun(), { state: { textSize }, setTextSize } = useAdhkar();
  const { id, chapters, verses, hadiths } = book, poem = isPoem(id);
  const [at, setAt] = useState(() => chapterAt(book, start));
  const [testing, setTesting] = useState(false), [sizing, setSizing] = useState(false);
  const chapter = chapters[at], scale = TEXT_SCALES[textSize] ?? 1;
  const scroll = useRef<ScrollView>(null);
  // How far down each verse lies, to open at one and to know which is at the top.
  const places = useRef(new Map<number, number>()), list = useRef(0), sought = useRef<number | null>(start > chapters[chapterAt(book, start)].from ? start : null);
  const seek = () => {
    const unit = sought.current, y = unit === null ? undefined : places.current.get(unit);
    if (y === undefined || !list.current) return;
    sought.current = null;
    requestAnimationFrame(() => scroll.current?.scrollTo({ y: list.current + y - 12, animated: false }));
  };
  useEffect(() => { open(id, sought.current ?? chapter.from); }, [open, id, chapter.from]);
  const settle = useCallback(({ nativeEvent: { contentOffset: { y } } }: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!poem) return;
    const top = [...places.current].filter(([, place]) => list.current + place <= y + 40).reduce((most, [unit]) => Math.max(most, unit), chapter.from);
    open(id, Math.min(top, chapter.to));
  }, [poem, open, id, chapter]);
  const go = (next: number) => { places.current.clear(); sought.current = null; setTesting(false); setAt(next); scroll.current?.scrollTo({ y: 0, animated: false }); };
  return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar open title={t(`mutun.books.${id}.title`)} palette={p} back={{ label: t('mutun.backToBook'), onPress: () => router.canGoBack() ? router.back() : router.replace({ pathname: '/mutun/[book]', params: { book: id } }) }}
      actions={<OnGround render={(on) => <HeadButton label={t('adhkar.session.textSize')} expanded={sizing} onPress={() => setSizing((was) => !was)} palette={on}><LettersMark color={sizing ? on.ornament : on.foreground} /></HeadButton>} />} />
    <LeatherBand palette={p} style={{ paddingTop: 0 }}>
      <Text accessibilityRole="header" style={{ color: foil, fontSize: 24, lineHeight: 41, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{chapter.title}</Text>
      <Text style={{ color: hideMuted, fontSize: 15, lineHeight: 23, textAlign: 'center' }}>{poem ? rangeOf(chapter) : t('mutun.hadith', { number: chapter.from })}</Text>
      {sizing && <OnGround render={(on) => <TextSizeBar step={textSize} palette={on} onChange={setTextSize} />} />}
    </LeatherBand>
    <ScrollView ref={scroll} showsVerticalScrollIndicator={false} onMomentumScrollEnd={settle} onScrollEndDrag={settle} contentContainerStyle={[page.content, { flexGrow: 1, paddingTop: 10, paddingBottom: 26, gap: 12 }]}>
      <Lesson book={book} chapter={chapter} />
      {testing && <Text style={{ color: p.mutedForeground, fontSize: 15, lineHeight: 24, textAlign: 'center' }}>{t(poem ? 'mutun.hintVerses' : 'mutun.hintWords')}</Text>}
      {verses ? <View onLayout={(e) => { list.current = Math.max(1, e.nativeEvent.layout.y); seek(); }}>
        {verses.slice(chapter.from - 1, chapter.to).map((verse, i) => <VerseLine key={`${chapter.from + i}${testing}`} book={book} unit={chapter.from + i} verse={verse} testing={testing} scale={scale} last={chapter.from + i === chapter.to} onPlace={(y) => { places.current.set(chapter.from + i, y); seek(); }} />)}
      </View> : <Hadith key={`${at}${testing}`} parts={hadiths![at]} testing={testing} scale={scale} />}
      <Known book={book} chapter={chapter} />
    </ScrollView>
    <LeatherFoot palette={p} style={{ paddingTop: 4, paddingBottom: 6 }}>
      <View style={s.foot}>
        <FootWord icon="chevron-right" label={t(poem ? 'mutun.previous' : 'mutun.previousHadith')} disabled={at === 0} onPress={() => go(at - 1)} palette={p} />
        <View style={{ flex: 1, alignItems: 'center' }}><WordButton icon={testing ? 'eye' : 'eye-off'} onPress={() => setTesting((was) => !was)} palette={p}>{t(testing ? 'mutun.show' : 'mutun.hide')}</WordButton></View>
        <FootWord icon="chevron" label={t(poem ? 'mutun.next' : 'mutun.nextHadith')} disabled={at === chapters.length - 1} onPress={() => go(at + 1)} palette={p} />
      </View>
    </LeatherFoot>
  </SafeAreaView>;
}

/** An arrow at the foot, to the chapter before or after. */
function FootWord({ icon, label, disabled, onPress, palette }: { icon: ReaderIconName; label: string; disabled: boolean; onPress: () => void; palette: ReaderPalette }) {
  const p = useGroundPalette(palette), { foil } = gild(palette);
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} hitSlop={6}
    style={({ pressed }) => [s.arrow, { borderColor: withAlpha(p.ornament, 0.6), opacity: disabled ? 0.3 : pressed ? 0.6 : 1 }]}><ReaderIcon name={icon} color={foil} size={20} /></Pressable>;
}

/** The section of the tajweed course on the chapter, where the riwayah read has one. */
function Lesson({ book, chapter }: { book: Book; chapter: Chapter }) {
  const { palette: p } = useReadingPreferences(), { lessons } = useTajweed();
  const [lessonId, partId] = lessonOn(book.id, chapter) ?? [], lesson = lessons.find((l) => l.id === lessonId), part = lesson?.parts.findIndex((x) => x.id === partId) ?? -1;
  if (!lesson || part < 0 || !partId) return null;
  return <WordButton icon="learn" onPress={() => openSection({ lesson, part })} palette={p}>{t('mutun.lesson', { title: t(`tajweed.parts.${partId}.title`) })}</WordButton>;
}

/** A verse in its two halves, one under the other, and its number, gold once it is memorised. To test oneself the second half is out of sight until the verse is pressed. */
function VerseLine({ book, unit, verse, testing, scale, last, onPlace }: { book: Book; unit: number; verse: Verse; testing: boolean; scale: number; last: boolean; onPlace: (y: number) => void }) {
  const { palette: p } = useReadingPreferences(), { state, mark } = useMutun();
  const [shown, setShown] = useState(false);
  const known = isKnown(state, book.id, unit), hidden = testing && !shown, size = Math.round(21 * scale);
  const words = { color: p.foreground, fontFamily: 'ReaderNaskhSemibold', fontSize: size, lineHeight: Math.round(size * 1.85) } as const;
  const halves = <>
    <Text style={words}>{verse[0]}</Text>
    <View>
      <Text style={[words, { textAlign: 'left' }, hidden && { opacity: 0 }]} accessibilityElementsHidden={hidden} importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'}>{verse[1]}</Text>
      {hidden && <View accessible accessibilityLabel={t('mutun.hidden')} style={[StyleSheet.absoluteFill, { justifyContent: 'center', alignItems: 'flex-end' }]}><View style={{ width: '72%', height: 1.4, backgroundColor: withAlpha(p.ornament, 0.5) }} /></View>}
    </View>
  </>;
  return <View onLayout={(e) => onPlace(e.nativeEvent.layout.y)} style={[s.verse, { borderColor: withAlpha(p.ornament, 0.16), borderBottomWidth: last ? 0 : 1 }]}>
    <Pressable accessibilityRole="checkbox" accessibilityLabel={t('mutun.markVerse', { number: unit })} accessibilityState={{ checked: known }} aria-checked={known} onPress={() => mark(book.id, [unit], !known)} hitSlop={6} style={({ pressed }) => ({ paddingTop: 2, opacity: pressed ? 0.6 : 1 })}>
      <NumberSeal value={unit} on={known} size={38} palette={p} />
    </Pressable>
    {testing ? <Pressable accessibilityRole="button" onPress={() => setShown((was) => !was)} style={{ flex: 1, minWidth: 0 }}>{halves}</Pressable> : <View style={{ flex: 1, minWidth: 0 }}>{halves}</View>}
  </View>;
}

/** A hadith: who told it, its words, and who reported it. To test oneself its words come back one by one as it is pressed. */
function Hadith({ parts, testing, scale }: { parts: readonly HadithPart[]; testing: boolean; scale: number }) {
  const { palette: p } = useReadingPreferences();
  const counts = parts.map((part) => part.text.split(' ').length), all = counts.reduce((a, b) => a + b, 0);
  // The first words stay, to begin from.
  const [shown, setShown] = useState(2);
  const size = Math.round(23 * scale), small = Math.round(17 * scale), words = { color: p.foreground, fontFamily: 'ReaderNaskh', fontSize: size, lineHeight: Math.round(size * 1.85) } as const;
  const body = <View style={{ gap: 14 }}>{parts.map((part, i) => {
    const before = counts.slice(0, i).reduce((a, b) => a + b, 0), left = Math.max(0, shown - before), list = part.text.split(' ');
    return <View key={i} style={{ gap: 8 }}>
      <Text style={{ color: p.mutedForeground, fontFamily: 'ReaderNaskh', fontSize: small, lineHeight: Math.round(small * 1.8) }}>{part.from}</Text>
      {testing && shown < all ? <Text style={words}>{list.slice(0, left).join(' ')}{left < list.length && <Text style={{ color: 'transparent' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">{` ${list.slice(left).join(' ')}`}</Text>}</Text>
        : <DhikrText text={part.text} size={size} color={p.foreground} ornament={p.ornament} justified={{ hiddenColor: p.background }} />}
      {!!part.by && <Text style={{ color: p.ornament, fontFamily: 'ReaderNaskh', fontSize: small, lineHeight: Math.round(small * 1.8) }}>{part.by}</Text>}
    </View>;
  })}</View>;
  return testing && shown < all ? <Pressable accessibilityRole="button" accessibilityHint={t('mutun.hintWords')} onPress={() => setShown((n) => n + 1)} style={{ flexGrow: 1 }}>{body}</Pressable> : body;
}

/** The whole chapter, or the hadith, memorised at once; or taken back. */
function Known({ book, chapter }: { book: Book; chapter: Chapter }) {
  const { palette: p } = useReadingPreferences(), { state, mark } = useMutun();
  const poem = isPoem(book.id), total = chapter.to - chapter.from + 1, all = knownIn(state, book.id, chapter.from, chapter.to) === total;
  const units = Array.from({ length: total }, (_, i) => chapter.from + i);
  return <View style={{ alignItems: 'center', gap: 2, marginTop: 6 }}>
    <Button variant={all ? 'ghost' : 'outline'} icon={all ? 'check' : undefined} palette={p} onPress={() => mark(book.id, units, !all)}>{t(all ? poem ? 'mutun.knownChapter' : 'mutun.knownHadith' : poem ? 'mutun.markChapter' : 'mutun.markHadith')}</Button>
    {poem && !knownIn(state, book.id) && <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 22, textAlign: 'center' }}>{t('mutun.markHint')}</Text>}
  </View>;
}

const s = StyleSheet.create({
  foot: { flexDirection: 'row', alignItems: 'center', width: '100%', paddingHorizontal: 4 },
  arrow: { width: 46, height: 46, borderRadius: 23, borderWidth: 1.2, alignItems: 'center', justifyContent: 'center' },
  verse: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingVertical: 10 },
});
