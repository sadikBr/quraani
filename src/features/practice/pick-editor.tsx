import { memo, useEffect, useMemo, useState } from 'react';
import { Animated, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArabicText as Text } from '@/components/arabic-text';
import { Button, Tabs } from '@/components/ui';
import { withAlpha } from '@/features/quran-reader/colors';
import { gild } from '@/features/quran-reader/gilding';
import { readerLayout } from '@/features/quran-reader/design';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import type { PlanIndex } from '@/features/plans/engine';
import { spanCount } from '@/features/plans/memorization';
import type { AyahSpan } from '@/features/plans/types';
import { t } from '@/i18n';
import { Emblem } from '@/components/craft/art';
import { SheetTitle } from '@/components/craft/page';
import { ClaspButton, GoldEdge, LeatherTool, OnLeather } from '@/components/gilding/boards';
import { groundPalette, useGroundPalette } from '@/components/gilding/context';
import { ON_GOLD } from '@/components/gilding/metal';
import { Leather, Seal } from '@/components/gilding/pieces';
import { LeatherFoot } from '@/components/gilding/sheet';
import { scopeLabel } from './content';
import { DIAL_KINDS, dialUnits, initialFocus, toggleUnit, unitState, type DialKind, type DialUnit } from './dial';
import { EMBLEMS, MAX_PICK_NAME, type Emblem as EmblemName, type PracticePick } from './progress';
import { createFocusStore, RangeDial, useFocus, type FocusStore } from './range-dial';
import { rtlInput } from '@/lib/ui-text-alignment';

