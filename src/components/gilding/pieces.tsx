import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Platform, StyleSheet, View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';
import { Image, type ImageProps } from 'expo-image';
import Svg, { Path } from 'react-native-svg';
import { gild, type Material } from '@/features/quran-reader/gilding';
import { contrastRatio, isDarkColor, mixColor, withAlpha } from '@/features/quran-reader/colors';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { coverSlices } from './cover-slices';
import { daySlices } from './day-slices';
import { goalBoards } from './goal-slices';
import { volumes } from './volume-slices';
import { bindings } from './binding-slices';
import { adhkarCord, adhkarSlices } from './adhkar-slices';
import { monthDay, monthMoon, monthSlices } from './month-slices';
import { useMetal } from './context';
import { Channel, GoldBar, Stone, useSize } from './metal';
import { metalPictures } from './metal-pictures';
import { pictures } from './pictures';

/**
 * The pieces. Each object of the binding was modelled once pressed blind
 * into the leather and once gilded, under the same light. Here the blind one takes the theme's
 * colours, and the gold is laid over as much of it as has been read, from the right.
 *
 * Places are physical (light and gold do not mirror), so what holds pieces is laid out left to
 * right: native swaps `left` and `right` in the app's right-to-left layout.
 */
const ltr = { direction: 'ltr' } as const;
const hidden = { pointerEvents: 'none', 'aria-hidden': true, accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' } as const;
type ImageSource = ImageProps['source'];
type Pair = { shade: ImageSource; light: ImageSource };

/** A picture filling its place, in its own colours or tinted with one. */
export function Picture({ source, tint, style }: { source: ImageSource; tint?: string; style?: StyleProp<ViewStyle> }) {
  // Gold is laid in the theme's metal.
  const metal = useMetal(), made = tint || metal === 'gold' ? source : metalPictures.get(source)?.[metal] ?? source;
  return <Image source={made} tintColor={tint} contentFit="fill" cachePolicy="memory" style={[StyleSheet.absoluteFill, style as object]} />;
}
/** What shades and lights a colour laid under it. */
export function Relief({ pair, material }: { pair: Pair; material: Material }) {
  return <><Picture source={pair.shade} tint={material.dark} /><Picture source={pair.light} tint={material.light} /></>;
}
/** The page itself as a material, for what is pressed into it. */
export function pageMaterial(p: ReaderPalette, base = p.background): Material {
  // By night what is pressed into the page takes the colour of its leather, as light as it shows: in black it was a hole in the page.
  if (isDarkColor(base) && base === p.background) {
    const { base: skin } = gild(p).leather;
    let share = 0.07;
    while (share < 0.4 && contrastRatio(mixColor(skin, '#FFFFFF', share), base) < 1.45) share += 0.03;
    return { base, dark: mixColor(skin, '#FFFFFF', share), light: mixColor(skin, '#FFFFFF', 0.62) };
  }
  return isDarkColor(base) ? { base, dark: mixColor(base, '#000000', 0.68), light: mixColor(base, '#FFFFFF', 0.62) }
    // Silver and rose gold are paler than gold: on paper, what they have not reached yet is pressed more lightly.
    : { base, dark: mixColor(base, mixColor(p.foreground, p.primary, 0.3), gild(p).metal === 'gold' ? 0.62 : 0.42), light: '#FFFFFF' };
}

/** The height of the leather's picture for its width; its top and foot meet. */
const GRAIN = 1008 / 774;
/** A field of leather with its grain, filling its place: on a long one the picture is laid again and again, so its grain stays as fine. */
export function Leather({ palette: p, style }: { palette: ReaderPalette; style?: StyleProp<ViewStyle> }) {
  const { leather } = gild(p), { size, onLayout } = useSize();
  const piece = size ? Math.floor(size.width * GRAIN) : 0, pieces = piece > 0 ? Math.ceil(size!.height / piece) : 1;
  return <View {...hidden} onLayout={onLayout} style={[StyleSheet.absoluteFill, { backgroundColor: leather.base, overflow: 'hidden' }, style]}>
    {Array.from({ length: pieces }, (_, i) => <View key={i} style={pieces > 1 ? { position: 'absolute', left: 0, right: 0, top: i * piece, height: piece } : StyleSheet.absoluteFill}>
      <Image source={pictures.leather.shade} tintColor={leather.dark} contentFit="cover" contentPosition="top" cachePolicy="memory" style={StyleSheet.absoluteFill} />
      <Image source={pictures.leather.light} tintColor={leather.light} contentFit="cover" contentPosition="top" cachePolicy="memory" style={StyleSheet.absoluteFill} />
    </View>)}
  </View>;
}
/** A field of walnut, filling its place. */
export function Walnut({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View {...hidden} style={[StyleSheet.absoluteFill, { backgroundColor: '#22150C', overflow: 'hidden' }, style]}>
    <Image source={pictures.walnut} contentFit="cover" contentPosition="top" cachePolicy="memory" style={StyleSheet.absoluteFill} />
  </View>;
}
/** The inlaid border along the foot of the walnut. */
export function InlaidBorder() {
  const { width } = useWindowDimensions();
  return <View {...hidden} style={[ltr, { height: 18, flexDirection: 'row', overflow: 'hidden' }]}>
    {Array.from({ length: Math.ceil(width / STRIP) }, (_, i) => <View key={i} style={{ width: STRIP, height: 18 }}><Picture source={pictures.border} /></View>)}
  </View>;
}

/** The width one length of a band was made at. */
const STRIP = 430;

/**
 * A length of tooled leather, gilded from the right as far as `value`. It runs the width of its
 * place, repeating on a wide one. Gold is laid on in a moment when it first shows, and as it grows.
 */
function Strip({ pictures: set, value, height, length = STRIP, palette: p, style }: { pictures: Pair & { gold: ImageSource }; value: number; height: number; /** How long a length is laid: longer, and as much higher, for a larger pattern. */ length?: number; palette: ReaderPalette; style?: StyleProp<ViewStyle> }) {
  const { leather } = gild(p);
  const { size, onLayout } = useSize();
  const width = size?.width ?? 0, count = Math.ceil(width / length);
  const lengths = (gold: boolean) => Array.from({ length: count }, (_, i) => <View key={i} style={{ position: 'absolute', right: i * length, top: 0, width: length, height }}>
    {gold ? <Picture source={set.gold} /> : <Relief pair={set} material={leather} />}
  </View>);
  const [laid] = useState(() => new Animated.Value(0));
  const share = Math.max(0, Math.min(1, value));
  useEffect(() => {
    const animation = Animated.timing(laid, { toValue: share, duration: 700, useNativeDriver: false });
    animation.start();
    return () => animation.stop();
  }, [laid, share]);
  return <View {...hidden} onLayout={onLayout} style={[ltr, { height, overflow: 'hidden', backgroundColor: leather.base }, style]}>
    {width > 0 && <>
      {lengths(false)}
      <Animated.View style={{ position: 'absolute', right: 0, top: 0, height, overflow: 'hidden', width: laid.interpolate({ inputRange: [0, 1], outputRange: [0, width] }) }}>{lengths(true)}</Animated.View>
    </>}
  </View>;
}
/** A twisted cord: a small progress. */
export const Cord = (props: { value: number; palette: ReaderPalette; style?: StyleProp<ViewStyle> }) => <Strip pictures={pictures.rope} height={20} {...props} style={[{ borderRadius: 4 }, props.style]} />;

/** The channel of a progress, and the stone that slides in it when it is something set. */
const RAIL = { height: 14, rim: 1.4, stone: 23 } as const;
/**
 * A progress: a channel cut in the leather, filled from the right with polished gold as far as
 * `value`. The gold is always drawn where the value is, never on its way there: values that come
 * fast (a download's) would leave an animation behind them. With `stops`, something set: a stone of
 * the theme's jewel stands at its head, and small pins of gold where else it can rest.
 */
export function Rail({ value, stops = 0, palette: p }: { value: number; stops?: number; palette: ReaderPalette }) {
  const { size, onLayout } = useSize(), { leather, enamel, foil } = gild(p), { height, rim, stone } = RAIL;
  const width = size?.width ?? 0, share = Math.max(0, Math.min(1, value)), box = stops ? stone + 3 : height + 2, top = (box - height) / 2;
  // The stone rests within the channel's ends; without one the gold fills the channel from end to end.
  const at = stone / 2 + share * (width - stone), inside = width - rim * 2;
  const filled = stops ? at - rim : share > 0 ? Math.max(height - rim * 2, share * inside) : 0;
  return <View {...hidden} onLayout={onLayout} style={[ltr, { height: box }]}>
    {width > 0 && <>
      <View style={{ position: 'absolute', left: 0, top }}><Channel width={width} height={height} rim={rim} ground={leather} /></View>
      {Array.from({ length: stops }, (_, i) => <View key={i} style={{ position: 'absolute', right: stone / 2 + (i / (stops - 1)) * (width - stone) - 1.75, top: box / 2 - 1.75, width: 3.5, height: 3.5, borderRadius: 2, backgroundColor: foil, opacity: 0.75 }} />)}
      {filled > 0 && <View style={{ position: 'absolute', right: rim, top: top + rim }}><GoldBar width={filled} height={height - rim * 2} /></View>}
      {stops > 0 && <View style={{ position: 'absolute', right: at - stone / 2, top: (box - stone - 1) / 2 }}><Stone size={stone} enamel={enamel} /></View>}
    </>}
  </View>;
}

/** One strike of a finishing tool, blind or gilded. */
export function Stamp({ name, size, on, palette: p, base, children, style }: { name: 'star' | 'khatam' | 'ring'; size: number; on: boolean; palette: ReaderPalette; /** The colour it is struck in, when it is not the page's. */ base?: string; children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }, style]}>
    <View {...hidden} style={StyleSheet.absoluteFill}><Relief pair={pictures[name]} material={pageMaterial(p, base)} />{on && <Picture source={pictures[name].gold} />}</View>
    {children}
  </View>;
}
/** The illuminator's marginal rosette: ten petals, one gilded for every tenth done. */
export function Rosette({ value, size = 44, palette: p, base }: { value: number; size?: number; palette: ReaderPalette; base?: string }) {
  const petals = value >= 1 ? 10 : value > 0 ? Math.max(1, Math.min(9, Math.floor(value * 10))) : 0;
  return <View {...hidden} style={{ width: size, height: size }}>
    <Relief pair={pictures.rosette} material={pageMaterial(p, base)} />
    {petals > 0 && <Picture source={pictures.rosette.gold[petals - 1]} />}
  </View>;
}

