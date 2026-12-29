import { Pressable, StyleSheet, View, Text as Glyph, useWindowDimensions, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { useFonts } from 'expo-font';
import { ArabicText as Text } from '@/components/arabic-text';
import { ArchTile, artColors, Emblem, type EmblemName, type Motif } from '@/components/craft/art';
import { Section, PageBar } from '@/components/craft/page';
import { readerLayout } from '../quran-reader/design';
import { useReadingPreferences } from '../quran-reader/state/reading-preferences-provider';
import { calligraphyStyle, surahNameGlyph } from '../quran-reader/utils/reader-typography';
import { ReaderIcon } from '../quran-reader/components/ui/reader-chrome';
import { PlanScreen } from './components';
import { usePlans } from './provider';
import { useGoalBack } from './use-goal-back';
import { currentGoal, currentMemorizationGoal, currentRevisionGoal } from './goal-limit';
import { RECURRING_PRESETS } from './recurring';
import { goalEmblems, goalMotifs, type GoalKind } from './goal-card';
import { SURAH_NAME_FONT_FAMILY } from '../quran-reader/config';
import { t } from '@/i18n';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Rosette } from '@/components/gilding/pieces';
import { gild } from '../quran-reader/gilding';
import { GildedGoal } from './gilded-goal';
import { Chip } from '@/components/ui';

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
    const open = (id: string) => router.push({ pathname: '/plans/[id]', params: { id } }), create = (type: string, preset?: string) => router.push({ pathname: '/plans/new', params: { type, ...(preset ? { preset } : {}) } });
    const book = (kind: GoalKind, name: string, detail: string, label: string, onPress: () => void, disabled = false) => <GildedGoal key={kind} name={name} kind={kind} detail={detail} label={label} hint={detail} done={false} muted={disabled} disabled={disabled} onPress={onPress} palette={p}
      progress={{ share: 1, label: '' }} middle={<Rosette value={1} size={52} palette={p} base={gild(p).leather.base} />} />;
    return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
      <PageBar title={t('goals.newGoal')} palette={p} back={{ label: t('plans.back'), onPress: back }} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: 4, paddingBottom: 28 }}>
        {/* One of the two at a time: the one under way leads into it, the other waits for it to end. */}
        {(['khatma', 'wird'] as const).map((type) => existing?.goal.type === type ? book(type, t(`goals.types.${type}`), t('plans.chooser.continueGoal', { name: existing.name }), t('plans.chooser.reading.viewExisting', { name: existing.name }), () => open(existing.id))
          : book(type, t(`goals.types.${type}`), existing ? t('plans.creation.goalType.later') : type === 'khatma' ? t('plans.chooser.reading.khatmaDetail') : t('plans.chooser.reading.wirdDetail'), t('plans.chooser.reading.create', { goal: t(`goals.types.${type}`) }), () => create(type), !!existing))}
        {book('memorization', t('memorization.kind'), memorization ? t('plans.chooser.continueGoal', { name: memorization.name }) : t('plans.chooser.memorization.detail'), memorization ? t('plans.chooser.memorization.continueLabel') : t('plans.chooser.memorization.createLabel'), () => memorization ? open(memorization.id) : create('memorization'))}
        {book('revision', t('revision.title'), revision ? t('plans.chooser.continueGoal', { name: revision.name }) : t('plans.chooser.revision.detail'), revision ? t('plans.chooser.revision.continueLabel') : t('plans.chooser.revision.createLabel'), () => revision ? open(revision.id) : create('revision'))}
        {book('recurring', t('goals.types.recurring'), t('plans.chooser.recurring.booksDetail'), t('plans.chooser.recurring.customLabel'), () => create('recurring'))}
        <View style={s.presets}>{presets.map(([key, preset]) => <Chip key={key} palette={p} selected={false} label={preset.name} onPress={() => create('recurring', key)} />)}</View>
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
  presets: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, paddingHorizontal: 16 },
  pair: { flexDirection: 'row', gap: 12 },
  figure: { position: 'absolute', left: 0, right: 0, alignItems: 'center', justifyContent: 'center' },
  body: { paddingHorizontal: 14, paddingBottom: 16 },
});
