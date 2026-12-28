import type { ReactNode } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Pressable, ScrollView, StyleSheet, View, Text as Glyph, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { useFonts } from 'expo-font';
import { ArabicText as Text } from '@/components/arabic-text';
import { ArchTile, artColors, Emblem, type EmblemName, type Motif } from '@/components/craft/art';
import { PageBar, Section } from '@/components/craft/page';
import { LeatherPanel } from '@/components/gilding/boards';
import { groundPalette } from '@/components/gilding/context';
import { LeatherRow } from '@/components/gilding/leather';
import { Stamp } from '@/components/gilding/pieces';
import { gild } from '../quran-reader/gilding';
import { readerLayout } from '../quran-reader/design';
import { useReadingPreferences } from '../quran-reader/state/reading-preferences-provider';
import { calligraphyStyle, surahNameGlyph } from '../quran-reader/utils/reader-typography';
import { ReaderIcon } from '../quran-reader/components/ui/reader-chrome';
import { PlanScreen } from './components';
import { usePlans } from './provider';
import { useGoalBack } from './use-goal-back';
import { currentGoal, currentMemorizationGoal, currentRevisionGoal } from './goal-limit';
import { RECURRING_PRESETS } from './recurring';
import { goalEmblems, goalMotifs } from './goal-card';
import { SURAH_NAME_FONT_FAMILY } from '../quran-reader/config';
import { t } from '@/i18n';

/** What an arch of the chooser holds: a goal's mark on a medallion, a surah's name in calligraphy in its frame, or the frame left for one to choose. */
type Figure = { emblem: EmblemName } | { surah: number; name: string } | 'other';

/**
 * Choosing a new goal: each kind is a door, an arch drawn with its own pattern. The surahs one
 * returns to come first (al-Kahf on Fridays under arches as of a cave, al-Mulk each night under
 * the crescent, each name in calligraphy in its frame) and a reading of one's own choosing; then
 * memorizing and revising; then reading the whole mushaf, a khatma or a daily wird.
 */
