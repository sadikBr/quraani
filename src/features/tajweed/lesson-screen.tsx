import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { PageBar } from '@/components/craft/page';
import { ClaspButton, LeatherBand } from '@/components/gilding/boards';
import { Line, WordButton } from '@/components/gilding/lines';
import { IconSeal, LeatherFoot, sheetLine } from '@/components/gilding/sheet';
import { Button } from '@/components/ui';
import { gild } from '@/features/quran-reader/gilding';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { t } from '@/i18n';
import { ContentsSheet, openSection } from './contents';
import { Body, Examples, Letters, Sources, useFigure } from './lesson-parts';
import { lessonTitle, type Lesson } from './lessons';
import type { Place } from './progress';
import { useTajweed } from './provider';
import { ReadToEnd } from './read-to-end';
import { SurahPage } from './surah-page';
import { openTest } from './test-screen';
import { useVoice } from './voice';

/** A section of a lesson, or a short surah: read in any order, from the contents or one after another. */
export function LessonScreen() {
  const { lesson: id, part: wanted } = useLocalSearchParams<{ lesson: string; part?: string }>();
  const { lessons, ready, open } = useTajweed();
  const { palette: p, preferences: { riwayah } } = useReadingPreferences();
  const lesson = lessons.find((l) => l.id === id);
  const [contents, setContents] = useState(false);
  const leave = () => router.canGoBack() ? router.back() : router.replace('/tajweed');
  const part = Math.max(0, lesson?.parts.findIndex((x) => x.id === wanted) ?? 0);
  useEffect(() => { if (ready && lesson) open(lesson.id, part); }, [ready, open, lesson, part]);
  return <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar open title={lesson ? lessonTitle(lesson) : t('tajweed.title')} palette={p} back={{ label: t('tajweed.lesson.exit'), onPress: leave }}
      actions={lesson && ready && <Button variant="ghost" icon="index" label={t('tajweed.index.title')} palette={p} onPress={() => setContents(true)} />} />
    {!lesson || !ready ? lesson && <ActivityIndicator color={p.mutedForeground} style={{ marginTop: 40 }} />
      : lesson.surah ? <SurahPage key={`${lesson.id}${riwayah}`} lesson={lesson} surah={lesson.surah} />
        : <Reading key={`${lesson.id}${part}${riwayah}`} lesson={lesson} part={part} />}
    {contents && lesson && <ContentsSheet at={{ lesson, part }} onClose={() => setContents(false)} />}
  </SafeAreaView>;
}

/** A section: its title and figure on the leather, then its words, its letters, and its examples to hear; and the way to those beside it. */
function Reading({ lesson, part: at }: { lesson: Lesson; part: number }) {
  const { palette: p, preferences: { riwayah } } = useReadingPreferences(), { foil, hideMuted } = gild(p);
  const { lessons, read } = useTajweed();
  const voice = useVoice(riwayah);
  const part = lesson.parts[at], figure = useFigure(part), beside = (step: 1 | -1): Place | undefined => {
    if (lesson.parts[at + step]) return { lesson, part: at + step };
    const other = lessons.find((l) => l.number === lesson.number + step && !l.surah);
    return other && { lesson: other, part: step === 1 ? 0 : other.parts.length - 1 };
  };
  const before = beside(-1), after = beside(1);
  const go = (place: Place) => { voice.stop(); openSection(place, 'replace'); };
  const head = <LeatherBand palette={p} style={{ paddingTop: 0, ...(figure ? { paddingBottom: 0, paddingHorizontal: 0 } : {}) }}>
    <Text style={{ color: hideMuted, fontSize: 15, lineHeight: 23, textAlign: 'center' }}>{t('tajweed.lesson.part', { part: at + 1, total: lesson.parts.length })}</Text>
    <Text accessibilityRole="header" style={{ color: foil, fontSize: 26, lineHeight: 44, fontFamily: 'ReaderNaskhBold', textAlign: 'center', marginBottom: figure ? 8 : 0 }}>{t(`tajweed.parts.${part.id}.title`)}</Text>
    {figure && <View style={{ alignItems: 'center' }}>{figure.board}</View>}
  </LeatherBand>;
  return <>
    <ReadToEnd lesson={lesson} part={part.id} head={head}>
      {figure?.list}
      <Body part={part} palette={p} />
      {part.letters && <Letters part={part} palette={p} />}
      {part.examples && <Examples part={part} voice={voice} palette={p} />}
      <Sources sources={part.sources} palette={p} />
      {at === lesson.parts.length - 1 && <View style={{ borderTopWidth: 1, borderColor: sheetLine(p) }}><Line leading={<IconSeal icon="done" palette={p} />} title={t('tajweed.lesson.test')} role="link" last onPress={() => { voice.stop(); openTest(lesson.id); }} palette={p} /></View>}
    </ReadToEnd>
    <LeatherFoot palette={p} style={{ paddingTop: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 18, width: '100%' }}>
        {before && <WordButton icon="chevron-right" onPress={() => go(before)} palette={p}>{t('tajweed.lesson.previous')}</WordButton>}
        {after ? <ClaspButton label={after.lesson === lesson ? t('tajweed.lesson.next') : t('tajweed.lesson.nextLesson')} onPress={() => { read(lesson.id, part.id); go(after); }} palette={p} />
          : <ClaspButton label={t('tajweed.test.title')} onPress={() => { read(lesson.id, part.id); voice.stop(); openTest(); }} palette={p} />}
      </View>
    </LeatherFoot>
  </>;
}
