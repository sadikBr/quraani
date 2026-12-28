import { Surface } from '@/components/craft/surface';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { ArchTile, artColors, type Motif } from '@/components/craft/art';
import { Progress } from '@/components/ui';
import { hearingSupported } from '@/features/hearing/listener';
import { ChestMark } from '@/features/memorization-map/chest-mark';
import { FlowerDrawing } from '@/features/memorization-map/flower';
import { stageOf } from '@/features/memorization-map/garden';
import { useGarden } from '@/features/memorization-map/use-garden';
import { ReaderIcon, type ReaderIconName } from '@/features/quran-reader/components/ui/reader-chrome';
import { readerLayout } from '@/features/quran-reader/design';
import type { Riwayah } from '@/features/quran-reader/riwayat';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { formatList, t } from '@/i18n';

export const WAYS = [
  ...(hearingSupported ? [{ id: 'voice', icon: 'mic', motif: 'ripple', to: '/hearing' }] as const : []),
  { id: 'questions', icon: 'practice', motif: 'khatam', to: '/practice/questions' },
  { id: 'talqin', icon: 'headphones', motif: 'arches', to: '/talqin' },
] as const satisfies readonly { id: string; icon: ReaderIconName; motif: Motif; to: string }[];

/** The ways to work on what is memorized, side by side: reciting to the phone, answering questions, repeating after a reciter. */
export function Ways({ palette: p }: { palette: ReaderPalette }) {
  const { width } = useWindowDimensions();
  const gap = 10, card = Math.floor(Math.min(190, (Math.min(width, readerLayout.maxWidth) - 32 - gap * (WAYS.length - 1)) / WAYS.length));
  const height = Math.max(178, Math.round(card * 1.3)), rise = Math.round(card * 0.5), focus = Math.round(rise * 0.74 + 8), medallion = Math.round(Math.min(card * 0.23, 34));
  const colors = artColors(p);
  return <View style={{ flexDirection: 'row', justifyContent: 'center', gap }}>
    {WAYS.map(({ id, icon, motif, to }) => <Pressable key={id} accessibilityRole="button" accessibilityLabel={formatList([t(`practice.ways.${id}`), t(`practice.ways.${id}Detail`)])} onPress={() => router.push(to)}
      style={({ pressed }) => ({ width: card, height, transform: [{ scale: pressed ? 0.97 : 1 }] })}>
      <ArchTile w={card} h={height} rise={rise} motif={motif} palette={p} focus={focus} medallion={medallion} />
      <View style={[s.figure, { top: focus - medallion, height: medallion * 2 }]}><ReaderIcon name={icon} color={colors.gold} size={Math.round(medallion * 0.95)} /></View>
      <View style={[StyleSheet.absoluteFill, s.body]}>
        <Text numberOfLines={1} style={{ color: colors.ink, fontSize: 18, lineHeight: 30, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{t(`practice.ways.${id}`)}</Text>
        <Text style={{ color: colors.soft, fontSize: 12, lineHeight: 18, minHeight: 36, textAlign: 'center' }}>{t(`practice.ways.${id}Detail`)}</Text>
      </View>
    </Pressable>)}
  </View>;
}

/** «روضة المحفوظ» at a glance: the flower being opened (or the last one whole), what the garden has grown to, and how far the next stage is. */
export function GardenCard({ riwayah, palette: p }: { riwayah: Riwayah; palette: ReaderPalette }) {
  const { pages, flowers } = useGarden(riwayah);
  if (!pages || !flowers) return null;
  const known = pages.filter((x) => x.memorized).length;
  const { stage, next, left, progress } = stageOf(flowers);
  const flower = flowers.filter((f) => !f.complete && f.known).sort((a, b) => b.known - a.known)[0] ?? flowers.filter((f) => f.complete).at(-1) ?? flowers[0];
  const way = !known ? t('map.detail') : next ? t('map.stages.next', { count: left, stage: t(`map.stages.${next}`) }) : t('map.stages.last');
  return <Pressable accessibilityRole="link" accessibilityLabel={p.gilding ? formatList([t('map.gilded.title'), t('map.known', { pages: t('map.pages', { count: known }) })]) : formatList([t('map.title'), ...(known ? [t(`map.stages.${stage}`)] : []), way])} onPress={() => router.push('/memorization-map')}
    style={({ pressed }) => ({ opacity: pressed ? 0.65 : 1 })}><Surface palette={p} style={[s.garden, p.gilding && { backgroundColor: 'transparent', elevation: 0, shadowOpacity: 0, boxShadow: undefined, padding: 0 }]}>
    {p.gilding ? <ChestMark width={118} values={[...flowers].sort((a, b) => a.juz - b.juz).map((x) => x.complete ? 1 : x.known / x.pages.length)} palette={p} /> : <FlowerDrawing pages={flower.pages} size={92} complete={flower.complete} palette={p} />}
    {p.gilding ? <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
      <Text style={{ color: p.foreground, fontSize: 23, lineHeight: 38, fontFamily: 'ReaderNaskhBold' }}>{t('map.gilded.title')}</Text>
      <Text style={{ color: p.ornament, fontSize: 15.5, lineHeight: 23, fontWeight: '600' }}>{t('map.known', { pages: t('map.pages', { count: known }) })}</Text>
      <Text style={{ color: p.mutedForeground, fontSize: 14.5, lineHeight: 22 }}>{t('map.gilded.whole', { count: flowers.filter((x) => x.complete).length })}</Text>
    </View> : <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
      <Text style={{ color: p.foreground, fontSize: 18, lineHeight: 30, fontFamily: 'ReaderNaskhBold' }}>{t('map.title')}</Text>
      {known > 0 && <Text style={{ color: p.ornament, fontSize: 13, lineHeight: 20, fontWeight: '600' }}>{`${t(`map.stages.${stage}`)} · ${t('map.known', { pages: t('map.pages', { count: known }) })}`}</Text>}
      {known > 0 && <Progress value={progress} palette={p} height={6} />}
      <Text style={{ color: p.mutedForeground, fontSize: 12, lineHeight: 19 }}>{way}</Text>
    </View>}
    <ReaderIcon name="chevron" color={p.mutedForeground} size={16} />
  </Surface></Pressable>;
}

const s = StyleSheet.create({
  figure: { position: 'absolute', left: 0, right: 0, alignItems: 'center', justifyContent: 'center' },
  body: { justifyContent: 'flex-end', paddingHorizontal: 8, paddingBottom: 14 },
  garden: { flexDirection: 'row', alignItems: 'center', gap: 16 },
});
