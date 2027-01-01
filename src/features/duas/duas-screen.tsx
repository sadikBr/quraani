import { useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { page, Section } from '@/components/craft/page';
import { KeyboardRoom } from '@/components/keyboard-room';
import { Line, Under, WordButton } from '@/components/gilding/lines';
import { IconSeal } from '@/components/gilding/sheet';
import { LibraryEmpty, LibraryHead, LibrarySearch } from '@/features/quran-reader/components/ui/library-chrome';
import { readerLayout } from '@/features/quran-reader/design';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { t } from '@/i18n';
import { groupIcons, groups, opening, searchDuas, type GroupId, type Situation } from './duas';

/** Stars to a line. */
const ACROSS = 5;

/** «أدعية المواقف»: a search, then the kinds of situations as stars, and under them those of the one chosen. */
export function DuasScreen() {
  const { palette: p } = useReadingPreferences();
  const [query, setQuery] = useState(''), [chosen, setChosen] = useState<GroupId>('home');
  const found = useMemo(() => searchDuas(query), [query]);
  const group = groups.find((g) => g.id === chosen)!;
  const width = Math.min(useWindowDimensions().width, readerLayout.maxWidth) - 32, star = Math.min(58, Math.floor(width / ACROSS) - 12);
  return <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: p.background }}>
    <LibraryHead title={t('duas.title')} palette={p}>
      <LibrarySearch value={query} onChange={setQuery} label={t('duas.search')} placeholder={t('duas.placeholder')} palette={p} />
    </LibraryHead>
    <KeyboardRoom>
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'web' ? 'none' : 'on-drag'} contentContainerStyle={[page.content, { paddingTop: 18, gap: 18 }]}>
        {found ? found.length ? <Section title={t('duas.found', { count: found.length })} palette={p} style={{ gap: 0 }}><Situations of={found} /></Section>
          : <LibraryEmpty title={t('duas.none')} description={t('duas.noneDetail')} icon="search" palette={p}><WordButton icon="restore" palette={p} onPress={() => setQuery('')}>{t('common.clearSearch')}</WordButton></LibraryEmpty>
          : <>
            <View accessibilityRole="radiogroup" accessibilityLabel={t('duas.groups')} style={s.groups}>
              {groups.map(({ id, title }) => <Pressable key={id} accessibilityRole="radio" accessibilityLabel={title} accessibilityState={{ checked: id === chosen }} aria-checked={id === chosen} onPress={() => setChosen(id)}
                style={({ pressed }) => [s.group, { opacity: pressed ? 0.6 : 1 }]}>
                <IconSeal icon={groupIcons[id]} on={id === chosen} size={star} palette={p} />
                <Text numberOfLines={1} maxFontSizeMultiplier={1.15} style={{ color: p.foreground, fontSize: 14, lineHeight: 20, fontWeight: id === chosen ? '700' : '500', textAlign: 'center' }}>{t(`duas.short.${id}`)}</Text>
              </Pressable>)}
            </View>
            <Section title={group.title} palette={p} style={{ gap: 0 }}><Situations of={group.situations} /></Section>
          </>}
        <Under palette={p}>{t('duas.source')}</Under>
      </ScrollView>
    </KeyboardRoom>
  </SafeAreaView>;
}

function Situations({ of }: { of: readonly Situation[] }) {
  const { palette: p } = useReadingPreferences();
  return <View>{of.map((situation, i) => <Line key={situation.id} role="link" title={situation.title} detail={opening(situation)} lines={1} label={situation.title} last={i === of.length - 1}
    onPress={() => router.push({ pathname: '/duas/[id]', params: { id: situation.id } })} palette={p} />)}</View>;
}

const s = StyleSheet.create({
  groups: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 14 },
  group: { width: `${100 / ACROSS}%`, alignItems: 'center', gap: 6, paddingHorizontal: 2 },
});
