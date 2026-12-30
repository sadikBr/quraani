import { Fragment, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { ArabicText as Text } from '@/components/arabic-text';
import { SurahName } from '@/features/quran-reader/components/ui/surah-name';
import { ReaderIcon, type ReaderIconName } from '@/features/quran-reader/components/ui/reader-icon';
import type { PlanIndex } from '@/features/plans/engine';
import { surahNameWidth } from '@/features/quran-reader/utils/reader-typography';
import { formatList, t } from '@/i18n';
import { validPortion, type Portion, type QuranShape } from './model';
import { portionDetail, portionLabel } from './shared';

/** The lawh as it was made: its size, the shadow round it, its three pictures' heights, and where its washed face begins and ends. */
const LAWH = { width: 390, shadow: 12, top: 110, foot: 52, face: { top: 56, side: 14, foot: 26 } } as const;
const wood = { top: require('@/assets/gilding/lawh-top.webp'), mid: require('@/assets/gilding/lawh-mid.webp'), foot: require('@/assets/gilding/lawh-foot.webp') };
/** What is written on it with: brown ink, the same thinned, and red for its headings. */
const LAWH_INK = '#37220F', LAWH_THIN = '#66502F', LAWH_RED = '#8C2A12';

/** A lawh: a board of walnut washed with clay, as long as what is written on it (`children`). */
function Lawh({ children }: { children: ReactNode }) {
  const [width, setWidth] = useState(0), k = width / LAWH.width, { shadow, top, foot, face } = LAWH, out = Math.round(shadow * k);
  return <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ width: '100%', maxWidth: 480, alignSelf: 'center', minHeight: (top + foot - shadow * 2) * k }}>
    {width > 0 && <View pointerEvents="none" aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', left: -out, right: -out, top: -out, bottom: -out }}>
      {/* The same colours flat behind the pictures, for a line finer than a point where two of them meet. */}
      <View style={{ position: 'absolute', left: out + 8 * k + 1, right: out + 8 * k + 1, top: Math.round(top * k) - 8, bottom: Math.round(foot * k) - 8, backgroundColor: '#3F2A15' }}><View style={{ flex: 1, marginHorizontal: face.side * k, backgroundColor: '#EADFC3' }} /></View>
      <Image source={wood.mid} contentFit="fill" cachePolicy="memory" style={{ position: 'absolute', left: 0, right: 0, top: Math.round(top * k), bottom: Math.round(foot * k) }} />
      <Image source={wood.top} contentFit="fill" cachePolicy="memory" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: Math.round(top * k) }} />
      <Image source={wood.foot} contentFit="fill" cachePolicy="memory" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: Math.round(foot * k) }} />
    </View>}
    <View style={{ paddingTop: face.top * k + 8, paddingBottom: face.foot * k + 10, paddingHorizontal: face.side * k + 8 }}>{children}</View>
  </View>;
}

/** A line written on a participant's lawh: what it is, the portion (or what stands for none), and the ways to change it. */
interface LawhLine { title: string; portion: Portion | undefined; emptyText: string; onChange?: () => void; onClear?: () => void }

/**
 * A participant's lawh, as in the kuttab: what they are given written on it (the new portion, then
 * the revision), side by side where it is wide enough, one under the other where it is not. Each says
 * what it is; then its surah's name in calligraphy, its ayahs, and its size; or, with none, the words
 * for none. The way to change it (or give one) is under it.
 */
export function LawhBoard({ lines, index, shape }: { lines: LawhLine[]; index: PlanIndex; shape: QuranShape }) {
  const [width, setWidth] = useState(0);
  const split = lines.length > 1 && (width - RULE) / lines.length >= 126, column = split ? (width - RULE * (lines.length - 1)) / lines.length : width;
  return <Lawh>
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ flexDirection: split ? 'row' : 'column', minHeight: 40 }}>
      {width > 0 && lines.map((line, i) => <Fragment key={line.title}>
        {i > 0 && <View style={split ? s.down : s.across} />}
        <Column line={line} index={index} shape={shape} width={column} large={lines.length === 1} />
      </Fragment>)}
    </View>
  </Lawh>;
}
const RULE = 17;