export function GoalChooser() {
  const { palette: p, preferences } = useReadingPreferences();
  const { plans } = usePlans();
  const back = useGoalBack();
  const { width } = useWindowDimensions();
  const [calligraphyReady] = useFonts({ [SURAH_NAME_FONT_FAMILY]: require('@/assets/fonts/surah_name.ttf') });
  const existing = currentGoal(plans);
  const memorization = currentMemorizationGoal(plans);
  const revision = currentRevisionGoal(plans, preferences.riwayah);
  const tile = Math.min(210, Math.floor((Math.min(width, readerLayout.maxWidth) - 32 - 12) / 2));
  // The surahs to return to stand three in a row, all the one size.
  const third = Math.min(150, Math.floor((Math.min(width, readerLayout.maxWidth) - 32 - 16) / 3));
  const presets = Object.entries(RECURRING_PRESETS) as [keyof typeof RECURRING_PRESETS, typeof RECURRING_PRESETS[keyof typeof RECURRING_PRESETS]][];
  if (p.gilding) {
    const surahMark = (surah: number, name: string) => <View style={{ width: 104, alignItems: 'center' }}>{calligraphyReady ? <Glyph style={[calligraphyStyle(38), { color: gild(p).foil, textAlign: 'center' }]}>{surahNameGlyph(surah)}</Glyph> : <Text style={{ color: gild(p).foil, fontSize: 17, fontWeight: '600' }}>{name}</Text>}</View>;
    const ring = (inside: ReactNode, size = 74) => <Stamp name="ring" on size={size} palette={groundPalette(p, 'leather')} base={gild(p).leather.base}>{inside}</Stamp>;
    const mark = (name: EmblemName) => ring(<Emblem name={name} size={27} color={gild(p).foil} />);
    const toGoal = (id: string) => router.push({ pathname: '/plans/[id]', params: { id } });
    return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
      <PageBar flush title={t('goals.newGoal')} back={{ label: t('common.back'), onPress: back }} palette={p} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1 }}>
        <LeatherPanel palette={p} flush fill style={{ paddingTop: 12, paddingBottom: 28, gap: 18 }}>
          <Kinds title={t('plans.chooser.recurring.title')}>
            {presets.map(([key, preset]) => <LeatherRow key={key} mark={surahMark(preset.surahs[0], t(`plans.chooser.presets.${key}.surah`))} title={t(`plans.chooser.presets.${key}.when`)} detail={t('plans.chooser.presets.review')}
              label={preset.name} onPress={() => router.push({ pathname: '/plans/new', params: { type: 'recurring', preset: key } })} />)}
            <LeatherRow mark={<View style={{ width: 104, alignItems: 'center' }}>{ring(<ReaderIcon name="plus" color={gild(p).foil} size={22} />, 62)}</View>} title={t('plans.chooser.recurring.customTitle')} detail={t('plans.chooser.recurring.customDetail')}
              label={t('plans.chooser.recurring.customLabel')} onPress={() => router.push({ pathname: '/plans/new', params: { type: 'recurring' } })} />
          </Kinds>
          <Kinds title={t('plans.chooser.memory')}>
            <LeatherRow mark={mark(goalEmblems.memorization)} title={t('plans.chooser.memorization.title')} detail={memorization ? t('plans.chooser.continueGoal', { name: memorization.name }) : t('plans.chooser.memorization.detail')}
              label={memorization ? t('plans.chooser.memorization.continueLabel') : t('plans.chooser.memorization.createLabel')} onPress={() => memorization ? toGoal(memorization.id) : router.push({ pathname: '/plans/new', params: { type: 'memorization' } })} />
            <LeatherRow mark={mark(goalEmblems.revision)} title={t('plans.chooser.revision.title')} detail={revision ? t('plans.chooser.continueGoal', { name: revision.name }) : t('plans.chooser.revision.detail')}
              label={revision ? t('plans.chooser.revision.continueLabel') : t('plans.chooser.revision.createLabel')} onPress={() => revision ? toGoal(revision.id) : router.push({ pathname: '/plans/new', params: { type: 'revision' } })} />
          </Kinds>
          <Kinds title={t('plans.chooser.reading.title')}>
            {/* One reading of the whole mushaf at a time: while there is one, the way to it. */}
            {existing ? <LeatherRow mark={mark(goalEmblems[existing.goal.type])} title={existing.name} detail={t('plans.chooser.reading.underWay')} label={t('plans.chooser.reading.viewExisting', { name: existing.name })} onPress={() => toGoal(existing.id)} />
              : (['khatma', 'wird'] as const).map(type => <LeatherRow key={type} mark={mark(goalEmblems[type])} title={t(`goals.types.${type}`)} detail={type === 'khatma' ? t('plans.chooser.reading.khatmaDetail') : t('plans.chooser.reading.wirdDetail')}
                label={t('plans.chooser.reading.create', { goal: t(`goals.types.${type}`) })} onPress={() => router.push({ pathname: '/plans/new', params: { type } })} />)}
          </Kinds>
        </LeatherPanel>
      </ScrollView>
    </SafeAreaView>;
  }
  return <PlanScreen title={t('goals.newGoal')} subtitle={t('plans.chooser.subtitle')} onBack={back}>
    <Section title={t('plans.chooser.recurring.title')} palette={p}>
      <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 21, marginTop: -6 }}>{t('plans.chooser.recurring.description')}</Text>
      <View style={[s.pair, { gap: 8 }]}>
        {presets.map(([key, preset]) => <ChoiceArch key={key} width={third} motif={key === 'mulk' ? 'crescent' : 'arches'} calligraphy={calligraphyReady}
          figure={{ surah: preset.surahs[0], name: t(`plans.chooser.presets.${key}.surah`) }} title={t(`plans.chooser.presets.${key}.when`)} detail={t('plans.chooser.presets.review')}
          label={preset.name} onPress={() => router.push({ pathname: '/plans/new', params: { type: 'recurring', preset: key } })} />)}
        <ChoiceArch width={third} motif={goalMotifs.recurring} figure="other" title={t('plans.chooser.recurring.customTitle')} detail={t('plans.chooser.recurring.customDetail')}
          label={t('plans.chooser.recurring.customLabel')} onPress={() => router.push({ pathname: '/plans/new', params: { type: 'recurring' } })} />
      </View>
    </Section>
    <Section title={t('plans.chooser.memory')} palette={p}>
      <View style={s.pair}>
        <ChoiceArch width={tile} motif={goalMotifs.memorization} figure={{ emblem: goalEmblems.memorization }} title={t('plans.chooser.memorization.title')}
          detail={memorization ? t('plans.chooser.continueGoal', { name: memorization.name }) : t('plans.chooser.memorization.detail')}
          label={memorization ? t('plans.chooser.memorization.continueLabel') : t('plans.chooser.memorization.createLabel')}
          onPress={() => memorization ? router.push({ pathname: '/plans/[id]', params: { id: memorization.id } }) : router.push({ pathname: '/plans/new', params: { type: 'memorization' } })} />
        <ChoiceArch width={tile} motif={goalMotifs.revision} figure={{ emblem: goalEmblems.revision }} title={t('plans.chooser.revision.title')}
          detail={revision ? t('plans.chooser.continueGoal', { name: revision.name }) : t('plans.chooser.revision.detail')}
          label={revision ? t('plans.chooser.revision.continueLabel') : t('plans.chooser.revision.createLabel')}
          onPress={() => revision ? router.push({ pathname: '/plans/[id]', params: { id: revision.id } }) : router.push({ pathname: '/plans/new', params: { type: 'revision' } })} />
      </View>
    </Section>
    <Section title={t('plans.chooser.reading.title')} palette={p}>
      <View style={s.pair}>
        {(['khatma', 'wird'] as const).map(type => <ChoiceArch key={type} width={tile} motif={goalMotifs[type]} figure={{ emblem: goalEmblems[type] }} title={t(`goals.types.${type}`)}
          detail={type === 'khatma' ? t('plans.chooser.reading.khatmaDetail') : t('plans.chooser.reading.wirdDetail')} disabled={!!existing}
          label={t('plans.chooser.reading.create', { goal: t(`goals.types.${type}`) })} onPress={() => router.push({ pathname: '/plans/new', params: { type } })} />)}
      </View>
      {existing ? <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/plans/[id]', params: { id: existing.id } })} style={({ pressed }) => ({ minHeight: 44, justifyContent: 'center', gap: 3, opacity: pressed ? 0.6 : 1 })}>
        <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 21 }}>{t('plans.chooser.reading.existing')}</Text><Text style={{ color: p.primary, fontSize: 14, fontWeight: '600' }}>{t('plans.chooser.reading.viewExisting', { name: existing.name })}</Text>
      </Pressable> : <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 21 }}>{t('plans.chooser.reading.hint')}</Text>}
    </Section>
  </PlanScreen>;
}

