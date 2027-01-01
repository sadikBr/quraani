import { useRef, useState } from 'react';
import { AccessibilityInfo, Platform, Pressable, ScrollView, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { Modal } from '@/components/app-modal';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { Section } from '@/components/craft/page';
import { NumberSeal, pairs, SheetHead, sheetLine, sheetShape } from '@/components/gilding/sheet';
import { AnimatedSafeAreaView, GestureDetector, GestureHandlerRootView, useSwipeToClose } from '@/components/swipe-to-close';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-icon';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { formatList, t } from '@/i18n';
import { lessonTitle, surahName, type Lesson, type PartId } from './lessons';
import { isRead, knowledge, lessonKnowledge, type Place } from './progress';
import { useTajweed } from './provider';

export const openSection = ({ lesson, part }: Place, how: 'push' | 'replace' = 'push') => router[how]({ pathname: '/tajweed/[lesson]', params: { lesson: lesson.id, ...(lesson.surah ? {} : { part: lesson.parts[part].id }) } });
const partTitle = (id: PartId) => t(`tajweed.parts.${id}.title`);
export const sectionTitle = ({ lesson, part }: Place) => partTitle(lesson.parts[part].id);

/** The table of contents: every lesson under its chapter, opening to its sections, and the short surahs. */
export function Contents({ at, onOpen, onHere, palette: p }: { /** Where one is reading: its lesson is open. */ at?: Place; onOpen: (place: Place) => void; /** Told how far down that lesson lies, once it is laid out. */ onHere?: (y: number) => void; palette: ReaderPalette }) {
  const { lessons } = useTajweed();
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set(at ? [at.lesson.id] : []));
  const toggle = (id: string) => setOpen((now) => { const next = new Set(now); if (!next.delete(id)) next.add(id); return next; });
  const here = useRef<{ chapter?: number; lesson?: number }>({});
  const place = (found: typeof here.current) => {
    Object.assign(here.current, found);
    const { chapter, lesson } = here.current;
    if (chapter !== undefined && lesson !== undefined) onHere?.(chapter + lesson);
  };
  return <View style={{ gap: 28 }}>
    {[...new Set(lessons.map((l) => l.chapter))].map((chapter) => {
      const all = lessons.filter((l) => l.chapter === chapter);
      return <View key={chapter} onLayout={at?.lesson.chapter === chapter ? (e) => place({ chapter: e.nativeEvent.layout.y, ...(at.lesson.surah ? { lesson: 0 } : {}) }) : undefined}><Section title={t(`tajweed.chapters.${chapter}`)} palette={p}>
        {chapter === 'surahs' ? <Surahs lessons={all} at={at} onOpen={onOpen} palette={p} />
          : <View>{all.map((lesson, i) => <LessonEntry key={lesson.id} onLayout={at?.lesson.id === lesson.id ? (e) => place({ lesson: e.nativeEvent.layout.y }) : undefined} lesson={lesson} at={at?.lesson.id === lesson.id ? at.part : undefined} open={open.has(lesson.id)} last={i === all.length - 1} onToggle={() => toggle(lesson.id)} onOpen={onOpen} palette={p} />)}</View>}
      </Section></View>;
    })}
  </View>;
}

function LessonEntry({ lesson, at, open, last, onToggle, onOpen, onLayout, palette: p }: { onLayout?: (e: LayoutChangeEvent) => void; lesson: Lesson; at?: number; open: boolean; last: boolean; onToggle: () => void; onOpen: (place: Place) => void; palette: ReaderPalette }) {
  const { state } = useTajweed();
  const title = lessonTitle(lesson), total = lesson.parts.length, read = lesson.parts.filter((x) => isRead(state, lesson, x.id)).length, tested = lessonKnowledge(state, lesson);
  const detail = tested ? t(`tajweed.index.${tested}`) : read === total ? t('tajweed.index.readAll') : read ? t('tajweed.index.read', { read, total }) : t('tajweed.index.sections', { count: total });
  return <View onLayout={onLayout} style={{ borderColor: sheetLine(p), borderBottomWidth: last ? 0 : 1 }}>
    <Pressable accessibilityRole="button" accessibilityLabel={formatList([t('tajweed.numbered', { number: lesson.number, title }), detail])} accessibilityState={{ expanded: open }} aria-expanded={open} onPress={onToggle} style={({ pressed }) => [s.lesson, { opacity: pressed ? 0.6 : 1 }]}>
      <NumberSeal value={lesson.number} on={read === total} palette={p} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ color: p.foreground, fontSize: 19, lineHeight: 31, fontFamily: 'ReaderNaskhBold' }}>{title}</Text>
        <Text style={{ color: tested === 'weak' ? p.destructive : tested ? p.ornament : p.mutedForeground, fontSize: 14, lineHeight: 21, fontWeight: tested ? '600' : '400' }}>{detail}</Text>
      </View>
      <View style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }}><ReaderIcon name="chevron-down" color={p.mutedForeground} size={18} /></View>
    </Pressable>
    {open && <View style={{ paddingStart: 16, paddingBottom: 12 }}>{lesson.parts.map((part, i) => {
      const here = at === i, done = isRead(state, lesson, part.id), known = knowledge(state, part.id), said = known ? t(`tajweed.index.${known}`) : '';
      return <Pressable key={part.id} accessibilityRole="link" accessibilityLabel={formatList([partTitle(part.id), ...(done ? [t('tajweed.index.readOne')] : []), ...(said ? [said] : [])])} accessibilityState={{ selected: here }} onPress={() => onOpen({ lesson, part: i })}
        style={({ pressed }) => [s.part, { opacity: pressed ? 0.6 : 1 }]}>
        {/* Gold once it is read. */}
        <View aria-hidden style={{ width: 9, height: 9, borderWidth: 1.3, borderColor: p.ornament, backgroundColor: done ? p.ornament : 'transparent', transform: [{ rotate: '45deg' }] }} />
        <Text style={{ flex: 1, minWidth: 0, color: here ? p.ornament : p.foreground, fontSize: 17, lineHeight: 27, fontWeight: here ? '700' : '400' }}>{partTitle(part.id)}</Text>
        {known === 'known' ? <ReaderIcon name="check" color={p.ornament} size={16} /> : !!said && <Text style={{ color: p.destructive, fontSize: 14, lineHeight: 21, fontWeight: '600' }}>{said}</Text>}
      </Pressable>;
    })}</View>}
  </View>;
}

