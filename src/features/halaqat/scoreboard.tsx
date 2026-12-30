import { useState } from 'react';
import { Pressable, StyleSheet, Text as NativeText, View } from 'react-native';
import Svg from 'react-native-svg';
import { ArabicText as Text } from '@/components/arabic-text';
import { groundPalette, MetalContext } from '@/components/gilding/context';
import { Fillet, useSize } from '@/components/gilding/metal';
import { Leather, Picture } from '@/components/gilding/pieces';
import { pictures } from '@/components/gilding/pictures';
import { NumberSeal, sheetLine } from '@/components/gilding/sheet';
import { Segments } from '@/features/quran-reader/components/ui/reader-chrome';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-icon';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { readerElevation } from '@/features/quran-reader/design';
import { gild, METALS } from '@/features/quran-reader/gilding';
import { PersonPhoto } from '@/features/account/avatar';
import { initialOf } from '@/features/account/profile';
import { formatList, formatNumber, t } from '@/i18n';

export interface BoardRow { key: string; name: string; photo?: string; cacheKey?: string; total: number; recent: number; me?: boolean }
type Period = 'recent' | 'total';

/**
 * Everyone's points, ranked: this month's or all of them. The first three have their medals on
 * a board; the others follow, each with their place on a star, their photo and name, and their
 * points. The star of the one reading is gold.
 * How points are counted is a tap away.
 */
export function Scoreboard({ rows, palette: p }: { rows: BoardRow[]; palette: ReaderPalette }) {
  const [period, setPeriod] = useState<Period>('recent');
  const [how, setHow] = useState(false);
  const sorted = [...rows].sort((a, b) => b[period] - a[period] || a.name.localeCompare(b.name, 'ar'));
  // Equal points, equal place.
  const rankOf = (row: BoardRow) => 1 + sorted.filter((x) => x[period] > row[period]).length;
  const none = rows.every((r) => !r[period]);
  // The first three on a podium once anyone has points, the others listed under it.
  const podium = !none && sorted.length >= 3;
  const rest = podium ? sorted.slice(3) : sorted;
  return <View style={{ gap: 14 }}>
    <Segments palette={p} value={period} onChange={setPeriod}
      options={[{ value: 'recent', label: t('halaqat.sharing.month') }, { value: 'total', label: t('halaqat.sharing.all') }]} />
    {podium && <Podium rows={sorted.slice(0, 3)} rankOf={rankOf} period={period} palette={p} />}
    {rest.length > 0 && <View>
      {rest.map((row, i) => {
        const rank = rankOf(row), points = row[period], name = row.me ? t('halaqat.me.you', { name: row.name }) : row.name;
        return <View key={row.key} accessible accessibilityLabel={formatList([t('halaqat.sharing.rank', { rank }), name, t('halaqat.sharing.points', { count: points })])}
          style={[s.line, { borderColor: sheetLine(p), borderBottomWidth: i === rest.length - 1 ? 0 : 1 }]}>
          <NumberSeal value={rank} on={!!row.me} size={38} palette={p} />
          <PersonPhoto size={36} photo={row.photo} cacheKey={row.cacheKey} initial={initialOf(row.name, t('halaqat.sharing.noInitial'))} palette={p} />
          <Text numberOfLines={1} style={{ flex: 1, minWidth: 0, color: p.foreground, fontSize: 16, lineHeight: 25, fontWeight: row.me ? '700' : '500' }}>{name}</Text>
          <NativeText accessible={false} style={{ minWidth: 44, color: points ? p.ornament : p.mutedForeground, fontSize: 28, lineHeight: 32, fontFamily: 'MarkaziSemiBold', textAlign: 'center' }}>{formatNumber(points)}</NativeText>
        </View>;
      })}
    </View>}
    {none && <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 20 }}>{t('halaqat.sharing.noPoints')}</Text>}
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: how }} onPress={() => setHow((x) => !x)} hitSlop={6}
      style={({ pressed }) => [s.how, { opacity: pressed ? 0.7 : 1 }]}>
      <ReaderIcon name="info" color={p.mutedForeground} size={14} />
      <Text style={{ color: p.mutedForeground, fontSize: 13, fontWeight: '600' }}>{t('halaqat.sharing.howTitle')}</Text>
    </Pressable>
    {how && <Text style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 21 }}>{t('halaqat.sharing.how')}</Text>}
  </View>;
}

