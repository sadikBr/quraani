import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { ArchPanel } from '@/components/craft/panels';
import { formatList, t } from '@/i18n';
import { readerShape } from '../../design';
import { useQuranFont } from '../../hooks/use-quran-font';
import { useReaderContent } from '../../hooks/use-reader-content';
import { useReadingPlace } from '../../hooks/use-reading-place';
import { useReadingPreferences } from '../../state/reading-preferences-provider';
import { calligraphyStyle, surahNameGlyph } from '../../utils/reader-typography';
import { ReaderIcon } from '../ui/reader-chrome';
import { MushafCover } from './gilded-home';

/** The mushaf, where it was left: the surah in calligraphy, its page and ayah, and the way back to it. */
export function ContinueCard() {
  const { palette: p } = useReadingPreferences();
  const { content } = useReaderContent();
  const { loaded: calligraphy } = useQuranFont();
  const place = useReadingPlace(content?.data);
  const name = place && content?.data.quran.surahs.find((x) => x.number === place.surah)?.name;
  const where = place ? formatList([...(place.juz ? [t('home.reading.juz', { juz: place.juz })] : []), t('home.reading.page', { page: place.page }), t('home.reading.ayah', { ayah: place.ayah })]) : t('home.reading.start');
  const action = place ? t('home.reading.continue') : t('home.reading.begin');
  if (p.gilding) return <MushafCover place={place} name={name || undefined} calligraphy={calligraphy} pages={content?.data.pages.at(-1)?.number ?? 604} action={action} palette={p} />;
  // The reader is under this page, as it was left.
  return <Pressable accessibilityRole="button" accessibilityLabel={formatList([action, ...(name ? [name] : []), where])} onPress={() => router.dismissTo('/')} style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.985 : 1 }] })}>
    <ArchPanel palette={p} contentStyle={{ alignItems: 'center', gap: 6, paddingBottom: 18 }}>
      <View style={{ minHeight: 60, justifyContent: 'center' }}>
        {place && calligraphy ? <Text style={[calligraphyStyle(46), { color: p.ornament, textAlign: 'center' }]}>{surahNameGlyph(place.surah)}</Text>
          : <Text style={{ color: p.foreground, fontSize: 26, lineHeight: 44, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{name || t('common.mushaf')}</Text>}
      </View>
      <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 22, textAlign: 'center' }}>{where}</Text>
      <View style={[s.action, { backgroundColor: p.primary }]}>
        <ReaderIcon name="book" color={p.primaryForeground} size={18} />
        <Text style={{ color: p.primaryForeground, fontSize: 15, fontWeight: '600' }}>{action}</Text>
      </View>
    </ArchPanel>
  </Pressable>;
}

const s = StyleSheet.create({ action: { marginTop: 8, height: 44, paddingHorizontal: 26, borderRadius: readerShape.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 } });
