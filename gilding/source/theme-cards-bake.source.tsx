import { ScrollView, View } from 'react-native';
import { ThemeCard, cardHeight } from '@/features/quran-reader/components/reading/theme-card';
import { gildedPalette, metals } from '@/features/quran-reader/gilding';
import { readerThemes, type ReaderThemeId } from '@/features/quran-reader/theme';
export default function Bake() {
  return <ScrollView><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{(Object.keys(readerThemes) as ReaderThemeId[]).flatMap((id) => metals.map((metal) => <View key={id + metal} nativeID={`${id}-${metal}`} style={{ width: 172, height: cardHeight(172) }}><ThemeCard width={172} palette={gildedPalette(readerThemes[id], metal)} /></View>))}</View></ScrollView>;
}