/** The hanging cover, as it was made: its size, and the middle of its window. */
export const COVER = { width: 390, height: 424, window: { x: 195, y: 209, radius: 92 }, tip: 416 } as const;
/**
 * The mushaf's cover, hanging from the head of the page: tooled leather, gilded from the right as
 * far as `value`, one piece of the pattern after another. `children` lie in its window.
 */
export function Cover({ width, value, palette: p, children }: { width: number; value: number; palette: ReaderPalette; children: ReactNode }) {
  const k = width / COVER.width, { leather } = gild(p);
  const laid = Math.round(Math.max(0, Math.min(1, value)) * coverSlices.length), r = COVER.window.radius * k;
  return <View style={[ltr, { width, height: COVER.height * k }]}>
    <View {...hidden} style={StyleSheet.absoluteFill}>
      <Picture source={pictures.cover.skin} tint={leather.base} />
      <Relief pair={pictures.cover} material={leather} />
      {coverSlices.map(({ source, x, y, w, h }, i) => i < laid && <Leaf key={i} order={i} style={{ position: 'absolute', left: x * k, top: y * k, width: w * k, height: h * k }}><Picture source={source} /></Leaf>)}
    </View>
    <View style={{ position: 'absolute', left: COVER.window.x * k - r, top: COVER.window.y * k - r, width: r * 2, height: r * 2, alignItems: 'center', justifyContent: 'center', direction: 'rtl' }}>{children}</View>
  </View>;
}
/** The day's arch, as it was made: its size, and the opening in it. */
export const DAY = { width: 390, height: 306, window: { x: 90, y: 72, width: 210, height: 190 } } as const;
/**
 * The day as an arch in tooled leather, hanging from the head of the page: six rosettes round it,
 * from Fajr's at the foot on the right to Isha's on the left. Gilded along the arch as the day
 * goes: `passed` is how many of its times have come, `share` how much of the way to the next.
 * `children` lie in its opening.
 */
