import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { ArabicText as Text } from '@/components/arabic-text';
import { LeatherHead, OnLeather } from '@/components/gilding/boards';
import { useGroundPalette } from '@/components/gilding/context';
import { Clasp, useSvgId } from '@/components/gilding/metal';
import { COVER, Cover, Leather, Rosette } from '@/components/gilding/pieces';
import { withAlpha } from '@/features/quran-reader/colors';
import { gild } from '@/features/quran-reader/gilding';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { formatList, t } from '@/i18n';
import { readerLayout } from '../../design';
import { GoalToday, GoalName, goalWords } from './goal-today';
import type { CoverGoal } from './use-cover-place';
import type { ReadingPlace } from '../../hooks/use-reading-place';
import { calligraphyStyle, surahNameGlyph } from '../../utils/reader-typography';

/** The parts of the home screen in the gilding design: a leather head, the mushaf's cover hanging from it, and the sections along the foot. */

/** The head: what the page is, a line under it in gold, and the way to the account and the settings. */
export function GildedHead({ title, detail, over = false, actions, palette }: { title: string; detail?: string; /** What hangs from it has been drawn up under it. */ over?: boolean; actions: ReactNode; palette: ReaderPalette }) {
  return <OnLeather><Head title={title} detail={detail} over={over} actions={actions} palette={palette} /></OnLeather>;
}
function Head({ title, detail, over, actions, palette }: { title: string; detail?: string; over: boolean; actions: ReactNode; palette: ReaderPalette }) {
  const p = useGroundPalette(palette);
  return <View style={s.head}>
    {over && <HeadShadow />}
    <LeatherHead palette={palette} />
    <View style={{ flex: 1, minWidth: 0 }}>
      <Text accessibilityRole="header" numberOfLines={1} style={{ color: p.foreground, fontSize: detail ? 21 : 26, lineHeight: detail ? 32 : 44, fontFamily: 'ReaderNaskhBold' }}>{title}</Text>
      {!!detail && <Text numberOfLines={1} style={{ color: p.ornament, fontSize: 15, lineHeight: 21 }}>{detail}</Text>}
    </View>
    {actions}
  </View>;
}

/** The head's shadow on what has gone under it. */
function HeadShadow() {
  const id = useSvgId(), side = Math.max(0, (useWindowDimensions().width - readerLayout.maxWidth) / 2);
  return <View pointerEvents="none" aria-hidden style={{ position: 'absolute', left: -side, right: -side, bottom: -14, height: 14 }}>
    <Svg width="100%" height={14}><Defs><LinearGradient id={id} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#000000" stopOpacity={0.38} /><Stop offset="0.4" stopColor="#000000" stopOpacity={0.14} /><Stop offset="1" stopColor="#000000" stopOpacity={0} /></LinearGradient></Defs><Rect width="100%" height={14} fill={`url(#${id})`} /></Svg>
  </View>;
}

/** The finishing tools the sections are marked with. */
const tools = {
  today: 'M12 6.6C9.7 5 6.7 4.5 3 4.5v13.2c3.7 0 6.7.5 9 2.1 2.3-1.6 5.3-2.1 9-2.1V4.5c-3.7 0-6.7.5-9 2.1Z M12 6.6v13.2',
  prayers: 'M2.5 18.5h19 M6.5 18.5a5.5 5.5 0 0 1 11 0 M12 9.3V5.5 M5.9 11.9 3.3 9.3 M18.1 11.9l2.6-2.6',
  goals: 'M12 2.8 21.2 12 12 21.2 2.8 12Z M12 8.2 15.8 12 12 15.8 8.2 12Z',
  adhkar: `${[[12, 4.6], [17.2, 6.7], [19.2, 11.7], [6.8, 6.7], [4.8, 11.7], [7.2, 16.5], [16.8, 16.5]].map(([x, y]) => `M${x - 1.7} ${y}a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0-3.4 0`).join(' ')} M12 17.5v4.5 M10 20l2-2.5 2 2.5`,
  practice: 'M12 3a3 3 0 0 0-3 3v5.5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3Z M5.5 11.5a6.5 6.5 0 0 0 13 0 M12 18v3.2',
  halaqat: 'M9.9 12a2.1 2.1 0 1 0 4.2 0a2.1 2.1 0 1 0-4.2 0 M8.7 4a8.7 8.7 0 0 1 6.6 0 M19.3 7.3a8.7 8.7 0 0 1 1.2 6.4 M17.3 18.9a8.7 8.7 0 0 1-10.6 0 M3.5 13.7a8.7 8.7 0 0 1 1.2-6.4',
} as const;
type Section = keyof typeof tools;

