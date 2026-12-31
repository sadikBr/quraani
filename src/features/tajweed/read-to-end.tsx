import { useCallback, useRef, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { page } from './lesson-parts';
import type { Lesson } from './lessons';
import { useTajweed } from './provider';

/** The page of a section or a surah: once its end is seen, it was read. */
export function ReadToEnd({ lesson, part, head, children }: { lesson: Lesson; part: string; head: ReactNode; children: ReactNode }) {
  const { read } = useTajweed();
  const seen = useRef({ room: 0, length: 0, y: 0, done: false });
  const look = useCallback((change: Partial<typeof seen.current>) => {
    Object.assign(seen.current, change);
    const { room, length, y, done } = seen.current;
    if (done || !room || !length || y + room < length - 60) return;
    seen.current.done = true;
    read(lesson.id, part);
  }, [read, lesson.id, part]);
  return <ScrollView showsVerticalScrollIndicator={false} scrollEventThrottle={100} onLayout={(e) => look({ room: e.nativeEvent.layout.height })} onContentSizeChange={(_, length) => look({ length })} onScroll={(e) => look({ y: e.nativeEvent.contentOffset.y })}>
    {head}
    <View style={page}>{children}</View>
  </ScrollView>;
}
