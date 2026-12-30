import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { ArabicText as Text } from '@/components/arabic-text';
import { MetalContext } from '@/components/gilding/context';
import { claspPath } from '@/components/gilding/metal';
import { COVER, Picture } from '@/components/gilding/pieces';
import { pictures } from '@/components/gilding/pictures';
import { cardHeight } from '@/features/quran-reader/components/reading/theme-card';
import { METALS, metals, type Metal } from '@/features/quran-reader/gilding';
import { useQuranFont } from '@/features/quran-reader/hooks/use-quran-font';
import { calligraphyStyle, surahNameGlyph } from '@/features/quran-reader/utils/reader-typography';

// The layers of a theme's card, for a theme the user makes: each is tinted in the app (`theme_layers.py`).
const W = 172, c = W / COVER.width, H = cardHeight(W), r = COVER.window.radius * c, CW = W * 0.56, CH = 27, CT = -10 * c + COVER.height * c - 21 * c - 6;
const Hung = ({ children }: { children: ReactNode }) => <View style={{ position: 'absolute', direction: 'ltr', left: 0, top: -10 * c, width: W, height: COVER.height * c }}>{children}</View>;
const At = ({ children }: { children: ReactNode }) => <Svg width={CW} height={CH + 6} style={{ position: 'absolute', left: (W - CW) / 2, top: CT }}>{children}</Svg>;
function Top({ metal }: { metal: Metal }) {
  const m = METALS[metal];
  return <MetalContext.Provider value={metal}><Hung><Picture source={(pictures.cover as unknown as { half: number }).half} /></Hung>
    <At><Defs><LinearGradient id={`rim${metal}`} x1="0" y1="0" x2="0" y2="1">{m.rim.map(([o, k]) => <Stop key={o} offset={o} stopColor={k} />)}</LinearGradient>
      <LinearGradient id={`g${metal}`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.16} /><Stop offset="0.45" stopColor="#FFFFFF" stopOpacity={0} /><Stop offset="0.46" stopColor="#000000" stopOpacity={0} /><Stop offset="1" stopColor="#000000" stopOpacity={0.32} /></LinearGradient></Defs>
      {[4.5, 3, 1.6].map((y, i) => <Path key={y} fillRule="evenodd" d={`${claspPath(CW, CH)} ${claspPath(CW, CH, 2)}`} transform={`translate(0 ${y})`} fill="#000000" fillOpacity={0.1 + i * 0.05} />)}
      <Path fillRule="evenodd" d={`${claspPath(CW, CH)} ${claspPath(CW, CH, 2)}`} fill={`url(#rim${metal})`} />
      <Path fillRule="evenodd" d={`${claspPath(CW, CH, 2)} ${claspPath(CW, CH, 2.9)}`} fill="#000000" fillOpacity={0.5} />
      <Path d={claspPath(CW, CH, 2.9)} fill={`url(#g${metal})`} />
    </At>
    <View style={{ position: 'absolute', right: 12, top: CT + CH + 9, width: 24, height: 24 }}><Picture source={pictures.rosette.gold[9]} /></View>
  </MetalContext.Provider>;
}
export default function Bake() {
  const { loaded } = useQuranFont();
  const layers: [string, ReactNode][] = [
    ['skin', <Hung key="a"><Picture source={pictures.cover.skin} tint="#FFFFFF" /></Hung>], ['shade', <Hung key="a"><Picture source={pictures.cover.shade} tint="#FFFFFF" /></Hung>], ['light', <Hung key="a"><Picture source={pictures.cover.light} tint="#FFFFFF" /></Hung>],
    ['name', <Hung key="a"><View style={{ position: 'absolute', left: COVER.window.x * c - r, top: COVER.window.y * c - r, width: r * 2, height: r * 2, alignItems: 'center', justifyContent: 'center', direction: 'rtl' }}>{loaded && <Text style={[calligraphyStyle(46 * c), { color: '#FFFFFF', textAlign: 'center' }]}>{surahNameGlyph(18)}</Text>}</View></Hung>],
    ['clasp', <At key="a"><Path d={claspPath(CW, CH, 1)} fill="#FFFFFF" /></At>], ...metals.map((m): [string, ReactNode] => [m, <Top key={m} metal={m} />]),
  ];
  return <ScrollView style={{ backgroundColor: 'transparent' }}><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{layers.map(([id, layer]) => <View key={id} nativeID={`layer-${id}`} style={{ width: W, height: H, overflow: 'hidden' }}>{layer}</View>)}</View></ScrollView>;
}
