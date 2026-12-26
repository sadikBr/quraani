import { useEffect, useMemo, useState } from 'react';
import { Animated, Platform, Pressable, ScrollView, StyleSheet, Text as QuranText, View } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { ArchPanel } from '@/components/craft/panels';
import { page, Section } from '@/components/craft/page';
import { Alert, Button, Empty } from '@/components/ui';
import { refAt, shapeOf } from '@/features/halaqat/model';
import type { PlanIndex } from '@/features/plans/engine';
import type { Grade } from '@/features/practice/engine';
import { usePractice } from '@/features/practice/provider';
import { placeLabel, useOpenInMushaf } from '@/features/practice/session-screen';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-chrome';
import { readerShape, withAlpha } from '@/features/quran-reader/design';
import { useQuranFont } from '@/features/quran-reader/hooks/use-quran-font';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { formatClock } from '@/features/recitation/clock';
import { t } from '@/i18n';
import type { HeardWord } from './follow';
import type { ListeningProblem } from './listener';
import { byAyah, useStill } from './live';
import { summarize, type Spot } from './results';
import { SessionFlower } from './session-flower';

const told = (x: Spot) => x.kind === 'hint' ? t('hearing.result.hint') : x.kind === 'wrong' && x.heard ? t('hearing.result.wrong', { words: x.heard }) : t('hearing.result.missed');
const outcome = (x: Spot) => x.kind === 'hint' ? '' : !x.fixed ? t('hearing.result.open') : x.hinted ? t('hearing.result.fixedWithHint') : x.tries ? t('hearing.result.fixed', { count: x.tries + 1 }) : t('hearing.result.fixedAtOnce');

