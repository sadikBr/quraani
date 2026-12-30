import { darkHead, gild } from '@/features/quran-reader/gilding';
import { useEffect, useRef, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Sharing from 'expo-sharing';
import { ActivityIndicator, Image, PixelRatio, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArabicText as Text } from '@/components/arabic-text';
import { SwitchMark } from '@/components/ui';
import { ClaspButton } from '@/components/gilding/boards';
import { Line } from '@/components/gilding/lines';
import { Plate } from '@/components/gilding/metal';
import { LeatherFoot } from '@/components/gilding/sheet';
import { boardHeight, SmallBoard } from '@/components/gilding/board';
import { page, PageBar, Section } from '@/components/craft/page';
import type { Ayah } from '@/lib/quranpedia/types';
import { useReaderContent } from '../../hooks/use-reader-content';
import { useQuranFont } from '../../hooks/use-quran-font';
import { useReadingPreferences } from '../../state/reading-preferences-provider';
import { quranpedia } from '../../services/reader-service';
import { prepareAyahCard, type PreparedAyahCard } from '../../services/ayah-card-export';
import { parallelAyahs } from '../../utils/ayah-actions';
import { ayahCardThemes, cardColors, cardTranslation, type AyahCardFormat, type AyahCardTheme, type CardTranslation } from '../../utils/ayah-card';
import { Segments } from '../ui/reader-chrome';
import { ReaderButton } from '../reading/reader-button';
import { AyahShareCard } from './ayah-share-card';
import { readerElevation, readerLayout } from '../../design';
import type { ReaderPalette } from '../../theme';
import { formatList, t } from '@/i18n';
import { useBack } from '@/components/back';

/** The width the card is laid out at, so that the image made of it is 1080 pixels wide as it stands. The web makes its image at any scale. */
const FULL = Platform.OS === 'web' ? null : 1080 / PixelRatio.get();

/**
 * «بطاقة آية»: an ayah made into an image to send. The card first, as it will be sent; under it the
 * leather it is bound in (each a small copy of the card), its shape, and what it shows besides the
 * ayah; the button to share stays at the foot.
 */
export function ShareAyahScreen() {
  const { surah, ayah: number } = useLocalSearchParams<{ surah?: string; ayah?: string }>();
  const { content, loading, error, refresh } = useReaderContent();
  const { loaded: fontsLoaded, error: fontError } = useQuranFont();
  const { palette, dark } = useReadingPreferences();
  const back = useBack();
  const chapter = content?.data.quran.surahs.find((item) => item.number === Number(surah));
  const ayah = chapter?.ayahs.find((item) => item.ayahNumber === Number(number));
  return <SafeAreaView style={[styles.root, { backgroundColor: palette.background }]}>
    <StatusBar style={darkHead(palette, dark) ? 'light' : 'dark'} hidden={false} />
    <PageBar title={t('share.title')} back={back} palette={palette} />
    {loading || (!fontsLoaded && !fontError) ? <View style={styles.center}><ActivityIndicator color={palette.primary} accessibilityLabel={t('share.preparing')} /></View>
      : error || fontError || !ayah || !chapter ? <View style={[styles.center, { gap: 16, padding: 24 }]}>
        <Text accessibilityRole="alert" style={{ color: palette.destructive, textAlign: 'center' }}>{!error && !fontError ? t('share.notFound') : t('share.loadError')}</Text>
        {error && <ReaderButton palette={palette} onPress={refresh}>{t('common.retry')}</ReaderButton>}
      </View>
      : <CardDesigner key={`${ayah.surahNumber}:${ayah.ayahNumber}`} ayah={ayah} surahName={chapter.name} palette={palette} />}
  </SafeAreaView>;
}

function CardDesigner({ ayah, surahName, palette }: { ayah: Ayah; surahName: string; palette: ReaderPalette }) {
  const { width: windowWidth } = useWindowDimensions();
  const { hide } = gild(palette), leather = Math.min(62, Math.floor((Math.min(windowWidth, readerLayout.maxWidth) - 32) / 5) - EDGE * 2 - 4);
  const [theme, setTheme] = useState<AyahCardTheme>('app');
  const [format, setFormat] = useState<AyahCardFormat>('status');
  const [showBrand, setShowBrand] = useState(true);
  const [brandReady, setBrandReady] = useState(false);
  const [boardReady, setBoardReady] = useState('');
  const [language, setLanguage] = useState<'none' | 'fr' | 'en'>('none');
  const [revision, setRevision] = useState(0);
  const [translation, setTranslation] = useState<{ key: string; value: CardTranslation | null; error: boolean } | null>(null);
  const translationKey = `${language}:${revision}`;
  const translating = language !== 'none' && translation?.key !== translationKey;
  const translationError = language !== 'none' && translation?.key === translationKey && translation.error;
  const displayedTranslation = language !== 'none' && translation?.key === translationKey ? translation.value : null;
  const shown = Math.min(Math.max(180, windowWidth - 32), format === 'status' ? 280 : 358);
  const width = FULL ?? shown, scale = shown / width;
  const [height, setHeight] = useState(0);
  const card = useRef<View>(null);
  const [prepared, setPrepared] = useState<{ key: string; image: PreparedAyahCard } | null>(null);
  const [exportError, setExportError] = useState<{ message: string; retry: boolean } | null>(null);
  const [exportRevision, setExportRevision] = useState(0);
  const [sharing, setSharing] = useState(false);
  const [message, setMessage] = useState('');
  const exportKey = `${theme}${theme === 'app' ? palette.background : ''}:${format}:${showBrand}:${translationKey}:${width}:${height}:${exportRevision}`;
  const board = `${format}${exportRevision}`, pictures = boardReady === board && (!showBrand || brandReady);
  const ready = prepared?.key === exportKey && !translating && !translationError && pictures;
  const busy = useRef(false);

  useEffect(() => {
    if (language === 'none') return;
    let active = true;
    void Promise.all(parallelAyahs(ayah).map((number) => quranpedia.getTranslations(ayah.surahNumber, number, language)))
      .then((responses) => {
        const value = cardTranslation(responses.map((response) => response.data));
        if (active) setTranslation({ key: translationKey, value, error: !value });
      }).catch(() => { if (active) setTranslation({ key: translationKey, value: null, error: true }); });
    return () => { active = false; };
  }, [ayah, language, translationKey]);

  useEffect(() => {
    if (!height || translating || translationError || !pictures) return;
    let active = true;
    let image: PreparedAyahCard | undefined;
    // Let the latest font and layout commit before capturing, and coalesce edits.
    const timer = setTimeout(() => {
      requestAnimationFrame(() => {
        if (!active || !card.current) return;
        setExportError(null); setMessage('');
        void prepareAyahCard(card.current, width, height, `qarani-${ayah.surahNumber}-${ayah.ayahNumber}`)
          .then((result) => {
            if (!active) { result.dispose(); return; }
            image = result; setPrepared({ key: exportKey, image: result });
          }).catch(async () => {
            // Native export refuses to capture when the system cannot share files.
            // Retrying cannot change that, so say so instead of offering a retry.
            const unavailable = Platform.OS !== 'web' && !(await Sharing.isAvailableAsync().catch(() => true));
            if (!active) return;
            setExportError(unavailable ? { message: t('share.errors.unavailable'), retry: false }
              : { message: t('share.errors.image'), retry: true });
          });
      });
    }, 200);
    return () => { active = false; clearTimeout(timer); image?.dispose(); };
  }, [exportKey, height, width, translating, translationError, ayah, pictures]);

  const share = async () => {
    if (!ready || !prepared || busy.current) return;
    busy.current = true; setSharing(true); setMessage('');
    try {
      const result = await prepared.image.share();
      if (result === 'downloaded') setMessage(t('share.downloaded'));
    } catch (error) {
      if (!(error instanceof Error && error.name === 'AbortError')) setMessage(t('share.errors.share'));
    } finally { busy.current = false; setSharing(false); }
  };
  const leathers: { id: AyahCardTheme; label: string }[] = [{ id: 'app', label: t('share.color.app') }, ...(Object.keys(ayahCardThemes) as (keyof typeof ayahCardThemes)[]).map((id) => ({ id, label: ayahCardThemes[id].label }))];
  const failed = () => { setBrandReady(false); setBoardReady(''); setExportError({ message: t('share.errors.brand'), retry: true }); };

  return <>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={page.content}>
      {/* Always a native view: blocking touches while sharing makes it one, and unblocking
          would flatten it away again, which, with the content changing at the same time,
          crashed Android's renderer (a view inserted while it still had a parent). */}
      <View collapsable={false} pointerEvents={sharing ? 'none' : 'auto'} style={{ gap: 26 }}>
        <View style={{ alignItems: 'center', gap: 10 }}>
          {/* Laid out at the width of the image itself, and shown smaller: the image is made of the card as it was laid out. */}
          <View style={[{ width: shown, height: height * scale, direction: 'ltr' }, readerElevation(3, palette)]}>
            <View style={{ position: 'absolute', left: (shown - width) / 2, top: (height * scale - height) / 2, width, transform: [{ scale }], direction: 'rtl' }}>
              <AyahShareCard cardRef={card} ayah={ayah} surahName={surahName} colors={cardColors(theme, palette)} format={format}
                revision={exportRevision} onBoardReady={() => setBoardReady(board)} onBrandReady={() => setBrandReady(true)} onError={failed}
                showBrand={showBrand} translation={displayedTranslation} width={width} onLayout={(event) => setHeight(event.nativeEvent.layout.height)} />
            </View>
            {ready && <View pointerEvents="none" style={StyleSheet.absoluteFill}><Image testID="exported-ayah-card" source={{ uri: prepared.image.uri }} resizeMode="contain" accessible={false} style={StyleSheet.absoluteFill} /></View>}
          </View>
          {height > boardHeight(format, width, 0) + 2 && <Text style={{ color: palette.mutedForeground, fontSize: 14, lineHeight: 21, textAlign: 'center' }}>{t('share.preview.extended')}</Text>}
        </View>

        <Section title={t('share.color.title')} palette={palette}>
          <View accessibilityRole="radiogroup" accessibilityLabel={t('share.color.title')} style={styles.choices}>
            {leathers.map(({ id, label }) => <BoardChoice key={id} label={label} color={cardColors(id, palette).base} format={format} width={leather} selected={theme === id} palette={palette} onPress={() => setTheme(id)} />)}
          </View>
        </Section>

        <Section title={t('share.format.title')} palette={palette}>
          <View accessibilityRole="radiogroup" accessibilityLabel={t('share.format.title')} style={[styles.choices, { alignItems: 'flex-end' }]}>
            {(['status', 'square'] as const).map((value) => <BoardChoice key={value} label={t(`share.format.${value}`)} color={cardColors(theme, palette).base} format={value} width={value === 'status' ? 66 : 104} selected={format === value} palette={palette} onPress={() => setFormat(value)} />)}
          </View>
        </Section>

        <View>
          <Line title={t('share.showBrand')} role="switch" checked={showBrand} palette={palette} end={<SwitchMark checked={showBrand} palette={palette} />}
            onPress={() => { setBrandReady(false); setShowBrand(!showBrand); }} />
          <Line title={t('share.translation.add')} role="switch" checked={language !== 'none'} last palette={palette} end={<SwitchMark checked={language !== 'none'} palette={palette} />}
            onPress={() => setLanguage(language === 'none' ? 'fr' : 'none')} />
          {language !== 'none' && <View style={styles.translation}>
            <Segments palette={palette} value={language} onChange={setLanguage} options={[{ value: 'fr', label: t('common.languages.french') }, { value: 'en', label: t('common.languages.english') }]} />
            {translating ? <ActivityIndicator color={palette.primary} accessibilityLabel={t('share.translation.loading')} />
              : translationError ? <><Text accessibilityRole="alert" style={{ color: palette.destructive, fontSize: 14, lineHeight: 21 }}>{t('share.translation.error')}</Text><ReaderButton palette={palette} onPress={() => setRevision((value) => value + 1)}>{t('share.translation.reload')}</ReaderButton></>
              : <Text style={{ color: palette.mutedForeground, fontSize: 14, lineHeight: 21 }}>{t('share.translation.source', { source: displayedTranslation?.source ?? '' })} · {t('share.translation.parallel', { refs: formatList(parallelAyahs(ayah).map((n) => `${ayah.surahNumber}:${n}`)) })}</Text>}
          </View>}
        </View>
      </View>
    </ScrollView>
    <LeatherFoot palette={palette}>
      {!!message && <Text accessibilityLiveRegion="polite" style={{ color: hide, fontSize: 15, lineHeight: 23, textAlign: 'center' }}>{message}</Text>}
      {exportError && <Text accessibilityRole="alert" style={{ color: hide, fontSize: 15, lineHeight: 23, textAlign: 'center' }}>{exportError.message}</Text>}
      {exportError ? exportError.retry && <ClaspButton icon="sync" palette={palette} onPress={() => setExportRevision((value) => value + 1)} label={t('share.retryImage')} />
        : <ClaspButton icon="share" palette={palette} disabled={!ready || sharing} onPress={() => void share()}
          label={sharing ? t('share.sharing') : !ready && !translationError ? t('share.preparingImage') : prepared?.image.action === 'download' ? t('share.downloadImage') : t('share.shareImage')} />}
    </LeatherFoot>
  </>;
}

/** A leather to bind the card in or a shape to cut it to, shown as a small copy of it: the one chosen lies on a plate of gold. */
function BoardChoice({ label, color, format, width, selected, palette: p, onPress }: { label: string; color: string; format: AyahCardFormat; width: number; selected: boolean; palette: ReaderPalette; onPress: () => void }) {
  return <Pressable accessibilityRole="radio" accessibilityLabel={label} accessibilityState={{ checked: selected }} aria-checked={selected} onPress={onPress}
    style={({ pressed }) => [styles.choice, { opacity: pressed && !selected ? 0.75 : 1 }]}>
    <View style={{ padding: EDGE }}>
      {selected && <Plate radius={7} line={false} />}
      <View style={!selected && readerElevation(1, p)}><SmallBoard shape={format} width={width} color={color} /></View>
    </View>
    <Text numberOfLines={2} style={{ color: selected ? p.ornament : p.mutedForeground, fontSize: 14, lineHeight: 20, fontWeight: selected ? '700' : '400', textAlign: 'center' }}>{label}</Text>
  </Pressable>;
}
/** How much of the plate shows round the copy on it. */
const EDGE = 5;

const styles = StyleSheet.create({
  root: { flex: 1 }, center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  choices: { flexDirection: 'row', justifyContent: 'space-between' },
  choice: { flex: 1, minWidth: 0, alignItems: 'center', gap: 6 },
  translation: { gap: 10, paddingTop: 4, paddingBottom: 14 },
});
