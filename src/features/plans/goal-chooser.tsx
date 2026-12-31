import { ScrollView } from 'react-native';
import { router } from 'expo-router';
import { PageBar } from '@/components/craft/page';
import { useReadingPreferences } from '../quran-reader/state/reading-preferences-provider';
import { usePlans } from './provider';
import { useGoalBack } from './use-goal-back';
import { currentGoal, currentMemorizationGoal, currentRevisionGoal } from './goal-limit';
import { t } from '@/i18n';
import { begun } from '@/features/tajweed/progress';
import { useTajweed } from '@/features/tajweed/provider';
import type { BindingKind } from '@/components/gilding/pieces';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GildedGoal } from './gilded-goal';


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
  const { state: tajweed } = useTajweed();
  const existing = currentGoal(plans);
  const memorization = currentMemorizationGoal(plans);
  const revision = currentRevisionGoal(plans, preferences.riwayah);
  // The surahs to return to stand three in a row, all the one size.
  const open = (id: string) => router.push({ pathname: '/plans/[id]', params: { id } }), create = (type: string) => router.push({ pathname: '/plans/new', params: { type } });
  const book = (kind: BindingKind, name: string, detail: string, label: string, onPress: () => void, disabled = false) => <GildedGoal key={kind} name={name} kind={kind} detail={detail} label={label} hint={detail} done={false} muted={disabled} disabled={disabled} onPress={onPress} palette={p}
    progress={{ share: 1, label: '' }} />;
  return <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar flush title={t('goals.newGoal')} palette={p} back={{ label: t('plans.back'), onPress: back }} />
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: 4, paddingBottom: 28 }}>
      {/* One of the two at a time: the one under way leads into it, the other waits for it to end. */}
      {(['khatma', 'wird'] as const).map((type) => existing?.goal.type === type ? book(type, t(`goals.types.${type}`), t('plans.chooser.continueGoal', { name: existing.name }), t('plans.chooser.reading.viewExisting', { name: existing.name }), () => open(existing.id))
        : book(type, t(`goals.types.${type}`), existing ? t('plans.creation.goalType.later') : type === 'khatma' ? t('plans.chooser.reading.khatmaDetail') : t('plans.chooser.reading.wirdDetail'), t('plans.chooser.reading.create', { goal: t(`goals.types.${type}`) }), () => create(type), !!existing))}
      {book('memorization', t('memorization.kind'), memorization ? t('plans.chooser.continueGoal', { name: memorization.name }) : t('plans.chooser.memorization.detail'), memorization ? t('plans.chooser.memorization.continueLabel') : t('plans.chooser.memorization.createLabel'), () => memorization ? open(memorization.id) : create('memorization'))}
      {book('revision', t('revision.title'), revision ? t('plans.chooser.continueGoal', { name: revision.name }) : t('plans.chooser.revision.detail'), revision ? t('plans.chooser.revision.continueLabel') : t('plans.chooser.revision.createLabel'), () => revision ? open(revision.id) : create('revision'))}
      {book('recurring', t('goals.types.recurring'), t('plans.chooser.recurring.booksDetail'), t('plans.chooser.recurring.customLabel'), () => create('recurring'))}
      {book('tajweed', t('tajweed.title'), begun(tajweed) ? t('tajweed.today.under') : t('tajweed.intro'), t('tajweed.title'), () => router.push('/tajweed'))}
    </ScrollView>
  </SafeAreaView>;
}