export function DayArch({ width, passed, share, palette: p, children }: { width: number; passed: number; share: number; palette: ReaderPalette; children: ReactNode }) {
  const k = width / DAY.width, { leather } = gild(p), { window } = DAY;
  // Two pieces come with Fajr, then three for each stretch: the last, with the next rosette, waits for its time.
  const laid = passed <= 0 ? 0 : passed >= 6 ? daySlices.length : 2 + (passed - 1) * 3 + Math.min(2, Math.floor(Math.max(0, share) * 3));
  return <View style={[ltr, { width, height: DAY.height * k }]}>
    <View {...hidden} style={StyleSheet.absoluteFill}>
      <Picture source={pictures.day.skin} tint={leather.base} />
      <Relief pair={pictures.day} material={leather} />
      {daySlices.map(({ source, x, y, w, h }, i) => i < laid && <Leaf key={i} order={i} style={{ position: 'absolute', left: x * k, top: y * k, width: w * k, height: h * k }}><Picture source={source} /></Leaf>)}
    </View>
    <View style={{ position: 'absolute', left: window.x * k, top: window.y * k, width: window.width * k, height: window.height * k, alignItems: 'center', justifyContent: 'center', direction: 'rtl' }}>{children}</View>
  </View>;
}
/** Ramadan's ring, as it was made: its size, its foot, its middle, how far out its thirty rosettes stand, and the place for words under its crescent. */
export const MONTH = { width: 390, height: 322, foot: 296, x: 195, y: 155, days: 109.2, words: { x: 113, y: 114, width: 164, height: 124 } } as const;
/**
 * Ramadan as a ring of thirty rosettes round a crescent, in tooled leather hanging from the head
 * of the page: the leather is gilded from the right as the month draws near (`toward`), then the
 * rosettes one by one, from the top, as its days come (`days`: how many, or which). `children` lie
 * under the crescent.
 */
