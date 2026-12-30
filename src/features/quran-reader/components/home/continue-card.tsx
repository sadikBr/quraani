import { t } from '@/i18n';
import { useQuranFont } from '../../hooks/use-quran-font';
import { useReadingPreferences } from '../../state/reading-preferences-provider';
import { MushafCover } from './gilded-home';
import type { CoverPlace } from './use-cover-place';

/** The mushaf at one's place in it (`useCoverPlace`), and what today asks of the goal it is in: the surah in calligraphy, its page and ayah, and the way back to it. */
export function ContinueCard({ cover }: { cover: CoverPlace }) {
  const { palette: p } = useReadingPreferences();
  const { loaded: calligraphy } = useQuranFont();
  const { place, known, name, gilded, goal, open } = cover;
  const action = place || !known ? t('home.reading.continue') : t('home.reading.begin');
  return <MushafCover place={place} known={known} name={name} calligraphy={calligraphy} gilded={gilded} goal={goal} action={action} onOpen={open} palette={p} />;
}

