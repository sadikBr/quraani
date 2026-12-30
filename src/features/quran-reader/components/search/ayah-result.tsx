import { memo, useMemo } from 'react';
import { Platform, Pressable, StyleSheet, Text as QuranText, View } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { WordButton } from '@/components/gilding/lines';
import { Ribbon } from '@/components/gilding/pieces';
import { sheetLine } from '@/components/gilding/sheet';
import { createArabicMatcher, normalizeArabicSearch, searchableArabic, type QuranSearchResult } from '../../utils/search';
import type { ReaderPalette } from '../../theme';
import { withAlpha } from '../../design';
import { SurahName } from '../ui/surah-name';
import { formatList, t } from '@/i18n';

/**
 * The words of `text` (split at its spaces) that a search for `query` found, as runs of plain and
 * found words in order; null when nothing is looked for. A word is found when it is part of a
 * shortest stretch of words that matches.
 */
function foundRuns(text: string, query: string): { text: string; found: boolean }[] | null {
  const matches = createArabicMatcher(query);
  if (!matches) return null;
  const words = text.split(' ');
  const span = normalizeArabicSearch(query).split(' ').length;
  const found = new Set<number>();
  const fits = (i: number, j: number) => matches(searchableArabic(words.slice(i, j + 1).join(' ')));
  for (let i = 0; i < words.length; i++) {
    for (let j = i; j < Math.min(words.length, i + span + 1); j++) {
      if (!fits(i, j)) continue;
      // The stretch must need its first word: otherwise it is found from the next word on.
      if (i < j && fits(i + 1, j)) break;
      for (let x = i; x <= j; x++) found.add(x);
      break;
    }
  }
  if (!found.size) return null;
  const runs: { text: string; found: boolean }[] = [];
  words.forEach((word, i) => {
    const last = runs[runs.length - 1], on = found.has(i);
    // The space before a word goes with the run before it, so a found run is the words alone.
    if (last && last.found === on) last.text += ` ${word}`;
    else { if (last) last.text += ' '; runs.push({ text: word, found: on }); }
  });
  return runs;
}

/**
 * An ayah found or kept, on the page itself and set as in the mushaf: its surah's name in the
 * calligraphy of its title and its number at the head, then the ayah in the mushaf's script,
 * closed by its own ayah mark, the words searched for written in gold (as a manuscript rubricates).
 * A tap opens it in the mushaf. The ribbon at its corner marks it: silk once it is kept, its
 * outline before.
 */
export const AyahResult = memo(function AyahResult({ item, palette: p, fontFamily, display = (text) => text, marker, query = '', lines = 4, bookmarked, canSave, onOpen, onSave, note = '', groups = [], onNote }: {
  item: QuranSearchResult; palette: ReaderPalette; fontFamily: string; bookmarked: boolean; canSave: boolean; onOpen: () => void; onSave: () => void;
  /** The text as the font draws it (see `quranScript`); applied word by word. */
  display?: (text: string) => string;
  /** The ayah's end mark, as the mushaf's font draws it (its number in a rosette). */
  marker?: string;
  /** What was searched for, to mark the words found. */
  query?: string;
  /** The most lines of the ayah shown. */
  lines?: number;
  /** What the user wrote on it, the groups it is in, and the way to change them (on the bookmarks page). */
  note?: string; groups?: readonly string[]; onNote?: () => void;
}) {
  const runs = useMemo(() => foundRuns(item.text, query), [item.text, query]);
  const { surahNumber, ayahNumber } = item.reference, place = { surah: item.surahName, ayah: ayahNumber };
  return <View style={[s.entry, { borderColor: sheetLine(p) }]}>
    <Pressable accessibilityRole="button" accessibilityLabel={t('library.result.label', { ...place, page: item.pageNumber, text: item.text })} accessibilityHint={t('library.result.hint')} onPress={onOpen}
      style={({ pressed }) => [s.body, { opacity: pressed ? 0.65 : 1 }]}>
      <View style={s.heading}>
        <SurahName number={surahNumber} name={item.surahName} size={31} color={p.ornament} />
        <View>
          <Text numberOfLines={1} style={{ color: p.foreground, fontSize: 15, lineHeight: 22, fontWeight: '700' }}>{t('library.index.item.ayah', { ayah: ayahNumber })}</Text>
          <Text numberOfLines={1} style={{ color: p.mutedForeground, fontSize: 13.5, lineHeight: 20 }}>{t('library.index.item.page', { page: item.pageNumber })}</Text>
        </View>
      </View>
      <QuranText numberOfLines={lines} style={[s.ayah, { color: p.foreground, fontFamily }]}>
        {runs ? runs.map((run, i) => <QuranText key={i} style={run.found ? { color: p.ornament } : undefined}>{display(run.text)}</QuranText>) : display(item.text)}
        {!!marker && <QuranText style={{ color: p.ornament }}>{` ${marker}`}</QuranText>}
      </QuranText>
    </Pressable>
    {onNote && (note || groups.length > 0 ? <Pressable accessibilityRole="button" accessibilityLabel={t('notes.edit')} onPress={onNote} style={({ pressed }) => [s.note, { borderColor: withAlpha(p.ornament, 0.7), opacity: pressed ? 0.65 : 1 }]}>
      {!!note && <Text numberOfLines={6} style={{ color: p.foreground, fontSize: 17, lineHeight: 29, fontFamily: 'ReaderNaskhSemibold' }}>{note}</Text>}
      {groups.length > 0 && <Text style={{ color: p.ornament, fontSize: 15, lineHeight: 23, fontWeight: '600' }}>{formatList(groups)}</Text>}
    </Pressable> : <View style={{ alignItems: 'flex-start' }}><WordButton icon="note" label={t('notes.edit')} onPress={onNote} palette={p}>{t('notes.open')}</WordButton></View>)}
    <Pressable accessibilityRole="button" accessibilityLabel={bookmarked ? t('library.result.unsaveLabel', place) : t('library.result.saveLabel', place)} accessibilityState={{ disabled: !canSave, selected: bookmarked }} aria-pressed={bookmarked} disabled={!canSave} onPress={onSave}
      style={({ pressed }) => [s.ribbon, { opacity: !canSave ? 0.4 : pressed ? 0.6 : 1 }]}><Ribbon width={19} height={42} on={bookmarked} palette={p} /></Pressable>
  </View>;
});

const s = StyleSheet.create({
  entry: { paddingTop: 14, paddingBottom: 14, borderBottomWidth: 1, gap: 8 },
  body: { gap: 4 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingEnd: 48 },
  ayah: { fontSize: 24, lineHeight: 48, writingDirection: 'rtl', textAlign: Platform.OS === 'android' ? 'auto' : 'right' },
  note: { gap: 2, paddingStart: 12, borderStartWidth: 2 },
  ribbon: { position: 'absolute', top: 0, end: 0, width: 48, height: 56, alignItems: 'center' },
});