export function MonthRing({ width, toward, days, palette: p, children }: { width: number; toward: number; days: number | readonly boolean[]; palette: ReaderPalette; children: ReactNode }) {
  const k = width / MONTH.width, { leather } = gild(p), { words } = MONTH, size = 22;
  const laid = Math.round(Math.max(0, Math.min(1, toward)) * monthSlices.length);
  const at = ({ x, y, w, h }: { x: number; y: number; w: number; h: number }): ViewStyle => ({ position: 'absolute', left: x * k, top: y * k, width: w * k, height: h * k });
  return <View style={[ltr, { width, height: MONTH.height * k }]}>
    <View {...hidden} style={StyleSheet.absoluteFill}>
      <Picture source={pictures.month.skin} tint={leather.base} />
      <Relief pair={pictures.month} material={leather} />
      {monthSlices.map((piece, i) => i < laid && <Leaf key={i} order={i} style={at(piece)}><Picture source={piece.source} /></Leaf>)}
      <View style={at(monthMoon)}><Picture source={monthMoon.source} /></View>
      {Array.from({ length: 30 }, (_, i) => {
        if (!(typeof days === 'number' ? i < days : days[i])) return null;
        const a = (12 * (i + 0.5) * Math.PI) / 180;
        return <Leaf key={i} order={i} style={at({ x: MONTH.x + MONTH.days * Math.sin(a) - size / 2, y: MONTH.y - MONTH.days * Math.cos(a) - size / 2, w: size, h: size })}><Picture source={monthDay} /></Leaf>;
      })}
    </View>
    <View style={{ position: 'absolute', left: words.x * k, top: words.y * k, width: words.width * k, height: words.height * k, alignItems: 'center', justifyContent: 'center', direction: 'rtl' }}>{children}</View>
  </View>;
}
/**
 * A goal's board, as it was made: its size and its foot; the middle of its ring, how far out the
 * thirty rosettes stand and how wide its opening is; and, on a surah's, its title frame and the
 * panel under it.
 */
export const GOAL = { width: 390, height: 322, foot: 296, x: 195, y: 155, juzs: 109.2, opening: 164, frame: { x: 77, y: 61, width: 236, height: 72 }, panel: { x: 18, y: 176, width: 354, height: 100 } } as const;
export type GoalBoardKind = keyof typeof goalBoards;
/**
 * The board a goal's page opens with, hanging from its head: tooled with the pattern of its kind and
 * gilded from the right as far as `value`. A goal that goes through the mushaf has its thirty ajza'
 * as a ring of rosettes, from the top on the right (`juzs`: how much of each is done; `held`: those
 * it goes through, when not all, ringed in gold; `current`: the one it is in), round `children`; a
 * surah one returns to has its name (`children`) in a title frame, over `panel`.
 */