function Column({ line, index, shape, width, large }: { line: LawhLine; index: PlanIndex; shape: QuranShape; width: number; large: boolean }) {
  const valid = validPortion(shape, line.portion);
  return <View style={{ width, alignItems: 'center' }}>
    <Text style={{ color: LAWH_RED, fontSize: 15, lineHeight: 24, fontWeight: '700' }}>{line.title}</Text>
    <View accessible accessibilityLabel={formatList([line.title, ...(valid ? [portionLabel(index, shape, line.portion!), portionDetail(index, shape, line.portion!)] : [line.emptyText])])} style={s.words}>
      {valid ? <>
        <Figure portion={line.portion!} index={index} shape={shape} width={width} large={large} />
        <Text style={{ color: LAWH_THIN, fontSize: 13.5, lineHeight: 20, textAlign: 'center' }}>{portionDetail(index, shape, line.portion!)}</Text>
      </> : <Text style={{ maxWidth: 260, color: LAWH_THIN, fontSize: 15.5, lineHeight: 25, textAlign: 'center' }}>{line.emptyText}</Text>}
    </View>
    {(line.onChange || (valid && line.onClear)) && <View style={s.actions}>
      {line.onChange && <Ink icon={valid ? 'pencil' : 'plus'} label={t(valid ? 'halaqat.portion.changeLabel' : 'halaqat.portion.chooseLabel', { title: line.title })} onPress={line.onChange}>{t(valid ? 'halaqat.portion.change' : 'halaqat.portion.choose')}</Ink>}
      {valid && line.onClear && <Ink icon="close" label={t('halaqat.portion.clearLabel', { title: line.title })} onPress={line.onClear} />}
    </View>}
  </View>;
}
/** Something to press on the lawh, in its red. */
function Ink({ icon, label, children, onPress }: { icon: ReaderIconName; label: string; children?: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={6} style={({ pressed }) => [s.ink, { opacity: pressed ? 0.55 : 1 }]}>
    <ReaderIcon name={icon} color={LAWH_RED} size={15} />{!!children && <Text style={{ color: LAWH_RED, fontSize: 15, lineHeight: 23, fontWeight: '600' }}>{children}</Text>}
  </Pressable>;
}

/** A portion as the mushaf names it: its surah in calligraphy and its ayahs under it; across surahs, each surah's name, «إلى» between them. */
function Figure({ portion: { from, to }, index, shape, width, large }: { portion: Portion; index: PlanIndex; shape: QuranShape; width: number; large: boolean }) {
  const wholeFrom = from.ayah === 1, wholeTo = to.ayah === shape.counts[to.surah - 1], most = large ? 42 : 34;
  const name = (surah: number) => <SurahName number={surah} name={index.surahNames[surah] ?? ''} size={Math.min(most, Math.floor(most * (width - 8) / surahNameWidth(surah, most)))} color={LAWH_INK} align="center" />;
  const ayahs = (text: string) => <Text style={{ color: LAWH_INK, fontSize: 17, lineHeight: 27, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{text}</Text>;
  if (from.surah === to.surah) return <>
    {name(from.surah)}
    {ayahs(wholeFrom && wholeTo ? t('halaqat.portion.figure.whole') : from.ayah === to.ayah ? t('halaqat.portion.figure.ayah', { ayah: from.ayah }) : t('halaqat.portion.figure.ayahs', { from: from.ayah, to: to.ayah }))}
  </>;
  return <>
    {name(from.surah)}
    {!wholeFrom && ayahs(t('halaqat.portion.figure.fromAyah', { ayah: from.ayah }))}
    <Text style={{ color: LAWH_THIN, fontSize: 14, lineHeight: 20 }}>{t('halaqat.portion.figure.to')}</Text>
    {name(to.surah)}
    {!wholeTo && ayahs(t('halaqat.portion.figure.toAyah', { ayah: to.ayah }))}
  </>;
}

const s = StyleSheet.create({
  words: { flexGrow: 1, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', paddingVertical: 2 },
  actions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16, marginTop: 4 },
  ink: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36 },
  down: { width: 1, marginHorizontal: (RULE - 1) / 2, marginVertical: 8, backgroundColor: '#8C6B3C66' },
  across: { height: 1, marginVertical: 12, marginHorizontal: 30, backgroundColor: '#8C6B3C66' },
});
