import { Pressable, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { ArabicText as Text } from '@/components/arabic-text';
import { Button } from '@/components/ui';
import { Chest, CHEST, chestPlace, Lens, Picture, Stamp } from '@/components/gilding/pieces';
import { pictures } from '@/components/gilding/pictures';
import { gild, METALS } from '@/features/quran-reader/gilding';
import { readerLayout, withAlpha } from '@/features/quran-reader/design';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { formatList, formatNumber, t } from '@/i18n';
import type { Flower } from './garden';
import { STRENGTHS, type PageStrength, type Strength } from './strength';
import { petalColor } from './flower';

/** The share of a juz' that is memorized, page by page. */
const shareOf = (flower: Flower) => flower.complete ? 1 : Math.min(0.99, flower.pages.reduce((n, x) => n + x.memorized / (x.end - x.start), 0) / flower.pages.length);

/**
 * «محفوظك» in the gilding design: the Quran bound in its thirty volumes, in their inlaid chest,
 * each gilded as far as it is memorized. The page to look after today is shown close, tied to its
 * place on its volume as a detail on a museum's plate.
 */
export function MemorizedChest({ flowers, care, careLabel, careDetail, only, onOpen, onCare, palette: p }: {
  flowers: readonly Flower[]; care: PageStrength | null; careLabel: string; careDetail: string; only: Strength | null; onOpen: (juz: number) => void; onCare: () => void; palette: ReaderPalette;
}) {
  const window = Math.min(useWindowDimensions().width, readerLayout.maxWidth);
  const width = Math.min(window - 6, 440), k = width / CHEST.width, v = CHEST.volume * k;
  const { foil, hideMuted, metal } = gild(p);
  const byJuz = [...flowers].sort((a, b) => a.juz - b.juz);
  const values = byJuz.map(shareOf);
  const height = CHEST.height * k, lens = 104 * k;
  // The page's place on its volume, from the right as it is gilded, a row down for every five pages.
  const flower = care && byJuz.find((x) => x.juz === care.juz), i = care && flower ? flower.pages.findIndex((x) => x.page === care.page) : 0;
  const at = care && chestPlace(care.juz - 1);
  const spot = at && { x: (at.x + 8 + (1 - ((i / 4) % 1)) * 42) * k, y: (at.y + 10 + Math.min(4, Math.floor(i / 4)) * 11) * k, r: 7 * k };
  const glass = { x: 74 * k, y: height + 62 * k, r: lens * 0.46 };
  return <View style={{ alignSelf: 'center', width, marginHorizontal: -16 }}>
    <Chest width={width} values={values} palette={p}>
      {byJuz.map((x, n) => {
        const place = chestPlace(n), full = x.known > 0, faded = only !== null && !x.pages.some((y) => y.strength === only);
        const parts = STRENGTHS.flatMap((y) => { const count = x.pages.filter((z) => z.strength === y).length; return count ? [`${t(`map.strength.${y}`)}: ${t('map.pages', { count })}`] : []; });
        return <Pressable key={x.juz} accessibilityRole="button" accessibilityLabel={t('map.juzLabel', { juz: t('map.juz', { juz: x.juz }), detail: parts.length ? formatList([...(x.complete ? [t('map.complete')] : []), ...parts]) : t('map.strength.none') })} accessibilityHint={t('map.juzHint')}
          onPress={() => onOpen(x.juz)} style={({ pressed }) => ({ position: 'absolute', left: place.x * k, top: place.y * k, width: v, height: v, alignItems: 'center', justifyContent: 'center', borderRadius: 3, backgroundColor: faded ? '#00000099' : pressed ? '#00000055' : 'transparent' })}>
          <Text style={{ color: full ? foil : hideMuted, fontSize: full ? 18 : 16, lineHeight: 26, fontWeight: full ? '700' : '500', textAlign: 'center', textShadowColor: '#000000AA', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 2 }}>{formatNumber(x.juz)}</Text>
        </Pressable>;
      })}
    </Chest>
    {care && spot && <View style={{ minHeight: lens + 24 * k, justifyContent: 'center', paddingStart: 16, paddingEnd: glass.x + glass.r + 18, gap: 2 }}>
      <Text style={{ color: p.foreground, fontSize: 19, lineHeight: 32, fontFamily: 'ReaderNaskhBold' }}>{careLabel}</Text>
      <Text style={{ color: p.ornament, fontSize: 14, lineHeight: 21 }}>{careDetail}</Text>
    </View>}
    {care && spot && <View pointerEvents="none" aria-hidden style={{ position: 'absolute', left: 0, top: 0, width, height: height + lens + 24 * k, direction: 'ltr' }}>
      <View style={{ position: 'absolute', left: glass.x - lens / 2, top: glass.y - lens / 2 }}><Lens size={lens} palette={p} /></View>
      <Svg width={width} height={height + lens + 24 * k} style={{ position: 'absolute', left: 0, top: 0 }}>
        <Circle cx={spot.x} cy={spot.y} r={spot.r} fill="none" stroke="#FFFFFF" strokeWidth={1.3} />
        {tangents(spot, glass).map((d) => <Path key={d} d={d} stroke={METALS[metal].flat} strokeWidth={1.2} />)}
      </Svg>
    </View>}
    {care && <View style={{ alignItems: 'center', paddingTop: 10 }}><Button size="lg" icon="practice" palette={p} label={formatList([t('map.recite'), t('map.page', { page: care.page })])} onPress={onCare} style={{ minWidth: 220 }}>{t('map.recite')}</Button></View>}
  </View>;
}

/** The two lines that touch both circles from outside. */
function tangents(a: { x: number; y: number; r: number }, b: { x: number; y: number; r: number }) {
  const d = Math.hypot(b.x - a.x, b.y - a.y), turn = Math.atan2(b.y - a.y, b.x - a.x), lean = Math.acos(Math.max(-1, Math.min(1, (a.r - b.r) / d)));
  const on = (c: { x: number; y: number; r: number }, side: number) => `${(c.x + c.r * Math.cos(turn + side * lean)).toFixed(1)} ${(c.y + c.r * Math.sin(turn + side * lean)).toFixed(1)}`;
  return [1, -1].map((side) => `M ${on(a, side)} L ${on(b, side)}`);
}

/** The pages of a juz' as strikes of the star tool: gilded when mastered, outlined in the colour of what they need, blind when not memorized. */
export function JuzStars({ pages, chosen, onChoose, width, palette: p }: { pages: readonly PageStrength[]; chosen: number; onChoose: (page: number) => void; width: number; palette: ReaderPalette }) {
  const gap = 6, columns = 5, star = Math.min(58, (width - gap * (columns - 1)) / columns);
  return <View accessibilityRole="radiogroup" accessibilityLabel={t('map.petals')} style={{ flexDirection: 'row', flexWrap: 'wrap', gap, width: star * columns + gap * (columns - 1), alignSelf: 'center' }}>
    {pages.map((x) => {
      const on = x.page === chosen, strong = x.strength === 'strong', known = x.strength !== 'none';
      return <Pressable key={x.page} accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on} accessibilityLabel={t('map.pageLabel', { page: t('map.page', { page: x.page }), state: t(`map.strength.${x.strength}`) })}
        onPress={() => onChoose(x.page)} style={{ width: star, height: star, borderRadius: star / 2, backgroundColor: on ? withAlpha(p.ornament, 0.24) : 'transparent' }}>
        <Stamp name="khatam" size={star} on={false} palette={p} base={p.background}>
          {strong ? <Picture source={pictures.goldStar} style={{ margin: star * 0.03 }} /> : known && <Picture source={pictures.khatam.gold} tint={petalColor(x.strength, p)} />}
          <Text style={{ color: strong ? '#2B1A08' : known ? p.foreground : p.mutedForeground, fontSize: 13, lineHeight: 18, fontWeight: on || known ? '700' : '500', textAlign: 'center' }}>{formatNumber(x.page)}</Text>
        </Stamp>
      </Pressable>;
    })}
  </View>;
}