export function GoalBoard({ kind, width, value, juzs, held, current, panel, palette: p, children }: { kind: GoalBoardKind; width: number; value: number; juzs?: readonly number[]; held?: readonly number[]; current?: number; panel?: ReactNode; palette: ReaderPalette; children: ReactNode }) {
  const k = width / GOAL.width, { leather, foil } = gild(p), { pictures: set, slices } = goalBoards[kind], size = 20.9 * k;
  const laid = value >= 1 ? slices.length : value > 0 ? Math.max(1, Math.min(slices.length - 1, Math.round(value * slices.length))) : 0;
  const box = ({ x, y, width: w, height: h }: { x: number; y: number; width: number; height: number }): ViewStyle => ({ position: 'absolute', left: x * k, top: y * k, width: w * k, height: h * k, alignItems: 'center', justifyContent: 'center', direction: 'rtl' });
  return <View style={[ltr, { width, height: GOAL.height * k }]}>
    <View {...hidden} style={StyleSheet.absoluteFill}>
      <Picture source={set.skin} tint={leather.base} />
      <Relief pair={set} material={leather} />
      {slices.map(({ source, x, y, w, h }, i) => i < laid && <Leaf key={i} order={i} style={{ position: 'absolute', left: x * k, top: y * k, width: w * k, height: h * k }}><Picture source={source} /></Leaf>)}
      {juzs && Array.from({ length: 30 }, (_, i) => {
        const a = (12 * (i + 0.5) * Math.PI) / 180, share = juzs[i] ?? 0, petals = share >= 0.999 ? 10 : share > 0 ? Math.max(1, Math.min(9, Math.floor(share * 10))) : 0;
        const at = { position: 'absolute' as const, left: (GOAL.x + GOAL.juzs * Math.sin(a)) * k - size / 2, top: (GOAL.y - GOAL.juzs * Math.cos(a)) * k - size / 2, width: size, height: size };
        const ringed = i === current || (petals < 10 && (held?.[i] ?? 0) > 0);
        return <View key={i} style={at}>
          {petals > 0 && <Leaf order={i} style={StyleSheet.absoluteFill}><Picture source={pictures.rosette.gold[petals - 1]} /></Leaf>}
          {ringed && <View style={{ position: 'absolute', left: -1, top: -1, right: -1, bottom: -1, borderRadius: size, borderWidth: i === current ? 2 : 1.2, borderColor: foil }} />}
        </View>;
      })}
    </View>
    <View style={box(juzs ? { x: GOAL.x - GOAL.opening / 2, y: GOAL.y - GOAL.opening / 2, width: GOAL.opening, height: GOAL.opening } : GOAL.frame)}>{children}</View>
    {panel && <View style={box(GOAL.panel)}>{panel}</View>}
  </View>;
}
/** A goal's binding opened out, as it was made: its size, the medallion or the title frame in the middle of its front board, and the room within its back board's frame. */
export const BINDING = { width: 430, height: 236, medallion: { x: 66, y: 77, width: 70, height: 70 }, title: { x: 47, y: 86, width: 108, height: 52 }, board: { x: 233, y: 30, width: 167, height: 164 } } as const;
export type BindingKind = keyof typeof bindings;
const laidOf = (value: number, pieces: number) => value >= 1 ? pieces : value > 0 ? Math.max(1, Math.min(pieces - 1, Math.round(value * pieces))) : 0;
/**
 * A goal as a binding opened out flat: on the left its front board, tooled in the pattern of its
 * kind and gilded from the spine as far as `value`; on the right its back board, plain within a gold
 * frame. `children` lie in the front board's medallion, or in the title frame of a surah's.
 */