/** The sections along the foot of the page, each with its tool; the one open is gilded. */
export function GildedNav({ tabs, tab, onOpen, palette: p }: { tabs: readonly Section[]; tab: Section; onOpen: (tab: Section) => void; palette: ReaderPalette }) {
  const { bottom } = useSafeAreaInsets(), { width } = useWindowDimensions();
  const { foil, hideMuted } = gild(p);
  return <View style={{ paddingBottom: bottom }}>
    <Leather palette={p} />
    <View aria-hidden style={{ height: 1.4, backgroundColor: withAlpha(foil, 0.9) }} />
    <View accessibilityRole="tablist" style={s.nav}>
      {tabs.map((id) => {
        const on = id === tab, color = on ? foil : hideMuted;
        return <Pressable key={id} accessibilityRole="tab" accessibilityLabel={t(`home.tabs.${id}`)} accessibilityState={{ selected: on }} aria-selected={on} onPress={() => onOpen(id)} style={({ pressed }) => [s.tab, { opacity: pressed && !on ? 0.6 : 1 }]}>
          <View style={{ direction: 'ltr' }}><Svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={on ? 1.9 : 1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden><Path d={tools[id]} fill={on && id === 'today' ? withAlpha(foil, 0.2) : 'none'} /></Svg></View>
          <Text numberOfLines={1} style={{ color, fontSize: width < 350 ? 12.5 : 14, lineHeight: 20, fontWeight: on ? '700' : '500' }}>{t(`home.tabs.${id}`)}</Text>
        </Pressable>;
      })}
    </View>
  </View>;
}

/** The mushaf at one's place in it, as its cover: gilded as far as has been read, the surah's name in its window, and the clasp that opens it. */
export function MushafCover({ place, known, name, calligraphy, gilded, goal, action, onOpen, palette: p }: { place: ReadingPlace | null; /** False while the place is being found. */ known: boolean; onOpen: () => void; name?: string; calligraphy: boolean; gilded: number; goal?: CoverGoal; action: string; palette: ReaderPalette }) {
  const { width: window } = useWindowDimensions();
  const width = Math.min(window, 460), k = width / COVER.width;
  const { foil, hide, hideMuted, enamel } = gild(p);
  const where = place ? formatList([t('home.reading.page', { page: place.page }), t('home.reading.ayah', { ayah: place.ayah })]) : known ? t('home.reading.start') : '';
  return <Pressable accessibilityRole="button" accessibilityLabel={formatList([action, ...(name ? [name] : []), ...(where ? [where] : []), ...goalWords(goal)])} onPress={onOpen} style={({ pressed }) => ({ alignSelf: 'center', alignItems: 'center', opacity: pressed ? 0.94 : 1 })}>
    <Cover width={width} value={gilded} palette={p}>
      {goal && <GoalName goal={goal} color={hide} gold={foil} width={138 * k} size={16} />}
      {place && calligraphy ? <Text style={[calligraphyStyle(44 * k), s.gilded, { color: foil, textAlign: 'center' }]}>{surahNameGlyph(place.surah)}</Text>
        : <Text style={{ color: foil, fontSize: 27, lineHeight: 46, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{name || t('common.mushaf')}</Text>}
      <Text style={{ maxWidth: 172 * k, color: place ? hide : hideMuted, fontSize: place ? 15.5 : 14, lineHeight: 23, fontWeight: '500', textAlign: 'center' }}>{where}</Text>
    </Cover>
    <View style={[s.clasp, { marginTop: -(COVER.height - COVER.tip) * k - 30 }]}>
      <Clasp enamel={enamel} />
      <Text style={{ color: '#FFFFFF', fontSize: 19, lineHeight: 30, fontWeight: '600' }}>{action}</Text>
    </View>
    {goal && <GoalToday goal={goal} palette={p} style={{ marginTop: 14, paddingHorizontal: 14 }} />}
  </Pressable>;
}

/**
 * What else today holds, as medallions side by side under the middle of the page: up to three in a
 * row, two on a narrow phone, and four two by two.
 */
export function TodayMedals({ title, children, palette: p }: { title: string; children: ReactNode; palette: ReaderPalette }) {
  return <View style={{ gap: 12 }}>
    <Text accessibilityRole="header" style={{ color: p.foreground, fontSize: 21, lineHeight: 34, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{title}</Text>
    <View style={s.medals}>{children}</View>
  </View>;
}
const MEDAL = 76, MEDAL_GAP = 10;
/** The width of one of `count` medallions on a page `page` wide. */
export function medalWidth(count: number, page: number): number {
  const across = count === 4 || count < 3 || page < 320 ? 2 : 3;
  return Math.min(150, Math.floor((page - MEDAL_GAP * (across - 1)) / across));
}
/** Something of today's: its rosette gilded as far as it is done, its name, how far along it is in gold, and a line. */
export function TodayMedal({ width, title, note, detail, share, done, label, onPress, palette: p }: { width: number; title: string; note: string; detail: string; share: number; done: boolean; label: string; onPress: () => void; palette: ReaderPalette }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => ({ width, alignItems: 'center', opacity: pressed ? 0.65 : 1 })}>
    <Rosette value={done ? 1 : share} size={MEDAL} palette={p} />
    <Text numberOfLines={2} style={{ color: p.foreground, fontSize: 18, lineHeight: 28, marginTop: 6, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{title}</Text>
    {!!note && <Text numberOfLines={1} style={{ color: p.ornament, fontSize: 15.5, lineHeight: 22, fontWeight: '600', textAlign: 'center' }}>{note}</Text>}
    {!!detail && <Text numberOfLines={3} style={{ color: p.mutedForeground, fontSize: 13.5, lineHeight: 20, textAlign: 'center' }}>{detail}</Text>}
  </Pressable>;
}

const s = StyleSheet.create({
  head: { width: '100%', maxWidth: readerLayout.maxWidth, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 18, paddingTop: 4, paddingBottom: 11, minHeight: 68, zIndex: 1 },
  nav: { flexDirection: 'row', width: '100%', maxWidth: readerLayout.maxWidth, alignSelf: 'center', paddingHorizontal: 2 },
  tab: { flex: 1, minWidth: 0, minHeight: 62, alignItems: 'center', justifyContent: 'center', gap: 3, paddingTop: 5, paddingBottom: 4 },
  clasp: { height: 56, minWidth: 214, paddingHorizontal: 44, alignItems: 'center', justifyContent: 'center' },
  gilded: { textShadowColor: '#00000088', textShadowOffset: { width: 0, height: 1.5 }, textShadowRadius: 2 },
  medals: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: MEDAL_GAP, rowGap: 24 },
});
