import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Defs, G, RadialGradient, Stop } from 'react-native-svg';
import { ArabicText as Text } from '@/components/arabic-text';
import { LeatherHead, OnLeather } from '@/components/gilding/boards';
import { useGroundPalette, useMetal } from '@/components/gilding/context';
import { Clasp, Knob, ON_GOLD, Stone, useSvgId } from '@/components/gilding/metal';
import { Cord, Leather, SHAMSA, Shamsa } from '@/components/gilding/pieces';
import { mixColor, readerLayout, withAlpha } from '@/features/quran-reader/design';
import { ReaderIcon, type ReaderIconName } from '@/features/quran-reader/components/ui/reader-chrome';
import { gild, METALS } from '@/features/quran-reader/gilding';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { formatNumber, t } from '@/i18n';

/** The adhkar's pages in the gilding design. */

/**
 * A collection as the adhkar's medallion: gilded round as far as it is said, its name and how far
 * along it is in the window, and its clasp, the way into it.
 */
export function CollectionShamsa({ title, detail, share, action, label, onPress, palette: p }: { title: string; detail: string; share: number; /** On the clasp, unless all is said. */ action?: string; label: string; onPress?: () => void; palette: ReaderPalette }) {
  const width = Math.min(useWindowDimensions().width - 14, 420), k = width / SHAMSA.size, { foil, hide, hideMuted, enamel } = gild(p), whole = share >= 1;
  return <View style={{ alignItems: 'center' }}>
    <Shamsa width={width} value={share} palette={p}>
      <View style={{ width: 160 * k, alignItems: 'center', gap: 2 }}>
        {whole && <ReaderIcon name="check" color={foil} size={26} />}
        <Text accessibilityRole="header" numberOfLines={2} style={{ color: hide, fontSize: 25 * k, lineHeight: 39 * k, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{title}</Text>
        <Text numberOfLines={2} style={{ color: share > 0 ? foil : hideMuted, fontSize: 15.5, lineHeight: 23, fontWeight: share > 0 ? '600' : '400', textAlign: 'center' }}>{detail}</Text>
      </View>
    </Shamsa>
    {action && onPress && <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [s.clasp, { marginTop: (SHAMSA.foot - SHAMSA.size) * k - 34, opacity: pressed ? 0.85 : 1 }]}>
      <Clasp enamel={enamel} />
      <Text style={{ color: '#FFFFFF', fontSize: 19, lineHeight: 30, fontWeight: '600' }}>{action}</Text>
    </Pressable>}
  </View>;
}

/** The head of a collection being said: the way back, its name, which dhikr is shown, what else can be done; and under them (`children`) its string of beads. */
export function SessionHead({ title, detail, back, actions, children, palette }: { title: string; detail: string; back: { label: string; onPress: () => void }; actions: ReactNode; children: ReactNode; palette: ReaderPalette }) {
  return <OnLeather><Head title={title} detail={detail} back={back} actions={actions} palette={palette}>{children}</Head></OnLeather>;
}
function Head({ title, detail, back, actions, children, palette }: Parameters<typeof SessionHead>[0]) {
  const p = useGroundPalette(palette);
  return <View style={s.head}>
    <LeatherHead palette={palette} />
    <View style={s.bar}>
      <HeadButton icon="back" label={back.label} onPress={back.onPress} palette={p} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text accessibilityRole="header" numberOfLines={1} style={{ color: p.foreground, fontSize: 22, lineHeight: 34, fontFamily: 'ReaderNaskhBold' }}>{title}</Text>
        <Text numberOfLines={1} accessibilityLiveRegion="polite" style={{ color: p.ornament, fontSize: 14.5, lineHeight: 21 }}>{detail}</Text>
      </View>
      {actions}
    </View>
    {children}
  </View>;
}
/** An icon in the head, bare on the leather. */
export function HeadButton({ icon, label, onPress, palette: p, children, expanded }: { icon?: ReaderIconName; label: string; onPress: () => void; palette: ReaderPalette; children?: ReactNode; expanded?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ expanded }} aria-expanded={expanded} onPress={onPress} hitSlop={4} style={({ pressed }) => [s.icon, { opacity: pressed ? 0.6 : 1 }]}>
    {children ?? (icon && <ReaderIcon name={icon} color={p.foreground} size={23} />)}
  </Pressable>;
}

/** Beads round the counter, a round of the misbaha: each time the dhikr is said gilds its share of them. */
const RING_BEADS = 33, RING = 158, FACE = 100;
/**
 * The counter: a stone in its setting with what is left to say, round it a ring of beads, pressed
 * blind in the leather and turned to gold as it is said, from the top toward the left as the reading
 * goes. All said, the stone is gold too.
 */