export function Binding({ kind, width, value, palette: p, children }: { kind: BindingKind; width: number; value: number; palette: ReaderPalette; children?: ReactNode }) {
  const k = width / BINDING.width, { leather } = gild(p), { pictures: set, fixed, slices } = bindings[kind], box = kind === 'recurring' ? BINDING.title : BINDING.medallion;
  const laid = laidOf(value, slices.length);
  const at = ({ x, y, w, h }: { x: number; y: number; w: number; h: number }): ViewStyle => ({ position: 'absolute', left: x * k, top: y * k, width: w * k, height: h * k });
  return <View style={[ltr, { width, height: BINDING.height * k }]}>
    <View {...hidden} style={StyleSheet.absoluteFill}>
      <Picture source={set.skin} tint={leather.base} />
      <Relief pair={set} material={leather} />
      <View style={at(fixed)}><Picture source={fixed.source} /></View>
      {slices.map((piece, i) => i < laid && <Leaf key={i} order={i} style={at(piece)}><Picture source={piece.source} /></Leaf>)}
    </View>
    <View style={{ position: 'absolute', left: box.x * k, top: box.y * k, width: box.width * k, height: box.height * k, alignItems: 'center', justifyContent: 'center', direction: 'rtl' }}>{children}</View>
  </View>;
}
/** A small closed mushaf, tooled in the pattern of its kind and gilded all over, or from the right as far as `value`: a goal's mark beside its name, a riwayah, a mushaf on the phone. */
export function Volume({ kind, width, value = 1, palette: p }: { kind: VolumeKind; width: number; value?: number; palette: ReaderPalette }) {
  const k = width / VOLUME.width, { leather } = gild(p), { pictures: set, edges, slices } = volumes[kind], laid = laidOf(value, slices.length);
  return <View {...hidden} style={[ltr, { width, height: VOLUME.height * k }]}>
    <Picture source={set.skin} tint={leather.base} />
    <Relief pair={set} material={leather} />
    {[edges, ...slices.slice(0, laid)].map(({ source, x, y, w, h }, i) => <View key={i} style={{ position: 'absolute', left: x * k, top: y * k, width: w * k, height: h * k }}><Picture source={source} /></View>)}
  </View>;
}
const VOLUME = { width: 260, height: 328 };
export type VolumeKind = keyof typeof volumes;
/** A piece of gold settling into its place, one after another from the right. */
function Leaf({ order, style, children }: { order: number; style: ViewStyle; children: ReactNode }) {
  const [settled] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const animation = Animated.timing(settled, { toValue: 1, delay: 120 + order * 45, duration: 420, useNativeDriver: Platform.OS !== 'web' });
    animation.start();
    return () => animation.stop();
  }, [settled, order]);
  return <Animated.View style={[style, { opacity: settled }]}>{children}</Animated.View>;
}

/** The adhkar's medallion, as it was made: its size with the shadow it casts, and its window. */
export const SHAMSA = { size: 382, foot: 360, window: 184 } as const;
/**
 * The adhkar's medallion: a sunburst of rays tooled round a corded window, gilded part by part from
 * the top toward the right as far as `value`. `children` lie in its window.
 */
export function Shamsa({ width, value, palette: p, children }: { width: number; value: number; palette: ReaderPalette; children: ReactNode }) {
  const k = width / SHAMSA.size, { leather } = gild(p), laid = laidOf(value, adhkarSlices.length), window = SHAMSA.window * k;
  const at = ({ x, y, w, h }: { x: number; y: number; w: number; h: number }): ViewStyle => ({ position: 'absolute', left: x * k, top: y * k, width: w * k, height: h * k });
  return <View style={[ltr, { width, height: width, alignItems: 'center', justifyContent: 'center' }]}>
    <View {...hidden} style={StyleSheet.absoluteFill}>
      <Picture source={pictures.adhkar.skin} tint={leather.base} />
      <Relief pair={pictures.adhkar} material={leather} />
      <View style={at(adhkarCord)}><Picture source={adhkarCord.source} /></View>
      {adhkarSlices.map((piece, i) => i < laid && <Leaf key={i} order={i / 2} style={at(piece)}><Picture source={piece.source} /></Leaf>)}
    </View>
    <View style={{ width: window, height: window, alignItems: 'center', justifyContent: 'center', direction: 'rtl' }}>{children}</View>
  </View>;
}

/** A door, as it was made: its size without the shadow round it, that shadow's room, and in the opening of its arch where words have its full width. */
export const DOOR = { width: 200, height: 430, shadow: 14, opening: { x: 31, y: 108, width: 138, height: 286 } } as const;
/** A tall door of tooled leather: a lobed arch, the corners over it filled with gilded strapwork, a cord of gold round it all. `children` stand in its opening. */
export function Door({ width, palette: p, children }: { width: number; palette: ReaderPalette; children: ReactNode }) {
  const k = width / DOOR.width, { leather } = gild(p), { opening, shadow } = DOOR;
  return <View style={[ltr, { width, height: DOOR.height * k }]}>
    <View {...hidden} style={{ position: 'absolute', left: -shadow * k, right: -shadow * k, top: -shadow * k, bottom: -shadow * k }}>
      <Picture source={pictures.door.skin} tint={leather.base} />
      <Relief pair={pictures.door} material={leather} />
      <Picture source={pictures.door.gold} />
    </View>
    <View style={{ position: 'absolute', left: opening.x * k, top: opening.y * k, width: opening.width * k, height: opening.height * k, direction: 'rtl' }}>{children}</View>
  </View>;
}

