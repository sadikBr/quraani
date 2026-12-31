import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { Seal } from '@/components/gilding/pieces';
import { t } from '@/i18n';
import type { ReaderPalette } from '../../theme';
import { gild } from '../../gilding';
import { useReadingPreferences } from '../../state/reading-preferences-provider';
import type { WarshScript } from '../../utils/quran-script';
import { readerFontLabel, readerFontStep, readerFontSteps, snapReaderFontSize } from '../../utils/reader-typography';
import { tajweedColor } from '../../utils/tajweed';
import { ReaderFontSlider } from './reader-font-slider';
import { ChoiceLine, SwitchLine } from './settings-ui';
import { TextPreview } from './text-preview';
import { WarshTajweedLegend } from './warsh-tajweed-legend';

const SCRIPTS: readonly WarshScript[] = ['maghribi', 'mashriqi'];
const toSize = (step: number) => readerFontSteps[Math.max(0, Math.min(readerFontSteps.length - 1, Math.round(step)))];

/**
 * How the Quran text looks: a passage written on the page as the reader would set it, then what
 * shapes it: its size, spacing and layout, the letters (Warsh) and the tajweed colours. On a wide screen the passage lies beside them.
 */
export function QuranTextSettings({ palette: p }: { palette: ReaderPalette }) {
  const { preferences, update, dark } = useReadingPreferences();
  const { textLayout, riwayah, warshScript, spacious, fontSize, tajweed, tajweedRules } = preferences;
  // A size being dragged shows in the preview at once and is saved on release, so the reader and
  // storage don't update on every gesture event. A change made elsewhere still wins.
  const [draft, setDraft] = useState({ saved: fontSize, size: snapReaderFontSize(fontSize) });
  if (draft.saved !== fontSize) setDraft({ saved: fontSize, size: snapReaderFontSize(fontSize) });
  const step = readerFontStep(draft.size);
  const [wide, setWide] = useState(false);
  const slider = <ReaderFontSlider value={readerFontStep(fontSize)} previewValue={step} palette={p}
            onPreview={(next) => setDraft({ saved: fontSize, size: toSize(next) })}
            onCommit={(next) => { const size = toSize(next); if (size !== fontSize) update({ fontSize: size }); }} />;
  return <View onLayout={(event) => setWide(event.nativeEvent.layout.width >= 620)} style={[styles.body, wide && styles.wide]}>
    <View style={[{ gap: 6 }, wide && { flex: 1.15, minWidth: 0 }]}>
      <TextPreview palette={p} fontSize={draft.size} spacious={spacious} textLayout={textLayout} />
      <View>
        <View style={styles.size}>
          <Text style={{ color: p.foreground, fontSize: 19, lineHeight: 31, fontFamily: 'ReaderNaskhBold' }}>{t('settings.fontSize.label')}</Text>
          <Text accessibilityLiveRegion="polite" style={{ color: p.ornament, fontSize: 17, lineHeight: 29, fontFamily: 'ReaderNaskhBold' }}>{readerFontLabel(step)}</Text>
        </View>
        {slider}
      </View>
    </View>
    <View style={wide ? { flex: 1 } : undefined}>
      <ChoiceLine icon="lines" title={t('settings.textComfort.lineSpacing')} value={spacious ? 'spacious' : 'normal'} onChange={(value) => update({ spacious: value === 'spacious' })} palette={p}
        options={[{ value: 'normal', label: t('settings.textComfort.spacing.normal') }, { value: 'spacious', label: t('settings.textComfort.spacing.spacious') }]} />
      <ChoiceLine icon="index" title={t('settings.textLayout.title')} label={t('settings.textLayout.label')} value={textLayout} onChange={(value) => update({ textLayout: value })} palette={p}
        options={[{ value: 'ayah', label: t('settings.textLayout.ayah') }, { value: 'flowing', label: t('settings.textLayout.flowing') }]} />
      {riwayah === 'warsh' && <ChoiceLine icon="pencil" title={t('settings.warshScript.title')} detail={t(`settings.warshScript.${warshScript}.detail`)} value={warshScript} onChange={(value) => update({ warshScript: value })} palette={p}
        options={SCRIPTS.map((script) => ({ value: script, label: t(`settings.warshScript.${script}.label`) }))} />}
      {riwayah === 'warsh' && <SwitchLine icon="layers" title={t('settings.mode.thumun.label')} detail={t('settings.mode.thumun.detail', { count: 480 })} checked={preferences.thumunPages} onChange={(thumunPages) => update({ thumunPages })} palette={p} />}
      <TajweedLine last={!tajweed} palette={p} />
      {tajweed && <SwitchLine icon="info" title={t('settings.tajweed.rules')} detail={t('settings.tajweed.rulesDetail')} checked={tajweedRules} onChange={(value) => update({ tajweedRules: value })} last={riwayah !== 'warsh'} palette={p} />}
      {riwayah === 'warsh' && tajweed && <WarshTajweedLegend palette={p} dark={dark} />}
    </View>
  </View>;
}

/** The tajweed colours, on or off. */
export function TajweedLine({ last, palette: p }: { last: boolean; palette: ReaderPalette }) {
  const { preferences: { tajweed, riwayah }, update } = useReadingPreferences();
  return <SwitchLine leading={<TajweedInks on={tajweed} palette={p} />} title={t('settings.tajweed.title')} detail={riwayah === 'warsh' ? t('settings.tajweed.warshDetail') : t('settings.tajweed.hafsDetail')}
    checked={tajweed} onChange={(value) => update({ tajweed: value })} last={last} palette={p} />;
}

/** The tajweed line's star: three strokes in the tajweed colours themselves (a madd, a ghunna, a qalqala). */
function TajweedInks({ on, palette: p }: { on: boolean; palette: ReaderPalette }) {
  const night = !on && gild(p).hide === '#FFFFFF';
  return <Seal size={46} on={on} palette={p}><View style={styles.inks}>
    {['madda_normal', 'ghn', 'qlq'].map((rule, i) => <View key={rule} style={{ width: 3.6, height: 9 + i * 3, borderRadius: 2, backgroundColor: tajweedColor(rule, night, p.foreground) }} />)}
  </View></Seal>;
}

const styles = StyleSheet.create({
  body: { gap: 10 }, wide: { flexDirection: 'row', alignItems: 'flex-start', gap: 24 },
  size: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  inks: { flexDirection: 'row', alignItems: 'center', gap: 2.6 },
});