export function CounterFace({ count, said, palette: p }: { count: number; said: number; palette: ReaderPalette }) {
  const id = useSvgId(), metal = useMetal(), { leather, enamel } = gild(p), done = said >= count, left = count - said;
  const laid = done ? RING_BEADS : Math.floor((said / count) * RING_BEADS);
  const c = RING / 2, way = c - 9, r = ((2 * Math.PI * way) / RING_BEADS) * 0.42;
  return <View style={s.ring}>
    <Svg width={RING} height={RING} style={StyleSheet.absoluteFill} aria-hidden>
      <Defs>
        <RadialGradient id={`gold${id}`} cx="0.36" cy="0.28" r="0.85">{METALS[metal].dome.map(([offset, color]) => <Stop key={offset} offset={offset} stopColor={color} />)}</RadialGradient>
        <RadialGradient id={`blind${id}`} cx="0.62" cy="0.7" r="0.8"><Stop offset="0" stopColor={mixColor(leather.base, leather.light, 0.2)} /><Stop offset="1" stopColor={mixColor(leather.base, leather.dark, 0.62)} /></RadialGradient>
      </Defs>
      {Array.from({ length: RING_BEADS }, (_, i) => {
        const a = -Math.PI / 2 - (i / RING_BEADS) * 2 * Math.PI, x = c + way * Math.cos(a), y = c + way * Math.sin(a), on = i < laid;
        return <G key={i}>
          {on ? <Circle cx={x} cy={y + 1.4} r={r} fill="#000000" fillOpacity={0.35} /> : <Circle cx={x} cy={y + 0.7} r={r + 0.3} fill={leather.light} fillOpacity={0.22} />}
          <Circle cx={x} cy={y} r={r} fill={`url(#${on ? 'gold' : 'blind'}${id})`} />
        </G>;
      })}
    </Svg>
    {done ? <View style={s.face}><View style={StyleSheet.absoluteFill}><Knob size={FACE} /></View><ReaderIcon name="check" color={ON_GOLD} size={40} /></View>
      : <Stone size={FACE} enamel={enamel}>
        <Text style={{ color: '#FFFFFF', fontSize: left >= 100 ? 32 : 42, lineHeight: count > 1 ? 48 : 60, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{formatNumber(left)}</Text>
        {count > 1 && <Text style={{ color: withAlpha('#FFFFFF', 0.86), fontSize: 13, lineHeight: 17, marginTop: -5 }}>{t('adhkar.session.of', { count })}</Text>}
      </Stone>}
  </View>;
}

/** The foot of the page, where the counter lies: leather under a gilded cord, to the page's edges. */
export function SessionFoot({ children, palette: p }: { children: ReactNode; palette: ReaderPalette }) {
  return <View>
    <Leather palette={p} style={{ top: 10 }} />
    <Cord value={1} palette={p} style={{ borderRadius: 0 }} />
    <OnLeather><View style={s.foot}>{children}</View></OnLeather>
  </View>;
}

/** Beside the counter: listening, or taking one back. */
export function FootButton({ icon, label, onPress, palette, disabled = false, selected = false, loading = false }: { icon: ReaderIconName; label: string; onPress: () => void; palette: ReaderPalette; disabled?: boolean; selected?: boolean; loading?: boolean }) {
  const p = useGroundPalette(palette);
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled, selected }} disabled={disabled} onPress={onPress} hitSlop={8}
    style={({ pressed }) => [s.side, { borderColor: withAlpha(p.ornament, selected ? 1 : 0.6), backgroundColor: selected ? withAlpha(p.ornament, 0.18) : 'transparent', opacity: disabled ? 0.35 : pressed ? 0.6 : 1 }]}>
    {loading ? <ActivityIndicator size="small" color={p.ornament} /> : <ReaderIcon name={icon} color={selected ? p.ornament : p.foreground} size={22} />}
  </Pressable>;
}

const s = StyleSheet.create({
  clasp: { height: 56, minWidth: 200, paddingHorizontal: 44, alignItems: 'center', justifyContent: 'center' },
  head: { width: '100%', maxWidth: readerLayout.maxWidth, alignSelf: 'center', paddingHorizontal: 12, paddingTop: 4, paddingBottom: 12, zIndex: 1 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 58 },
  icon: { minWidth: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  ring: { width: RING, height: RING, alignItems: 'center', justifyContent: 'center' },
  face: { width: FACE, height: FACE, alignItems: 'center', justifyContent: 'center' },
  foot: { width: '100%', maxWidth: readerLayout.maxWidth, alignSelf: 'center', alignItems: 'center', paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12, gap: 4 },
  side: { width: 54, height: 54, borderRadius: 27, borderWidth: 1.2, alignItems: 'center', justifyContent: 'center' },
});
