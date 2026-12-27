import { Pressable, StyleSheet, View } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { ArchPanel } from '@/components/craft/panels';
import { formatList, t } from '@/i18n';
import { readerShape } from '../../design';
import { useQuranFont } from '../../hooks/use-quran-font';
import { useReadingPreferences } from '../../state/reading-preferences-provider';
import { calligraphyStyle, surahNameGlyph } from '../../utils/reader-typography';
import { ReaderIcon } from '../ui/reader-chrome';
import { MushafCover } from './gilded-home';
import { GoalToday, GoalName, goalWords } from './goal-today';
import type { CoverPlace } from './use-cover-place';

/** The mushaf at one's place in it (`useCoverPlace`), and what today asks of the goal it is in: the surah in calligraphy, its page and ayah, and the way back to it. */
export function ContinueCard({ cover }: { cover: CoverPlace }) {
  const { palette: p } = useReadingPreferences();
  const { loaded: calligraphy } = useQuranFont();
  const { place, known, name, gilded, goal, open } = cover;
  const where = place ? formatList([...(place.juz ? [t('home.reading.juz', { juz: place.juz })] : []), t('home.reading.page', { page: place.page }), t('home.reading.ayah', { ayah: place.ayah })]) : known ? t('home.reading.start') : '';
  const action = place || !known ? t('home.reading.continue') : t('home.reading.begin');
  if (p.gilding) return <MushafCover place={place} known={known} name={name} calligraphy={calligraphy} gilded={gilded} goal={goal} action={action} onOpen={open} palette={p} />;
  return <Pressable accessibilityRole="button" accessibilityLabel={formatList([action, ...(name ? [name] : []), ...(where ? [where] : []), ...goalWords(goal)])} onPress={open} style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.985 : 1 }] })}>
    <ArchPanel palette={p} contentStyle={{ alignItems: 'center', gap: 6, paddingBottom: 18 }}>
      {goal && <GoalName goal={goal} color={p.mutedForeground} gold={p.ornament} size={15} />}
      <View style={{ minHeight: 60, justifyContent: 'center' }}>
        {place && calligraphy ? <Text style={[calligraphyStyle(46), { color: p.ornament, textAlign: 'center' }]}>{surahNameGlyph(place.surah)}</Text>
          : <Text style={{ color: p.foreground, fontSize: 26, lineHeight: 44, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{name || t('common.mushaf')}</Text>}
      </View>
      <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 22, textAlign: 'center' }}>{where}</Text>
      {/* The card closes with the way in; in the gilding design it is the cover's clasp, and today's part comes after it. */}
      {goal && <GoalToday goal={goal} palette={p} style={{ marginTop: 12, marginHorizontal: -10 }} />}
      <View style={[s.action, { backgroundColor: p.primary }]}>
        <ReaderIcon name="book" color={p.primaryForeground} size={18} />
        <Text style={{ color: p.primaryForeground, fontSize: 15, fontWeight: '600' }}>{action}</Text>
      </View>
    </ArchPanel>
  </Pressable>;
}

const s = StyleSheet.create({ action: { marginTop: 8, height: 44, paddingHorizontal: 26, borderRadius: readerShape.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 } });