/** How much of its picture the star of a seal takes. */
const SEAL = 108 / 130;
/** An eight-pointed star struck in leather with a gilded edge, gold all over once it is `on`; `size` from point to point. */
export function Seal({ size, on, palette: p, children }: { size: number; on: boolean; palette: ReaderPalette; children: ReactNode }) {
  const { leather } = gild(p), out = -(size / SEAL - size) / 2;
  return <View style={[ltr, { width: size, height: size, alignItems: 'center', justifyContent: 'center' }]}>
    <View {...hidden} style={{ position: 'absolute', left: out, right: out, top: out, bottom: out }}>
      <Picture source={pictures.seal.skin} tint={leather.base} />
      <Relief pair={pictures.seal} material={leather} />
      <Picture source={on ? pictures.seal.full : pictures.seal.gold} />
    </View>
    {children}
  </View>;
}

/** A figure of solid gold lying on the leather, its shadow under it: a microphone, an open mushaf with a question, headphones. */
export function Figure({ name, size, style }: { name: keyof typeof pictures.emblems; size: number; style?: StyleProp<ViewStyle> }) {
  const { gold, shade } = pictures.emblems[name];
  return <View {...hidden} style={[ltr, { width: size, height: size }, style]}><Picture source={shade} tint="#000000" /><Picture source={gold} /></View>;
}

/** The misbaha, as it was made: its size, how far down its loop lies in it, and how large a stone is. */
export const MISBAHA = { width: 290, height: 446, down: 4, stone: 11.51 } as const;
/**
 * The misbaha: polished stones of the theme's jewel on a silk cord, with gold spacers, imam and cap
 * and a silk tassel. `beads` are where its stones lie; the first `counted` of them are gold.
 */
export function Misbaha({ width, beads, counted, palette: p }: { width: number; beads: readonly { x: number; y: number }[]; counted: number; palette: ReaderPalette }) {
  const k = width / MISBAHA.width, { enamel, leather, foil } = gild(p), r = MISBAHA.stone * k, last = beads[counted - 1], { misbaha } = pictures;
  const at = ({ x, y }: { x: number; y: number }, half: number): ViewStyle => ({ position: 'absolute', left: x * k - half, top: (y + MISBAHA.down) * k - half, width: half * 2, height: half * 2 });
  return <View {...hidden} style={[ltr, { width, height: MISBAHA.height * k }]}>
    <Picture source={misbaha.stones} tint={enamel.base} />
    <Picture source={misbaha.silk} tint={leather.base} />
    <Picture source={misbaha.shade} tint="#000000" />
    <Picture source={misbaha.light} tint="#FFFFFF" />
    <Picture source={misbaha.gold} />
    {last && <View style={[at(last, r + 6 * k), { borderRadius: r + 6 * k, backgroundColor: foil, opacity: 0.28 }]} />}
    {beads.slice(0, counted).map((bead, i) => <View key={i} style={at(bead, r * 2)}><Picture source={misbaha.bead} /></View>)}
  </View>;
}