/** The short surahs, two to a line: each its number on a star, gold once it was read. */
function Surahs({ lessons, at, onOpen, palette: p }: { lessons: readonly Lesson[]; at?: Place; onOpen: (place: Place) => void; palette: ReaderPalette }) {
  const { state } = useTajweed();
  return <View>
    <Text style={{ marginTop: -8, marginBottom: 6, color: p.mutedForeground, fontSize: 15, lineHeight: 24 }}>{t('tajweed.practice.detail')}</Text>
    {pairs(lessons).map((pair, i, all) => <View key={pair[0].id} style={{ flexDirection: 'row', borderColor: sheetLine(p), borderBottomWidth: i === all.length - 1 ? 0 : 1 }}>{pair.map((lesson) => {
      const done = isRead(state, lesson), here = at?.lesson.id === lesson.id;
      return <Pressable key={lesson.id} accessibilityRole="link" accessibilityLabel={formatList([lessonTitle(lesson), ...(done ? [t('tajweed.index.readOne')] : [])])} accessibilityState={{ selected: here }} onPress={() => onOpen({ lesson, part: 0 })} style={({ pressed }) => [s.surah, { opacity: pressed ? 0.6 : 1 }]}>
        <NumberSeal value={lesson.surah!} on={done} palette={p} />
        <Text style={{ flex: 1, minWidth: 0, color: here ? p.ornament : p.foreground, fontSize: 19, lineHeight: 30, fontFamily: 'ReaderNaskhBold' }}>{surahName(lesson.surah!)}</Text>
      </Pressable>;
    })}{pair.length === 1 && <View style={{ flex: 1 }} />}</View>)}
  </View>;
}

/** The same contents, from any section: to go straight to another. */
export function ContentsSheet({ at, onClose }: { at: Place; onClose: () => void }) {
  const { palette: p } = useReadingPreferences();
  const close = useRef<View>(null), scroll = useRef<ScrollView>(null), shown = useRef(false), swipe = useSwipeToClose(onClose);
  // It opens at the lesson one is in; not moved again after that.
  const reveal = (y: number) => { if (shown.current) return; shown.current = true; requestAnimationFrame(() => scroll.current?.scrollTo({ y, animated: false })); };
  const go = (place: Place) => { onClose(); if (place.lesson !== at.lesson || place.part !== at.part) openSection(place, 'replace'); };
  return <Modal transparent visible animationType="slide" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}
    onShow={() => { if (Platform.OS === 'web') close.current?.focus(); else if (close.current) AccessibilityInfo.sendAccessibilityEvent(close.current, 'focus'); }}>
    <GestureHandlerRootView style={{ flex: 1 }}>
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: p.overlay }}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end' }}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('common.close')} onPress={onClose} style={StyleSheet.absoluteFill} />
        <GestureDetector gesture={swipe.gesture}><AnimatedSafeAreaView edges={['bottom']} accessibilityViewIsModal onLayout={swipe.onSheetLayout} onAccessibilityEscape={onClose} style={[sheetShape, { height: '88%', backgroundColor: p.background }, swipe.sheetStyle]} {...(Platform.OS === 'web' ? { dir: 'rtl' } : {})}>
          <View onLayout={swipe.onHeaderLayout}><SheetHead title={t('tajweed.index.title')} subtitle={t('tajweed.index.detail')} palette={p} onClose={onClose} closeLabel={t('common.close')} closeRef={close} /></View>
          <GestureDetector gesture={swipe.scrollGesture}><ScrollView {...swipe.scrollProps} ref={scroll} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 24 }}><Contents at={at} onOpen={go} onHere={reveal} palette={p} /></ScrollView></GestureDetector>
        </AnimatedSafeAreaView></GestureDetector>
      </View>
    </SafeAreaView>
    </GestureHandlerRootView>
  </Modal>;
}

const s = StyleSheet.create({
  lesson: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 72, paddingVertical: 10 },
  part: { flexDirection: 'row', alignItems: 'center', gap: 26, minHeight: 48, paddingVertical: 6 },
  surah: { flex: 1, minWidth: 0, minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 10 },
});