const newId = () => `p${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;

/**
 * Choosing a saved selection, on the dial (`RangeDial`): turned and tapped, or swept with a long
 * press. Below, what is chosen, a name and a mark to know it by, and saving (or removing it).
 */
export function PickEditor({ index, pick, memorized, helper, used, palette: p, onSave, onDelete, onClose }: {
  index: PlanIndex; pick: PracticePick | null; memorized: AyahSpan[]; helper: boolean;
  /** Marks already given to other selections: a new one takes the first left. */
  used: EmblemName[];
  palette: ReaderPalette; onSave: (pick: PracticePick) => void; onDelete: (id: string) => void; onClose: () => void;
}) {
  const [draft, setDraft] = useState<AyahSpan[]>(pick?.ranges ?? []);
  const [name, setName] = useState(pick?.name ?? '');
  const [emblem, setEmblem] = useState<EmblemName>(pick?.emblem ?? EMBLEMS.find((e) => !used.includes(e)) ?? EMBLEMS[0]);
  const [kind, setKind] = useState<DialKind>('surah');
  // The unit at the pointer: kept apart, so that turning the wheel redraws only what names it.
  const [focus] = useState(() => createFocusStore(initialFocus(dialUnits(index, 'surah'), pick?.ranges ?? [], helper ? [] : memorized)));
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const [removing, setRemoving] = useState(false);
  const units = useMemo(() => dialUnits(index, kind), [index, kind]);
  const juzStarts = useMemo(() => index.juzs.slice(0, -1), [index]);
  // One's own memorized portions, marked round the wheel; not when listening to someone else.
  const marks = useMemo(() => helper ? [] : memorized, [helper, memorized]);
  const ayahs = spanCount(draft);
  const summary = useMemo(() => ayahs ? `${scopeLabel(index, draft)} · ${t('practice.scope.ayahs', { count: ayahs })}` : t('practice.picks.empty'), [index, draft, ayahs]);
  const share = index.ayahs.length ? ayahs / index.ayahs.length : 0;
  const save = () => onSave({ id: pick?.id ?? newId(), name: name.trim().slice(0, MAX_PICK_NAME), emblem, ranges: draft });
  // The wheel is laid out once the editor has slid in (its many parts would hold up the slide),
  // then fades in.
  const [shown, setShown] = useState(false);
  const [fade] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const timer = setTimeout(() => {
      setShown(true);
      Animated.timing(fade, { toValue: 1, duration: 200, useNativeDriver: Platform.OS !== 'web' }).start();
    }, 260);
    return () => clearTimeout(timer);
  }, [fade]);

  return <Modal visible animationType="slide" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1, backgroundColor: p.background }} {...(Platform.OS === 'web' ? { dir: 'rtl' } : {})}>
        {/* The modal is drawn edge to edge, so the window does not shrink for the keyboard: the
            panel is lifted over it (where the window does shrink, there is no overlap to lift). */}
        <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
          <View style={{ flex: 1 }}>
            <Leather palette={p} style={{ top: -400 }} />
            <Header editing={!!pick} palette={p} onClose={onClose} />
            <View style={s.kinds}><OnLeather>
              <Tabs role="radio" palette={p} label={t('practice.dial.kindsLabel')} value={kind}
                onChange={(next) => { focus.set(initialFocus(dialUnits(index, next), draft, marks)); setKind(next); }}
                options={DIAL_KINDS.map((value) => ({ value, label: t(`practice.dial.kinds.${value}`) }))} />
            </OnLeather></View>
            {/* Laid out left to right, as the wheel is: the share stays in the left corner. */}
            <View style={{ flex: 1, direction: 'ltr' }} onLayout={(e) => { const { width, height } = e.nativeEvent.layout; if (!size || Math.abs(size.width - width) > 1 || Math.abs(size.height - height) > 1) setSize({ width, height }); }}>
              {/* Kept while the keyboard squeezes it, so it stays at the unit named below it. Always a
                  native view, so hiding it never flattens it away (see the goal creation screens). */}
              {size && shown && <View collapsable={false} style={{ opacity: size.height > 120 ? 1 : 0 }} pointerEvents={size.height > 120 ? 'auto' : 'none'}>
                <Animated.View style={{ opacity: fade }}>
                  <RangeDial key={kind} units={units} kind={kind} selected={draft} memorized={marks} juzStarts={juzStarts} focus={focus}
                    width={size.width} height={Math.max(size.height, 1)} palette={groundPalette(p, 'leather')} onChange={setDraft} />
                </Animated.View>
              </View>}
              {share > 0 && <View pointerEvents="none" aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={s.share}>
                <Text style={{ color: gild(p).foil, fontSize: 20, lineHeight: 28, fontFamily: 'ReaderNaskhBold' }}>{t('practice.dial.share', { value: Math.max(1, Math.round(share * 100)) })}</Text>
              </View>}
            </View>
          </View>
          <GoldEdge palette={p} />
          <FocusRow units={units} draft={draft} focus={focus} palette={p} onChange={setDraft} />
          <NameFields name={name} emblem={emblem} palette={p} onName={setName} onEmblem={setEmblem} />
          {/* As tall with nothing chosen: the wheel keeps its size, and its place under the finger. */}
          <LeatherFoot palette={p} style={s.foot}>
            <Text accessibilityLiveRegion="polite" numberOfLines={2} style={{ color: ayahs ? gild(p).hide : gild(p).hideMuted, fontSize: 16, lineHeight: 25, fontFamily: ayahs ? 'ReaderNaskhBold' : undefined, textAlign: 'center' }}>{summary}</Text>
            {(!!pick || ayahs > 0) && <View style={s.actions}>
              {pick && <View style={s.remove}><LeatherTool icon="trash" onPress={() => removing ? onDelete(pick.id) : setRemoving(true)} palette={p}>{removing ? t('practice.picks.confirmDelete') : t('practice.picks.delete')}</LeatherTool></View>}
              {ayahs > 0 && <ClaspButton label={t('practice.picks.save')} compact={!!pick} onPress={save} palette={p} />}
            </View>}
          </LeatherFoot>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </GestureHandlerRootView>
  </Modal>;
}

// The parts that do not change with what is chosen are drawn again only when their own props do:
// a choice on the wheel redraws the wheel and what counts it, not the whole editor.

const Header = memo(function Header({ editing, palette: p, onClose }: { editing: boolean; palette: ReaderPalette; onClose: () => void }) {
  return <OnLeather><View style={s.header}>
    <HeaderTitle title={editing ? t('practice.picks.edit') : t('practice.picks.new')} palette={p} onClose={onClose} />
  </View></OnLeather>;
});
function HeaderTitle({ title, palette, onClose }: { title: string; palette: ReaderPalette; onClose: () => void }) {
  return <SheetTitle title={title} subtitle={t('practice.dial.how')} palette={useGroundPalette(palette)} onClose={onClose} closeLabel={t('practice.picks.close')} />;
}

/** The name and the mark a selection is known by. */
const NameFields = memo(function NameFields({ name, emblem, palette: p, onName, onEmblem }: {
  name: string; emblem: EmblemName; palette: ReaderPalette; onName: (name: string) => void; onEmblem: (emblem: EmblemName) => void;
}) {
  const star = Math.min(40, Math.floor((Math.min(useWindowDimensions().width, readerLayout.maxWidth) - 32) / EMBLEMS.length) - 3);
  return <View style={s.panel}>
    <TextInput accessibilityLabel={t('practice.picks.nameLabel')} value={name} onChangeText={onName} placeholder={t('practice.picks.namePlaceholder')}
      placeholderTextColor={p.mutedForeground} maxLength={MAX_PICK_NAME} selectionColor={p.primary} returnKeyType="done"
      style={[s.input, { color: p.foreground, borderColor: withAlpha(p.ornament, 0.6) }]} />
    <View accessibilityRole="radiogroup" accessibilityLabel={t('practice.picks.emblemLabel')} style={s.emblems}>
      {EMBLEMS.map((e) => {
        const on = e === emblem;
        return <Pressable key={e} accessibilityRole="radio" accessibilityLabel={t(`practice.picks.emblems.${e}`)} accessibilityState={{ checked: on }} aria-checked={on}
          onPress={() => onEmblem(e)} hitSlop={3} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
          <Seal size={star} on={on} palette={p}><View><Emblem name={e} size={Math.round(star * 0.45)} color={on ? ON_GOLD : gild(p).foil} /></View></Seal>
        </Pressable>;
      })}
    </View>
  </View>;
});

/** The unit at the pointer, named, with a button to add or remove it. Drawn again alone as the wheel turns. */
function FocusRow({ units, draft, focus, palette: p, onChange }: { units: DialUnit[]; draft: AyahSpan[]; focus: FocusStore; palette: ReaderPalette; onChange: (draft: AyahSpan[]) => void }) {
  const at = useFocus(focus);
  const focused = units[at];
  if (!focused) return null;
  const state = unitState(draft, focused);
  return <View style={s.focus}>
    <View style={{ flex: 1, minWidth: 0 }}>
      <Text numberOfLines={1} style={{ color: p.foreground, fontSize: 15, fontWeight: '600' }}>{focused.label}</Text>
      <Text numberOfLines={1} style={{ color: p.mutedForeground, fontSize: 12 }}>
        {t('practice.scope.ayahs', { count: focused.end - focused.start })}{state === 'part' ? ` · ${t('practice.dial.partly')}` : ''}
      </Text>
    </View>
    <Button variant={state === 'full' ? 'outline' : 'secondary'} size="sm" palette={p} icon={state === 'full' ? 'close' : 'check'}
      onPress={() => onChange(toggleUnit(draft, focused))}>{state === 'full' ? t('practice.dial.remove') : t('practice.dial.add')}</Button>
  </View>;
}

const s = StyleSheet.create({
  header: { width: '100%', maxWidth: readerLayout.maxWidth, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 8 },
  kinds: { width: '100%', maxWidth: readerLayout.maxWidth, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 12, paddingBottom: 6 },
  focus: { width: '100%', maxWidth: readerLayout.maxWidth, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10 },
  panel: { width: '100%', maxWidth: readerLayout.maxWidth, alignSelf: 'center', paddingHorizontal: 16, paddingBottom: 14, gap: 12 },
  input: { height: 46, borderBottomWidth: 1.5, paddingHorizontal: 2, fontSize: 17, fontFamily: 'UiSans', ...rtlInput },
  emblems: { flexDirection: 'row', justifyContent: 'space-between' },
  foot: { width: '100%', maxWidth: readerLayout.maxWidth, alignSelf: 'center', gap: 4, minHeight: 116, justifyContent: 'center' },
  actions: { alignSelf: 'stretch', minHeight: 58, alignItems: 'center', justifyContent: 'center' },
  remove: { position: 'absolute', start: 0, top: 2 },
  share: { position: 'absolute', left: 16, bottom: 10 },
});
