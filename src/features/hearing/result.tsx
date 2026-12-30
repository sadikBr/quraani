import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text as QuranText, View } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { Section } from '@/components/craft/page';
import { sheetLine } from '@/components/gilding/sheet';
import { Alert, Button } from '@/components/ui';
import { refAt, shapeOf } from '@/features/halaqat/model';
import type { PlanIndex } from '@/features/plans/engine';
import type { Grade } from '@/features/practice/engine';
import { BoardClasp, GradeStone, PlaceName, ScoreBoard } from '@/features/practice/pieces';
import { usePractice } from '@/features/practice/provider';
import { placeLabel, useOpenInMushaf } from '@/features/practice/session-screen';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-chrome';
import { readerLayout, withAlpha } from '@/features/quran-reader/design';
import { useQuranFont } from '@/features/quran-reader/hooks/use-quran-font';
import type { Riwayah } from '@/features/quran-reader/riwayat';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { formatClock } from '@/features/recitation/clock';
import { formatList, formatNumber, t } from '@/i18n';
import type { HeardWord } from './follow';
import type { ListeningProblem } from './listener';
import { byAyah } from './live';
import { summarize, type Spot } from './results';

const told = (x: Spot) => x.kind === 'hint' ? t('hearing.result.hint') : x.kind === 'wrong' && x.heard ? t('hearing.result.wrong', { words: x.heard }) : t('hearing.result.missed');
const outcome = (x: Spot) => x.kind === 'hint' ? '' : !x.fixed ? t('hearing.result.open') : x.hinted ? t('hearing.result.fixedWithHint') : x.tries ? t('hearing.result.fixed', { count: x.tries + 1 }) : t('hearing.result.fixedAtOnce');