/** How the recitation went: its flower, its figures, each place it was held at, and adding it to the user's record. */
export function Result({ index, words, ms, problem, palette: p, onAgain, onOther }: {
  index: PlanIndex; words: readonly HeardWord[]; ms: number; problem: ListeningProblem | null; palette: ReaderPalette; onAgain: () => void; onOther: () => void;
}) {
  const { preferences: { riwayah } } = useReadingPreferences();
  const { record } = usePractice();
  const font = useQuranFont(), still = useStill();
  const open = useOpenInMushaf(riwayah);
  const summary = useMemo(() => summarize(words), [words]);
  const [dismissed, setDismissed] = useState<Record<string, boolean>>({});
  const [saved, setSaved] = useState(false);
  const [opened] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (still) { opened.setValue(1); return; }
    const animation = Animated.spring(opened, { toValue: 1, speed: 5, bounciness: 10, useNativeDriver: Platform.OS !== 'web' });
    animation.start();
    return () => animation.stop();
  }, [opened, still]);
  const ayahs = useMemo(() => new Map(byAyah(words).map((a) => [a.ayah, a.words.map((x) => x.word)])), [words]);
  const actions = <View style={{ gap: 8 }}>
    <Button size="lg" variant={summary.total && !saved ? 'outline' : 'default'} icon="mic" palette={p} block onPress={onAgain}>{t('hearing.result.again')}</Button>
    <Button size="lg" variant="ghost" palette={p} block onPress={onOther}>{t('hearing.result.other')}</Button>
  </View>;
  const notice = problem && <Alert palette={p}>{t(`hearing.problems.${problem}`)}</Alert>;
  if (!summary.total) return <ScrollView contentContainerStyle={page.content}>{notice}<Empty icon="mic" palette={p} title={t('hearing.result.nothing')} description={t('hearing.result.nothingDetail')} />{actions}</ScrollView>;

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
  return <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={page.content}>
    {notice}
    <ArchPanel palette={p} tone={clean ? p.success : undefined} contentStyle={{ alignItems: 'center', gap: 6 }}>
      <Animated.View style={{ transform: [{ scale: opened.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }, { rotate: opened.interpolate({ inputRange: [0, 1], outputRange: ['-50deg', '0deg'] }) }] }}>
        <SessionFlower states={summary.ayahs.map((a) => a.state)} size={156} palette={p} complete={summary.done} />
      </Animated.View>
      <Text accessibilityRole="header" style={{ color: p.foreground, fontSize: 24, lineHeight: 40, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{clean ? t('hearing.result.clean') : summary.done ? t('hearing.result.title') : t('hearing.result.partial')}</Text>
      <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 22, textAlign: 'center' }}>{clean ? t('hearing.result.cleanDetail') : summary.done ? t('hearing.result.titleDetail') : t('hearing.result.reached', { at: whole, count: summary.ayahs.length })}</Text>
      <Text style={{ color: p.mutedForeground, fontSize: 12, lineHeight: 19, textAlign: 'center' }}>{t('hearing.result.flower')}</Text>
    </ArchPanel>
    <View style={s.figures}>
      {([[t('hearing.result.percent', { value: Math.floor(100 * summary.first / summary.total) }), t('hearing.result.first')], [t('hearing.result.words', { count: summary.streak }), t('hearing.result.streak')],
        [String(summary.spots.length), t('hearing.result.stops')], [formatClock(ms), t('hearing.result.time')]] as const).map(([value, label]) => <View key={label} accessible style={[s.figure, { backgroundColor: p.card, borderColor: p.border }]}>
        <Text style={{ color: p.foreground, fontSize: 20, lineHeight: 32, fontWeight: '700' }}>{value}</Text>
        <Text style={{ color: p.mutedForeground, fontSize: 12, lineHeight: 19, textAlign: 'center' }}>{label}</Text>
      </View>)}
    </View>
    {summary.spots.length > 0 && <Section title={t('hearing.result.stops')} palette={p}>
      {summary.spots.map((spot) => {
        const off = !!dismissed[spot.id];
        return <View key={spot.id} style={[s.spot, { backgroundColor: p.card, borderColor: p.border, opacity: off ? 0.6 : 1 }]}>
          <Pressable accessibilityRole="link" accessibilityHint={t('hearing.result.openInMushaf')} onPress={() => open(index, spot.ayah)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={{ flex: 1, color: p.mutedForeground, fontSize: 13 }}>{placeLabel(index, spot.ayah)}</Text>
            <ReaderIcon name="chevron" color={p.mutedForeground} size={15} />
          </Pressable>
          {text(spot.ayah, spot)}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: spot.kind === 'hint' ? p.warning : p.destructive, fontSize: 13, lineHeight: 21, fontWeight: '600' }}>{told(spot)}</Text>
              {!!outcome(spot) && <Text style={{ color: spot.fixed ? p.success : p.mutedForeground, fontSize: 12, lineHeight: 19 }}>{outcome(spot)}</Text>}
            </View>
            {!saved && spot.kind !== 'hint' && <Button size="sm" variant={off ? 'secondary' : 'outline'} selected={off} palette={p} onPress={() => setDismissed({ ...dismissed, [spot.id]: !off })}>{off ? t('hearing.result.dismissed') : t('hearing.result.dismiss')}</Button>}
          </View>
        </View>;
      })}
    </Section>}
    {summary.unclear.length > 0 && <Section title={t('hearing.result.unclearTitle')} palette={p}>
      <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 21 }}>{t('hearing.result.unclearDetail')}</Text>
      {summary.unclear.slice(0, 12).map((ayah) => <Pressable key={ayah} accessibilityRole="link" accessibilityLabel={placeLabel(index, ayah)} accessibilityHint={t('hearing.result.openInMushaf')} onPress={() => open(index, ayah)} style={[s.spot, { backgroundColor: p.card, borderColor: p.border }]}>
        <Text style={{ color: p.mutedForeground, fontSize: 13 }}>{placeLabel(index, ayah)}</Text>{text(ayah)}
      </Pressable>)}
    </Section>}
    {saved ? <Text accessibilityLiveRegion="polite" style={{ color: p.success, fontSize: 14, fontWeight: '600', textAlign: 'center' }}>{t('hearing.result.saved')}</Text>
      : grades.length > 0 && <View style={{ gap: 8 }}>
        <Button size="lg" icon="flower" palette={p} block onPress={() => { record(riwayah, grades); setSaved(true); }}>{t('hearing.result.save')}</Button>
        <Text style={{ color: p.mutedForeground, fontSize: 12, lineHeight: 19, textAlign: 'center' }}>{t('hearing.result.saveDetail')}</Text>
      </View>}
    {actions}
  </ScrollView>;
}

const s = StyleSheet.create({
  ayah: { fontSize: 22, lineHeight: 46, textAlign: 'center', writingDirection: 'rtl' },
  figures: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  figure: { flexGrow: 1, flexBasis: '46%', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 8, borderRadius: readerShape.card, borderWidth: 1 },
  spot: { borderWidth: 1, borderRadius: readerShape.card, padding: 14, gap: 8 },
});