/** What each place's medal is of, and how large it is. */
const MEDALS = [{ metal: 'gold', size: 108 }, { metal: 'silver', size: 88 }, { metal: 'copper', size: 80 }] as const;

/** The first three on a board of leather, each a great rosette with their photo in its heart: gold for the first, in the middle, silver for the second before it, rose gold for the third after. */
function Podium({ rows, rankOf, period, palette: p }: { rows: BoardRow[]; rankOf: (row: BoardRow) => number; period: Period; palette: ReaderPalette }) {
  const { size, onLayout } = useSize(), { foil, hide, leather } = gild(p), k = Math.min(1, ((size?.width ?? 0) - 24) / 330);
  return <View onLayout={onLayout} style={[{ borderRadius: 8 }, readerElevation(2, p)]}>
    <Leather palette={p} style={{ borderRadius: 8 }} />
    {size && <Svg aria-hidden width={size.width} height={size.height} style={{ position: 'absolute', left: 0, top: 0 }}><Fillet w={size.width} h={size.height} radius={8} inset={6} color={foil} /></Svg>}
    <View style={s.podium}>{size && [rows[1], rows[0], rows[2]].map((row) => {
      const { metal, size: whole } = MEDALS[rows.indexOf(row)], medal = Math.round(whole * k), heart = Math.round(medal * 0.46), points = row[period], rank = rankOf(row);
      const name = row.me ? t('halaqat.me.you', { name: row.name }) : row.name;
      return <View key={row.key} accessible accessibilityLabel={formatList([t('halaqat.sharing.rank', { rank }), name, t('halaqat.sharing.points', { count: points })])} style={{ flex: 1, minWidth: 0, alignItems: 'center' }}>
        <View style={{ height: MEDALS[0].size * k + 4, justifyContent: 'flex-end' }}><MetalContext.Provider value={metal}><View style={{ width: medal, height: medal, alignItems: 'center', justifyContent: 'center' }}>
          <Picture source={pictures.bloom} />
          <View style={{ width: heart + 6, height: heart + 6, borderRadius: heart, alignItems: 'center', justifyContent: 'center', backgroundColor: METALS[metal].flat }}>
            <View style={{ width: heart, height: heart, borderRadius: heart, alignItems: 'center', justifyContent: 'center', backgroundColor: leather.base }}>
              <PersonPhoto size={heart} photo={row.photo} cacheKey={row.cacheKey} initial={initialOf(row.name, t('halaqat.sharing.noInitial'))} palette={onLeather(p)} />
            </View>
          </View>
        </View></MetalContext.Provider></View>
        <NativeText accessible={false} style={{ color: foil, marginTop: 8, fontSize: 32, lineHeight: 34, fontFamily: 'MarkaziSemiBold' }}>{formatNumber(points)}</NativeText>
        <Text numberOfLines={2} style={{ color: hide, fontSize: 14.5, lineHeight: 22, fontWeight: '600', textAlign: 'center', paddingHorizontal: 2 }}>{name}</Text>
      </View>;
    })}</View>
  </View>;
}
const onLeather = (p: ReaderPalette) => groundPalette(p, 'leather');

const s = StyleSheet.create({
  podium: { flexDirection: 'row', alignItems: 'flex-start', gap: 4, minHeight: 190, paddingHorizontal: 14, paddingTop: 20, paddingBottom: 18 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, minHeight: 60 },
  how: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' },
});
