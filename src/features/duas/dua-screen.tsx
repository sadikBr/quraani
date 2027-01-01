import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { ArabicText as Text } from '@/components/arabic-text';
import { page, PageBar } from '@/components/craft/page';
import { LeatherBand } from '@/components/gilding/boards';
import { sheetLine } from '@/components/gilding/sheet';
import { Alert, Button, Empty } from '@/components/ui';
import { LettersMark, OnGround, TextSizeBar } from '@/features/adhkar/adhkar-session-screen';
import { dismissClipError, stopClip, toggleClip, useClip } from '@/features/adhkar/audio';
import { DhikrText } from '@/features/adhkar/dhikr-text';
import { HeadButton } from '@/features/adhkar/gilded-adhkar';
import { TEXT_SCALES } from '@/features/adhkar/progress';
import { useAdhkar } from '@/features/adhkar/provider';
import { shareText } from '@/features/halaqat/invite';
import { gild } from '@/features/quran-reader/gilding';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { t } from '@/i18n';
import { situationOf, type Dua } from './duas';

/** What is said in one situation: its name on the leather, then each dua whole, when and how often it is said, where it is from, and what hears or shares it. */
export function DuaScreen() {
  const { palette: p } = useReadingPreferences();
  const { id } = useLocalSearchParams<{ id?: string }>(), found = situationOf(id);
  const { state, setTextSize } = useAdhkar(), clip = useClip();
  const [sizing, setSizing] = useState(false), [copied, setCopied] = useState(false);
  useEffect(() => () => { stopClip(); dismissClipError(); }, []);
  const share = async (dua: Dua) => setCopied(await shareText(t('duas.shared', { text: dua.text, from: dua.from })) === 'copied');
  const scale = TEXT_SCALES[state.textSize] ?? 1;
  return <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: p.background }}>
    <PageBar open={!!found} title={found?.group.title ?? t('duas.title')} back={{ label: t('common.back'), onPress: () => router.canGoBack() ? router.back() : router.replace('/duas') }} palette={p}
      actions={found && <OnGround render={(on) => <HeadButton label={t('adhkar.session.textSize')} expanded={sizing} onPress={() => setSizing((open) => !open)} palette={on}><LettersMark color={sizing ? on.ornament : on.foreground} /></HeadButton>} />} />
    {!found ? <View style={page.content}><Empty icon="alert" palette={p} title={t('duas.missing')} description={t('duas.missingDetail')} /></View> : <>
      <LeatherBand palette={p} style={{ paddingTop: 0 }}>
        <Text accessibilityRole="header" style={{ color: gild(p).foil, fontSize: 25, lineHeight: 42, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{found.situation.title}</Text>
        {sizing && <OnGround render={(on) => <TextSizeBar step={state.textSize} palette={on} onChange={setTextSize} />} />}
      </LeatherBand>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[page.content, { paddingTop: 8, gap: 0 }]}>
        {clip.error && <Alert variant="destructive" palette={p}>{t('adhkar.audio.error')}</Alert>}
        {copied && <Alert icon="check" palette={p}>{t('duas.copied')}</Alert>}
        {found.situation.items.map((dua, i, all) => <DuaText key={dua.key} dua={dua} scale={scale} last={i === all.length - 1}
          clip={clip.id === dua.audio && dua.audio !== undefined ? clip.loading ? 'loading' : 'playing' : undefined} onShare={() => void share(dua)} palette={p} />)}
      </ScrollView>
    </>}
  </SafeAreaView>;
}

function DuaText({ dua, scale, last, clip, onShare, palette: p }: { dua: Dua; scale: number; last: boolean; clip?: 'loading' | 'playing'; onShare: () => void; palette: ReaderPalette }) {
  // What is told before the words it leads to goes with them, with no line between.
  const leads = dua.guide && dua.text.endsWith(':');
  const count = dua.count ? t('duas.times', { count: dua.count }) : '';
  return <View style={{ paddingTop: 16, paddingBottom: leads ? 0 : 12, gap: 8, borderColor: sheetLine(p), borderBottomWidth: last || leads ? 0 : 1 }}>
    {dua.guide ? <Text style={{ color: p.foreground, fontSize: Math.round(18 * scale), lineHeight: Math.round(33 * scale), fontFamily: 'ReaderNaskh' }}>{dua.text}</Text> : <>
      {(!!dua.note || !!count) && <Text style={{ color: p.ornament, fontSize: 15, lineHeight: 24, fontWeight: '600' }}>{[dua.note, count].filter(Boolean).join(t('common.listSeparator'))}</Text>}
      <DhikrText text={dua.text} size={Math.round(23 * scale)} color={p.foreground} ornament={p.ornament} justified={{ hiddenColor: p.background }} />
    </>}
    {!leads && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 40 }}>
      <Text style={{ flex: 1, color: p.mutedForeground, fontSize: 14, lineHeight: 21 }}>{dua.from}</Text>
      {clip === 'loading' && <ActivityIndicator size="small" color={p.ornament} />}
      {dua.audio !== undefined && <Button variant="ghost" icon={clip ? 'pause' : 'headphones'} label={clip ? t('adhkar.audio.stop') : t('adhkar.audio.listen')} palette={p} onPress={() => toggleClip(dua.audio!)} />}
      {!dua.guide && <Button variant="ghost" icon="share" label={t('duas.share')} palette={p} onPress={onShare} />}
    </View>}
  </View>;
}