/** The goals of one kind on the leather, under their name. */
function Kinds({ title, children }: { title: string; children: ReactNode }) {
  const { palette: p } = useReadingPreferences();
  return <View>
    <Text accessibilityRole="header" style={{ color: p.ornament, fontSize: 21, lineHeight: 34, fontFamily: 'ReaderNaskhBold', textAlign: 'center', marginBottom: 4 }}>{title}</Text>
    {children}
  </View>;
}

/** A kind of goal as an arched door: its pattern, its figure in the arch, then its name and a line. */
function ChoiceArch({ width, motif, figure, title, detail, label, disabled = false, calligraphy = false, onPress }: {
  width: number; motif: Motif; figure: Figure; title: string; detail: string; label: string; disabled?: boolean; calligraphy?: boolean; onPress: () => void;
}) {
  const { palette: p } = useReadingPreferences();
  const small = width < 140, height = small ? Math.max(166, Math.round(width * 1.52)) : Math.round(width * 1.24), rise = Math.round(width * 0.5);
  const colors = artColors(p);
  const focus = Math.round(rise * 0.74 + 8), medallion = Math.round(width * 0.19);
  const surah = figure === 'other' || 'surah' in figure;
  const frame = { width: Math.round(width * (small ? 0.88 : 0.8)), height: small ? 34 : 46 };
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityHint={detail} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [{ width, height, opacity: disabled ? 0.5 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] }]}>
    <ArchTile w={width} h={height} rise={rise} motif={motif} palette={p} focus={focus} medallion={surah ? undefined : medallion} cartouche={surah ? frame : undefined} />
    <View style={[s.figure, { top: focus - (surah ? frame.height / 2 : medallion), height: surah ? frame.height : medallion * 2 }]} aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {figure === 'other' ? <ReaderIcon name="plus" color={colors.gold} size={20} /> : 'surah' in figure
        ? calligraphy ? <Glyph style={[calligraphyStyle(Math.round(Math.min(frame.height * 0.78, frame.width * 0.26))), { color: colors.gold, textAlign: 'center' }]}>{surahNameGlyph(figure.surah)}</Glyph>
          : <Text style={{ color: colors.gold, fontSize: 17, fontWeight: '600', textAlign: 'center' }}>{figure.name}</Text>
        : <Emblem name={figure.emblem} size={Math.round(medallion * 1.05)} color={colors.gold} />}
    </View>
    <View style={[StyleSheet.absoluteFill, s.body, small && { paddingHorizontal: 10, paddingBottom: 12 }, p.gilding && { paddingHorizontal: 13, paddingBottom: 17 }]}>
      <View style={{ flex: 1, justifyContent: 'flex-end', gap: 2 }}>
        <Text numberOfLines={1} style={{ color: colors.ink, fontSize: small ? 17 : 19, lineHeight: small ? 28 : 32, fontFamily: 'ReaderNaskhBold', textAlign: p.gilding ? 'center' : undefined }}>{title}</Text>
        <Text numberOfLines={2} style={{ color: colors.soft, fontSize: 12, lineHeight: 18, textAlign: p.gilding ? 'center' : undefined }}>{detail}</Text>
      </View>
    </View>
  </Pressable>;
}

const s = StyleSheet.create({
  pair: { flexDirection: 'row', gap: 12 },
  figure: { position: 'absolute', left: 0, right: 0, alignItems: 'center', justifyContent: 'center' },
  body: { paddingHorizontal: 14, paddingBottom: 16 },
});
