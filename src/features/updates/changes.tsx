import { useRef, useState, type ReactNode, type RefObject } from 'react';
import { AccessibilityInfo, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Modal } from '@/components/app-modal';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArabicText as Text } from '@/components/arabic-text';
import { Rule } from '@/components/craft/marks';
import { IconSeal, sheetLine } from '@/components/gilding/sheet';
import { Button } from '@/components/ui';
import { readerElevation, readerLayout, readerShape, withAlpha } from '@/features/quran-reader/design';
import { ReaderIcon, type ReaderIconName } from '@/features/quran-reader/components/ui/reader-icon';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { shortDate } from '@/features/plans/presentation';
import { formatList, t } from '@/i18n';
import type { ChangeKind, VersionChanges } from './manifest';
import { useUpdates } from './provider';

const icons: Record<ChangeKind, ReaderIconName> = { new: 'sparkle', better: 'sync', fixed: 'done' };
/** A version's number with its digits kept in order inside Arabic text. */
export const versionText = (version: string) => `\u2066${version}\u2069`;

/** What changed, version by version: each change with its mark, what it is, and what it gives. */
export function ChangeList({ versions, headed, palette: p }: { versions: readonly VersionChanges[]; /** Each version under its number and date. */ headed: boolean; palette: ReaderPalette }) {
  return <View style={{ gap: 24 }}>
    {versions.map((v) => <View key={v.version} style={{ gap: 16 }}>
      {headed && <View style={s.head}>
        <Text accessibilityRole="header" style={{ color: p.foreground, fontSize: 18, lineHeight: 30, fontFamily: 'ReaderNaskhBold' }}>{t('updates.version', { version: versionText(v.version) })}</Text>
        <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 21 }}>{shortDate(v.date)}</Text>
      </View>}
      {v.changes.map((change) => <View key={change.title} accessible accessibilityLabel={formatList([t(`updates.kinds.${change.kind}`), change.title, ...(change.detail ? [change.detail] : [])])} style={s.change}>
        <IconSeal icon={icons[change.kind]} size={40} palette={p} />
        <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
          <View style={s.title}>
            <Text style={{ flexShrink: 1, color: p.foreground, fontSize: 18, lineHeight: 29, fontFamily: 'ReaderNaskhBold' }}>{change.title}</Text>
            <Text style={{ color: p.ornament, fontSize: 14, lineHeight: 21, fontWeight: '600' }}>{t(`updates.kinds.${change.kind}`)}</Text>
          </View>
          {!!change.detail && <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 23 }}>{change.detail}</Text>}
        </View>
      </View>)}
    </View>)}
  </View>;
}

/** Every version, the latest open and the others a tap away. */
export function ChangeHistory({ versions, palette: p }: { versions: readonly VersionChanges[]; palette: ReaderPalette }) {
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set(versions.slice(0, 1).map((v) => v.version)));
  return <View>
    {versions.map((v, i) => {
      const shown = open.has(v.version);
      return <View key={v.version} style={{ borderColor: sheetLine(p), borderBottomWidth: i === versions.length - 1 ? 0 : 1 }}>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: shown }} aria-expanded={shown} accessibilityLabel={formatList([t('updates.version', { version: versionText(v.version) }), shortDate(v.date)])}
          onPress={() => setOpen((old) => { const next = new Set(old); if (!next.delete(v.version)) next.add(v.version); return next; })}
          style={({ pressed }) => [s.version, { opacity: pressed ? 0.6 : 1 }]}>
          <Text style={{ flex: 1, color: p.foreground, fontSize: 19, lineHeight: 31, fontFamily: 'ReaderNaskhBold' }}>{t('updates.version', { version: versionText(v.version) })}</Text>
          <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 21 }}>{shortDate(v.date)}</Text>
          <View style={{ transform: [{ rotate: shown ? '90deg' : '-90deg' }] }}><ReaderIcon name="chevron" color={p.mutedForeground} size={16} /></View>
        </Pressable>
        {shown && <View style={{ paddingBottom: 18, paddingTop: 4 }}><ChangeList versions={[v]} headed={false} palette={p} /></View>}
      </View>;
    })}
  </View>;
}

/** A notice over the page, with the way on at its foot; `onClose` is also what the phone's back button does. */
export function NoticeDialog({ title, subtitle, palette: p, onClose, foot, focus, children }: { title: string; subtitle: string; palette: ReaderPalette; onClose: () => void; foot: ReactNode; /** What a screen reader starts from. */ focus: RefObject<View | null>; children: ReactNode }) {
  return <Modal visible transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}
    onShow={() => { if (Platform.OS === 'web') focus.current?.focus(); else if (focus.current) AccessibilityInfo.sendAccessibilityEvent(focus.current, 'focus'); }}>
    <SafeAreaView style={[s.backdrop, { backgroundColor: p.overlay }]}>
      <View accessibilityViewIsModal onAccessibilityEscape={onClose} style={[s.dialog, { backgroundColor: p.background, borderColor: withAlpha(p.ornament, 0.4) }, readerElevation(4, p)]} {...(Platform.OS === 'web' ? { dir: 'rtl' } : {})}>
        <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ padding: 22, gap: 6 }}>
          <Text accessibilityRole="header" style={{ color: p.foreground, fontSize: 25, lineHeight: 40, fontFamily: 'ReaderNaskhBold', textAlign: 'center' }}>{title}</Text>
          <Text style={{ color: p.mutedForeground, fontSize: 14, lineHeight: 22, textAlign: 'center' }}>{subtitle}</Text>
          <Rule palette={p} style={{ marginVertical: 12, marginHorizontal: 40 }} />
          {children}
        </ScrollView>
        <View style={s.foot}>{foot}</View>
      </View>
    </SafeAreaView>
  </Modal>;
}

/** Once, the first time a new version opens: what it brought. */
export function WhatsNew() {
  const { palette: p } = useReadingPreferences();
  const { news, version, dismissNews } = useUpdates();
  const close = useRef<View>(null);
  if (!news.length) return null;
  return <NoticeDialog title={t('updates.whatsNew.title')} subtitle={t('updates.whatsNew.subtitle', { version: versionText(version) })} palette={p} onClose={dismissNews} focus={close}
    foot={<Button ref={close} size="lg" palette={p} onPress={dismissNews} block>{t('updates.whatsNew.close')}</Button>}>
    <ChangeList versions={news} headed={news.length > 1} palette={p} />
  </NoticeDialog>;
}

const s = StyleSheet.create({
  version: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 58 },
  head: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 },
  change: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  title: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  dialog: { width: '100%', maxWidth: Math.min(440, readerLayout.maxWidth), maxHeight: '90%', borderRadius: readerShape.sheet, borderWidth: 1, overflow: 'hidden' },
  foot: { padding: 16, gap: 8 },
});
