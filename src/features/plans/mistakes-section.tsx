import { View } from 'react-native';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { Row, RowGroup, Section } from '@/components/craft/page';
import { Button } from '@/components/ui';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { t } from '@/i18n';
import type { PlanIndex } from './engine';
import type { DayMistake } from './mistakes';
import { shortDate } from './presentation';
import type { RevisionPlan } from './types';

/**
 * The places missed before that return today: each opens in the mushaf, and is marked once
 * revised (a second touch takes the mark back).
 */
export function MistakesSection({ plan, index, places, busy, onMark }: { plan: RevisionPlan; index: PlanIndex; places: DayMistake[]; busy: boolean; onMark: (place: DayMistake, revised: boolean) => void }) {
  const { palette: p, update } = useReadingPreferences();
  const left = places.filter((x) => !x.revised).length;
  return <Section title={t('revision.mistakes.title')} detail={left ? t('revision.mistakes.count', { count: left }) : t('revision.mistakes.done')} palette={p}>
    <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 21, marginTop: -6 }}>{t('revision.mistakes.detail')}</Text>
    <RowGroup palette={p}>
      {places.map((place) => {
        const { surahNumber, ayahNumber } = index.ayahs[place.ordinal];
        const title = t('revision.mistakes.place', { surah: index.surahNames[surahNumber], ayah: ayahNumber });
        return <Row key={place.key} palette={p} icon={place.revised ? 'done' : place.kind === 'wrong' ? 'wrong' : 'hint'} title={title}
          detail={t(`revision.mistakes.${place.source}.${place.kind}`, { date: shortDate(place.date) })} hint={t('revision.mistakes.open')} chevron={false}
          onPress={() => { update({ riwayah: plan.riwayah }); router.push({ pathname: '/', params: { surah: String(surahNumber), ayah: String(ayahNumber) } }); }}
          trailing={<View><Button size="sm" variant={place.revised ? 'ghost' : 'outline'} icon={place.revised ? 'undo' : 'check'} palette={p} disabled={busy}
            label={place.revised ? t('revision.mistakes.undoLabel', { place: title }) : t('revision.mistakes.markLabel', { place: title })}
            onPress={() => onMark(place, !place.revised)}>{place.revised ? t('revision.mistakes.undo') : t('revision.mistakes.mark')}</Button></View>} />;
      })}
    </RowGroup>
  </Section>;
}