/** How the recitation went: on its board what was right the first time, its figures, each place it was held at, and adding it to the user's record. */
export function Result({ index, words, ms, problem, riwayah, palette: p, onAgain, onOther }: {
  index: PlanIndex; words: readonly HeardWord[]; ms: number; problem: ListeningProblem | null; riwayah: Riwayah; palette: ReaderPalette; onAgain: () => void; onOther: () => void;
}) {
  const { record } = usePractice();
  const font = useQuranFont(riwayah);
  const open = useOpenInMushaf(riwayah);
  const summary = useMemo(() => summarize(words), [words]);
  const [dismissed, setDismissed] = useState<Record<string, boolean>>({});
  const [saved, setSaved] = useState(false);
  const ayahs = useMemo(() => new Map(byAyah(words).map((a) => [a.ayah, a.words.map((x) => x.word)])), [words]);
  const notice = problem && <Alert palette={p}>{t(`hearing.problems.${problem}`)}</Alert>;
  const again = <Button variant="outline" size="lg" icon="mic" palette={p} block onPress={onAgain}>{t('hearing.result.again')}</Button>, other = <Button variant="ghost" palette={p} block onPress={onOther}>{t('hearing.result.other')}</Button>;
  if (!summary.total) return <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
    <ScoreBoard value={0} above={t('hearing.result.nothing')} palette={p} label={t('hearing.result.nothing')} />
    <BoardClasp icon="mic" label={t('hearing.result.again')} onPress={onAgain} palette={p} />
    <View style={s.body}>{notice}<Text style={{ color: p.foreground, fontSize: 15.5, lineHeight: 26, textAlign: 'center' }}>{t('hearing.result.nothingDetail')}</Text>{other}</View>
  </ScrollView>;

  const shape = shapeOf(index);
  const key = (ayah: number) => { const ref = refAt(shape, ayah); return `${ref.surah}:${ref.ayah}`; };
  // An ayah counts by the worst of its places that stand; with none left, it was recited right if it was all heard.
  const grades = [...ayahs].flatMap(([ayah, list]): { key: string; grade: Grade }[] => {
    const mine = summary.spots.filter((x) => x.ayah === ayah), standing = mine.filter((x) => !dismissed[x.id]);
    if (standing.length) return [{ key: key(ayah), grade: standing.some((x) => x.kind !== 'hint') ? 'wrong' : 'hesitant' }];
    return list.every((w) => w.status === 'ok') ? [{ key: key(ayah), grade: 'good' }] : [];
  });
  const clean = summary.done && !summary.spots.length, whole = summary.ayahs.filter((a) => a.state !== 'open').length;
  const text = (ayah: number, spot?: Spot) => font.loaded && <QuranText style={[s.ayah, { fontFamily: font.fontFamily, color: p.foreground }]}>
    {ayahs.get(ayah)!.map((w, i) => {
      const marked = spot ? w.word >= spot.first && w.word <= spot.last : w.status === 'unclear', tone = spot && spot.kind !== 'hint' ? p.destructive : p.warning;
      return <QuranText key={i} style={marked ? { color: spot ? tone : p.foreground, backgroundColor: withAlpha(tone, 0.15) } : undefined}>{font.display(w.text)}</QuranText>;
    })}
  </QuranText>;
  const saving = !saved && grades.length > 0, percent = Math.floor(100 * summary.first / summary.total);
  return <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
    <ScoreBoard value={summary.first / summary.total} figure={t('hearing.result.percent', { value: percent })} below={t('hearing.result.first')} palette={p} label={formatList([t('hearing.result.percent', { value: percent }), t('hearing.result.first')])} />
    {saving ? <BoardClasp label={t('hearing.result.save')} onPress={() => { record(riwayah, grades); setSaved(true); }} palette={p} /> : <BoardClasp icon="mic" label={t('hearing.result.again')} onPress={onAgain} palette={p} />}
    <View style={s.body}>
      {(saved || saving) && <Text accessibilityLiveRegion="polite" style={{ marginTop: -8, color: saved ? p.ornament : p.mutedForeground, fontSize: saved ? 15 : 13.5, lineHeight: 22, fontWeight: saved ? '600' : '400', textAlign: 'center' }}>{saved ? t('hearing.result.saved') : t('hearing.result.saveDetail')}</Text>}
      {notice}
      <View>
        <Text accessibilityRole="header" style={{ color: p.foreground, fontSize: 24, lineHeight: 40, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{clean ? t('hearing.result.clean') : summary.done ? t('hearing.result.title') : t('hearing.result.partial')}</Text>
        {(clean || !summary.done) && <Text style={{ color: p.mutedForeground, fontSize: 15, lineHeight: 24, textAlign: 'center' }}>{clean ? t('hearing.result.cleanDetail') : t('hearing.result.reached', { at: whole, count: summary.ayahs.length })}</Text>}
      </View>
      <View style={{ flexDirection: 'row' }}>
        {([[t('hearing.result.words', { count: summary.streak }), t('hearing.result.streak')], [formatNumber(summary.spots.length), t('hearing.result.stops')], [formatClock(ms), t('hearing.result.time')]] as const).map(([value, label], i) => <View key={label} accessible accessibilityLabel={`${label}: ${value}`} style={[s.figure, i > 0 && { borderStartWidth: 1, borderColor: sheetLine(p) }]}>
          <Text style={{ color: p.ornament, fontSize: 21, lineHeight: 34, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{value}</Text>
          <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 20, textAlign: 'center' }}>{label}</Text>
        </View>)}
      </View>
      {summary.spots.length > 0 && <Section title={t('hearing.result.stops')} palette={p}>
        <View style={{ marginTop: -6 }}>{summary.spots.map((spot, i) => {
          const off = !!dismissed[spot.id];
          return <View key={spot.id} style={{ paddingVertical: 14, gap: 8, borderTopWidth: i ? 1 : 0, borderColor: sheetLine(p) }}>
            <Pressable accessibilityRole="link" accessibilityLabel={placeLabel(index, spot.ayah)} accessibilityHint={t('hearing.result.openInMushaf')} onPress={() => open(index, spot.ayah)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, opacity: off ? 0.55 : 1 }}>
              <GradeStone grade={spot.kind === 'hint' ? 'hesitant' : 'wrong'} size={30} />
              <View style={{ flex: 1 }}><PlaceName index={index} ayah={spot.ayah} palette={p} /></View>
              <ReaderIcon name="chevron" color={p.mutedForeground} size={16} />
            </Pressable>
            <View style={{ opacity: off ? 0.55 : 1 }}>{text(spot.ayah, spot)}</View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: p.foreground, fontSize: 14.5, lineHeight: 23, fontWeight: '600' }}>{told(spot)}</Text>
                {!!outcome(spot) && <Text style={{ color: p.mutedForeground, fontSize: 13.5, lineHeight: 21 }}>{outcome(spot)}</Text>}
              </View>
              {!saved && spot.kind !== 'hint' && <Button size="sm" variant={off ? 'secondary' : 'outline'} selected={off} palette={p} onPress={() => setDismissed({ ...dismissed, [spot.id]: !off })}>{off ? t('hearing.result.dismissed') : t('hearing.result.dismiss')}</Button>}
            </View>
          </View>;
        })}</View>
      </Section>}
      {summary.unclear.length > 0 && <Section title={t('hearing.result.unclearTitle')} palette={p}>
        <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 22, marginTop: -8 }}>{t('hearing.result.unclearDetail')}</Text>
        <View>{summary.unclear.slice(0, 12).map((ayah, i) => <Pressable key={ayah} accessibilityRole="link" accessibilityLabel={placeLabel(index, ayah)} accessibilityHint={t('hearing.result.openInMushaf')} onPress={() => open(index, ayah)} style={({ pressed }) => ({ paddingVertical: 12, gap: 6, borderTopWidth: i ? 1 : 0, borderColor: sheetLine(p), opacity: pressed ? 0.6 : 1 })}>
          <PlaceName index={index} ayah={ayah} palette={p} />{text(ayah)}
        </Pressable>)}</View>
      </Section>}
      <View style={{ gap: 4 }}>{saving && again}{other}</View>
    </View>
  </ScrollView>;
}

const s = StyleSheet.create({
  ayah: { fontSize: 23, lineHeight: 48, textAlign: 'center', writingDirection: 'rtl' },
  body: { width: '100%', maxWidth: readerLayout.maxWidth, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 20, gap: 24 },
  figure: { flex: 1, minWidth: 0, alignItems: 'center', paddingHorizontal: 6 },
});
