import { Pressable, StyleSheet, Text as NativeText, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { BoardTile } from '@/components/gilding/boards';
import { Figure, GOAL, GoalBoard } from '@/components/gilding/pieces';
import { hearingSupported } from '@/features/hearing/listener';
import { useGarden } from '@/features/memorization-map/use-garden';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-chrome';
import { readerLayout } from '@/features/quran-reader/design';
import { gild } from '@/features/quran-reader/gilding';
import type { Riwayah } from '@/features/quran-reader/riwayat';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { formatList, formatNumber, t } from '@/i18n';
import { BoardClasp, useBoardWidth } from './pieces';

const WAYS = [
  ...(hearingSupported ? [{ id: 'voice', to: '/hearing' }] as const : []),
  { id: 'questions', to: '/practice/questions' },
  { id: 'talqin', to: '/talqin' },
] as const;

/** The ways to work on what is memorized, side by side: reciting to the phone, answering questions, repeating after a reciter. Each a small board with its figure in gold. */
export function Ways({ palette: p }: { palette: ReaderPalette }) {
  const { width } = useWindowDimensions(), { hide, hideMuted } = gild(p);
  const gap = 10, card = Math.floor(Math.min(190, (Math.min(width, readerLayout.maxWidth) - 32 - gap * (WAYS.length - 1)) / WAYS.length));
  const figure = Math.round(Math.min(card * 0.78, 112)), height = figure + (card < 105 ? 126 : 106);
  return <View style={{ flexDirection: 'row', justifyContent: 'center', gap }}>
    {WAYS.map(({ id, to }) => <Pressable key={id} accessibilityRole="button" accessibilityLabel={formatList([t(`practice.ways.${id}`), t(`practice.ways.${id}Detail`)])} onPress={() => router.push(to)}
      style={({ pressed }) => ({ width: card, height, transform: [{ scale: pressed ? 0.97 : 1 }] })}>
      <BoardTile w={card} h={height} palette={p} />
      <View style={[StyleSheet.absoluteFill, { alignItems: 'center', paddingTop: 13, paddingHorizontal: 11 }]}>
        <Figure name={id} size={figure} />
        <Text numberOfLines={1} style={{ marginTop: 2, color: hide, fontSize: 19, lineHeight: 32, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{t(`practice.ways.${id}`)}</Text>
        <Text numberOfLines={3} style={{ color: hideMuted, fontSize: 12.5, lineHeight: 18.5, textAlign: 'center' }}>{t(`practice.ways.${id}Detail`)}</Text>
      </View>
    </Pressable>)}
  </View>;
}

/** «محفوظك», on the board the page opens with: its pages in the ring of the thirty ajza', each a rosette gilded as far as it is memorized. Its clasp goes back over what needs it, or over all of it. */
export function Memorized({ riwayah, review, busy, palette: p, onReview }: { riwayah: Riwayah; /** How many places need review. */ review: number; busy: boolean; palette: ReaderPalette; onReview: () => void }) {
  const { pages, flowers } = useGarden(riwayah);
  const width = useBoardWidth(), k = width / GOAL.width, { foil, hide } = gild(p);
  const known = pages?.filter((x) => x.memorized).length ?? 0, whole = flowers?.filter((x) => x.complete).length ?? 0;
  const juzs = flowers ? [...flowers].sort((a, b) => a.juz - b.juz).map((x) => x.complete ? 1 : x.known / x.pages.length) : [];
  const open = () => router.push('/memorization-map');
  return <View>
    <Pressable accessibilityRole="link" accessibilityLabel={formatList([t('map.gilded.title'), t('map.known', { pages: t('map.pages', { count: known }) })])} onPress={open} style={({ pressed }) => ({ alignSelf: 'center', opacity: pressed ? 0.9 : 1 })}>
      <GoalBoard kind="memorization" width={width} value={pages ? known / pages.length : 0} juzs={juzs} palette={p}>
        {pages && (known ? <>
          <Text style={{ color: hide, fontSize: 19, lineHeight: 30, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{t('map.gilded.title')}</Text>
          <NativeText accessible={false} style={{ color: foil, fontSize: 60 * k, lineHeight: 62 * k, fontFamily: 'MarkaziSemiBold', textAlign: 'center' }}>{formatNumber(known)}</NativeText>
          <Text style={{ color: hide, fontSize: 16, lineHeight: 24, textAlign: 'center' }}>{t('map.unit', { count: known })}</Text>
        </> : <Text style={{ maxWidth: 112 * k, color: hide, fontSize: 20, lineHeight: 33, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{t('map.empty')}</Text>)}
      </GoalBoard>
    </Pressable>
    {pages && <BoardClasp palette={p} disabled={busy} label={!known ? t('map.emptyAction') : review ? t('practice.review.start') : t('practice.goal.start')}
      onPress={!known ? () => router.push('/plans/new') : review ? onReview : () => router.push({ pathname: '/practice/questions', params: { riwayah, scope: 'memorized' } })} />}
    {known > 0 && <Pressable accessibilityRole="link" accessibilityHint={t('map.gilded.title')} onPress={open} hitSlop={6} style={({ pressed }) => [s.whole, { opacity: pressed ? 0.6 : 1 }]}>
      <Text style={{ color: p.ornament, fontSize: 16, lineHeight: 24, fontWeight: '600' }}>{t('map.gilded.whole', { count: whole })}</Text>
      <ReaderIcon name="chevron" color={p.ornament} size={15} />
    </Pressable>}
  </View>;
}

const s = StyleSheet.create({ whole: { flexDirection: 'row', alignItems: 'center', alignSelf: 'center', gap: 6, marginTop: 12 } });