/** The chest, as it was made: its size, its first volume at the top right, a volume, and from one to the next. */
export const CHEST = { width: 384, height: 458, x: 19, y: 19, volume: 66, pitch: 70, columns: 5 } as const;
/** Where a volume (from 0, right to left, row after row) stands in the chest. */
export const chestPlace = (i: number) => ({ x: CHEST.x + (CHEST.columns - 1 - i % CHEST.columns) * CHEST.pitch, y: CHEST.y + Math.floor(i / CHEST.columns) * CHEST.pitch });
/** The rabʿa: the thirty volumes in their inlaid chest, one pattern running across them, each gilded as far as its share in `values`. */
export function Chest({ width, values, palette: p, children }: { width: number; values: readonly number[]; palette: ReaderPalette; children?: ReactNode }) {
  const k = width / CHEST.width, { leather } = gild(p), v = CHEST.volume * k;
  return <View style={[ltr, { width, height: CHEST.height * k }]}>
    <View {...hidden} style={StyleSheet.absoluteFill}>
      <Picture source={pictures.chest.frame} />
      <Picture source={pictures.chest.skin} tint={leather.base} />
      <Relief pair={pictures.chest} material={leather} />
      {values.map((value, i) => {
        const steps = value >= 1 ? 5 : value > 0 ? Math.max(1, Math.min(4, Math.round(value * 5))) : 0, at = chestPlace(i);
        return steps > 0 && <View key={i} style={{ position: 'absolute', left: at.x * k, top: at.y * k, width: v, height: v, overflow: 'hidden' }}>
          <View style={{ position: 'absolute', left: -at.x * k, top: -at.y * k, width, height: CHEST.height * k }}>{pictures.chest.gold.slice(0, steps).map((source, step) => <Picture key={step} source={source} />)}</View>
        </View>;
      })}
    </View>
    {children}
  </View>;
}
/** A page's place on its cover seen close: the leaf has begun to lift there. */
export function Lens({ size, palette: p }: { size: number; palette: ReaderPalette }) {
  const { leather } = gild(p), r = size * 0.45;
  return <View {...hidden} style={[ltr, { width: size, height: size * 108 / 104 }]}>
    <View style={{ position: 'absolute', left: size / 2 - r, top: size / 2 - r, width: r * 2, height: r * 2, borderRadius: r, backgroundColor: leather.base }} />
    <Relief pair={pictures.lens} material={leather} /><Picture source={pictures.lens.gold} />
  </View>;
}
/** One of the thirty parts, bound on its own: its size as it was made, and the star its number lies in. */
const JUZ = { width: 230, height: 298, star: { x: 105.5, y: 142, size: 84 }, foot: 276 } as const;
/** A juz' as a mushaf is parted for reading together: a small volume with its number (`children`) in the star on its board. `marked`: a ribbon of silk is out at its foot. */
export function JuzVolume({ width, marked, palette: p, children }: { width: number; marked: boolean; palette: ReaderPalette; children: ReactNode }) {
  const k = width / JUZ.width, { leather } = gild(p), { star } = JUZ, box = star.size * k;
  return <View {...hidden} style={[ltr, { width, height: JUZ.height * k }]}>
    <Picture source={pictures.juz.skin} tint={leather.base} /><Relief pair={pictures.juz} material={leather} />
    {marked && <View style={{ position: 'absolute', left: 36 * k, top: JUZ.foot * k }}><Ribbon width={26 * k} height={50 * k} palette={p} /></View>}
    <Picture source={pictures.juz.gold} />
    <View style={{ position: 'absolute', left: star.x * k - box / 2, top: star.y * k - box / 2, width: box, height: box, alignItems: 'center', justifyContent: 'center' }}>{children}</View>
  </View>;
}
/** A ribbon of silk, its end cut to a swallow's tail; only its outline, in gold, while it marks nothing (`on` false). */
export function Ribbon({ width: w, height: h, on = true, palette: p }: { width: number; height: number; on?: boolean; palette: ReaderPalette }) {
  const { silk } = gild(p), notch = h - w * 0.42;
  return <Svg width={w} height={h} aria-hidden>
    <Path d={`M 0.8 ${on ? 0 : -2} H ${w - 0.8} V ${h - 1} L ${w / 2} ${notch} L 0.8 ${h - 1} Z`} fill={on ? silk.base : 'none'} stroke={on ? 'none' : withAlpha(p.ornament, 0.75)} strokeWidth={1.3} />
    {on && <Path d={`M ${w * 0.22} 0 V ${h - w * 0.24} M ${w * 0.78} 0 V ${h - w * 0.24}`} stroke={silk.light} strokeOpacity={0.4} strokeWidth={0.8} />}
  </Svg>;
}
/** The finished mushaf, gilded whole, its ribbon out at the foot; it lies on the walnut. */
export function Book({ width, palette: p }: { width: number; palette: ReaderPalette }) {
  const { leather, silk } = gild(p);
  return <View {...hidden} style={[ltr, { width, height: width * 516 / 342 }]}>
    <Picture source={pictures.book.skin} tint={leather.base} /><Picture source={pictures.book.silk} tint={silk.base} />
    <Relief pair={pictures.book} material={leather} /><Picture source={pictures.book.gold} />
  </View>;
}
