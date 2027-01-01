import { useState } from 'react';
import { View } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { WordButton } from '@/components/gilding/lines';
import { t } from '@/i18n';
import { placeName } from '../prayers/place';
import { LocationSheet } from '../prayers/prayer-sheets';
import { usePrayers } from '../prayers/provider';
import { useReadingPreferences } from '../quran-reader/state/reading-preferences-provider';

/** What keeps a goal that follows the prayer times from being saved, in words: no place to work them out for. */
export function usePlaceError(needed: boolean) {
  const { state } = usePrayers();
  return needed && !state.location ? t('plans.prayerPlace.needed') : '';
}
/** Under what follows the prayer times: whose times they are, or, with no place chosen, the way to choose one. */
export function PrayerPlace() {
  const { palette: p } = useReadingPreferences();
  const { state } = usePrayers();
  const [choosing, setChoosing] = useState(false);
  return <View accessibilityLiveRegion="polite" style={{ alignItems: 'center' }}>
    <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 22, textAlign: 'center' }}>{state.location ? t('plans.prayerPlace.follows', { place: placeName(state.location) }) : t('plans.prayerPlace.needed')}</Text>
    {!state.location && <WordButton icon="map-pin" palette={p} onPress={() => setChoosing(true)}>{t('plans.prayerPlace.choose')}</WordButton>}
    {choosing && <LocationSheet onClose={() => setChoosing(false)} />}
  </View>;
}
