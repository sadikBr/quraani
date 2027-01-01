import { useEffect, useMemo, useState } from 'react';
import { FlatList, Linking, Pressable, StyleSheet, View } from 'react-native';
import { ArabicText as Text } from '@/components/arabic-text';
import { GestureDetector } from '@/components/swipe-to-close';
import { Alert, Button } from '@/components/ui';
import { ReaderIcon } from '@/features/quran-reader/components/ui/reader-chrome';
import { SwitchLine } from '@/features/quran-reader/components/reading/settings-ui';
import { LibrarySearch } from '@/features/quran-reader/components/ui/library-chrome';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { normalizeArabicSearch } from '@/features/quran-reader/utils/search';
import type { ReaderPalette } from '@/features/quran-reader/theme';
import { ClaspButton } from '@/components/gilding/boards';
import { WordButton } from '@/components/gilding/lines';
import { BoardName, sheetLine } from '@/components/gilding/sheet';
import { ON_GOLD, Plate } from '@/components/gilding/metal';
import { Picture } from '@/components/gilding/pieces';
import { pictures } from '@/components/gilding/pictures';
import { formatList, t } from '@/i18n';
import { CITIES, COMMUNES, type City } from './cities';
import { askAlways, followAccess, LocateError, locate, type FollowAccess } from './location';
import { athanSoundsSupported, fullAthanSupported } from './notifications';
import { ensureVoice, useVoiceStates } from './athan-voices';
import { cityDetail, cityName, countryName, placeName } from './place';
import { playPreview, stopPreview, usePreview, type PreviewKey } from './preview';
import { usePrayers } from './provider';
import { ADJUSTMENT_LIMIT, MOSQUE_VOICES, MUEZZIN_VOICES, type AlertKind, type PrayerChange, type TakbirId, type VoiceId } from './settings';
import { PrayerSheet, SheetListHeading, SheetOption, sheetStyles, SunMark } from './sheet';
import { alertIcons, effectiveAlert, signedMinutes } from './format';
import { dayOf, dayTimes, METHOD_IDS, PRAYERS, type PrayerId } from './times';

/** Finds the phone's position and makes it the place; `message` explains a failure. */
export function useLocate(onDone?: () => void) {
  const { update } = usePrayers();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const run = async (change?: PrayerChange) => {
    setBusy(true); setMessage('');
    try {
      update({ ...change, location: await locate() });
      if (!change) onDone?.();
    } catch (error) {
      setMessage(error instanceof LocateError && error.issue === 'denied' ? t('prayers.location.denied') : t('prayers.location.failed'));
    } finally {
      setBusy(false);
    }
  };
  return { busy, message, run };
}

/** Whether the place follows the phone, and when it can: asked again on each return to the app, where the user may have just allowed it. */
function useFollowAccess() {
  const { state: { follow }, revision } = usePrayers();
  const [access, setAccess] = useState<FollowAccess>();
  useEffect(() => {
    if (!follow) return;
    let active = true;
    void followAccess().then((value) => { if (active) setAccess(value); });
    return () => { active = false; };
  }, [follow, revision]);
  return follow ? access : undefined;
}
/** The place changes with the phone, or stays. Turning it on finds the phone first; then, if Android still keeps the location to the open app, the way to allow it always. */
function FollowLine({ onFollow, palette: p }: { onFollow: () => void; palette: ReaderPalette }) {
  const { state: { follow }, update } = usePrayers();
  const access = useFollowAccess();
  return <View>
    <SwitchLine title={t('prayers.location.follow.title')} detail={t(`prayers.location.follow.${access ?? 'about'}`)} last palette={p} checked={follow}
      onChange={(on) => { if (on) onFollow(); else update({ follow: false }); }} />
    {(access === 'open' || access === 'none') && <View style={{ alignItems: 'flex-start' }}>
      <WordButton icon={access === 'open' ? 'locate' : 'settings'} palette={p} onPress={() => void (access === 'open' ? askAlways() : Linking.openSettings().catch(() => {}))}>{t(`prayers.location.follow.${access === 'open' ? 'allow' : 'settings'}`)}</WordButton>
    </View>}
  </View>;
}

type CityLine = { key: string; title: string } | { key: string; cities: City[] };
const TOWNS = COMMUNES.filter((city) => city.commune!.town);
/** The cities as lines of two under their headings, Morocco's first. */
const cityLines = (cities: readonly City[]): CityLine[] => ([['morocco', cities.filter((city) => city.country === 'MA' && !city.commune)], ['towns', cities.filter((city) => city.commune)], ['others', cities.filter((city) => city.country !== 'MA')]] as const)
  .flatMap(([key, group]) => group.length ? [{ key, title: t(`prayers.location.${key}`) }, ...Array.from({ length: Math.ceil(group.length / 2) }, (_, i) => ({ key: group[i * 2].id, cities: group.slice(i * 2, i * 2 + 2) }))] : []);

const spaced = (text: string) => text.replace(/-/g, ' ');
const plain = (latin: string) => spaced(latin.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase());
let index: { city: City; name: string; country: string; other: string }[] | undefined;
/** The places whose name has the words typed, those that begin with them first: the cities, and every commune of Morocco. */
function searchCities(words: string, typed: string) {
  // Worked out at the first letter: there are 1500 names.
  index ??= [...CITIES, ...COMMUNES].map((city) => ({ city, name: spaced(normalizeArabicSearch(cityName(city.id))), country: city.commune ? '' : normalizeArabicSearch(countryName(city.id)), other: plain(city.commune?.latin ?? city.id) }));
  const q = spaced(words), latin = plain(typed);
  return index.flatMap(({ city, name, country, other }) => {
    const starts = (!!q && name.startsWith(q)) || other.startsWith(latin);
    const found = starts || (!!q && (name.includes(q) || country.includes(q))) || other.includes(latin);
    return found ? [{ city, starts }] : [];
  }).sort((a, b) => Number(b.starts) - Number(a.starts)).map(({ city }) => city);
}

/**
 * The place: its name on the sheet's leather with the clasp that takes it from the phone's position,
 * then the search and the cities, two to a line, Morocco's first and its other towns after them; the
 * search also finds every smaller commune.
 */
export function LocationSheet({ onClose }: { onClose: () => void }) {
  const { palette: p } = useReadingPreferences();
  const { state, update } = usePrayers();
  const [query, setQuery] = useState('');
  const locating = useLocate(onClose);
  const lines = useMemo(() => {
    const q = normalizeArabicSearch(query.trim()), latin = query.trim();
    if (!q && !latin) return cityLines([...CITIES, ...TOWNS]);
    return cityLines(searchCities(q, latin));
  }, [query]);
  const choose = (city: City) => {
    update({ location: { source: 'city', city: city.id, latitude: city.latitude, longitude: city.longitude, updated: new Date().toISOString() } });
    onClose();
  };
  const place = state.location, selected = place?.source === 'city' ? place.city : undefined, gps = place?.source === 'gps';
  return <PrayerSheet tall title={t('prayers.location.sheetTitle')} onClose={onClose}
    board={<BoardName palette={p} name={place ? placeName(place) : undefined} detail={!place ? t('prayers.location.sheetSubtitle') : gps ? t(state.follow ? 'prayers.location.following' : 'prayers.location.fromPhone') : place.city ? cityDetail(place.city) : undefined} />}
    action={<ClaspButton palette={p} icon="locate" disabled={locating.busy} label={locating.busy ? t('prayers.location.locating') : gps ? t('prayers.location.renew') : t('prayers.location.useMine')} onPress={() => void locating.run()} />}
    header={<>
      {!!locating.message && <Alert variant="destructive" palette={p}>{locating.message}</Alert>}
      <FollowLine palette={p} onFollow={() => void locating.run({ follow: true })} />
      <LibrarySearch palette={p} value={query} onChange={setQuery} label={t('prayers.location.searchLabel')} placeholder={t('prayers.location.searchPlaceholder')} />
    </>}
    body={(swipe) => <GestureDetector gesture={swipe.scrollGesture}><FlatList {...swipe.scrollProps} data={lines} keyExtractor={(line) => line.key} extraData={selected}
      keyboardShouldPersistTaps="handled" initialNumToRender={14} windowSize={7} contentContainerStyle={sheetStyles.list}
      accessibilityRole="radiogroup" accessibilityLabel={t('prayers.location.sheetTitle')}
      ListEmptyComponent={<View style={s.empty}>
        <ReaderIcon name="map-pin" color={p.ornament} size={22} />
        <Text style={{ color: p.mutedForeground, fontSize: 15, lineHeight: 24, textAlign: 'center' }}>{t('prayers.location.empty')}</Text>
      </View>}
      renderItem={({ item }) => 'title' in item ? <SheetListHeading title={item.title} />
        : <View style={[s.cities, { borderColor: sheetLine(p) }]}>
          {item.cities.map((city) => <CityName key={city.id} name={cityName(city.id)} detail={cityDetail(city.id)} chosen={city.id === selected} palette={p} onPress={() => choose(city)} />)}
          {item.cities.length === 1 && <View style={{ flex: 1 }} />}
        </View>} /></GestureDetector>} />;
}

/** A city to choose; the one chosen is in gold, a gilded flower before it. */
function CityName({ name, detail, chosen, onPress, palette: p }: { name: string; detail?: string; chosen: boolean; onPress: () => void; palette: ReaderPalette }) {
  return <Pressable accessibilityRole="radio" accessibilityLabel={detail ? formatList([name, detail]) : name} accessibilityState={{ checked: chosen }} aria-checked={chosen} onPress={onPress}
    style={({ pressed }) => [s.city, { opacity: pressed ? 0.6 : 1 }]}>
    {chosen && <View aria-hidden style={{ width: 20, height: 20 }}><Picture source={pictures.flower} /></View>}
    <View style={{ flex: 1, minWidth: 0 }}>
      <Text numberOfLines={1} style={{ color: chosen ? p.ornament : p.foreground, fontSize: 17, lineHeight: 26, fontWeight: chosen ? '700' : '500' }}>{name}</Text>
      {!!detail && <Text numberOfLines={1} style={{ color: p.mutedForeground, fontSize: 13, lineHeight: 19 }}>{detail}</Text>}
    </View>
  </Pressable>;
}

const ALERT_ORDER: AlertKind[] = ['off', 'notify', 'takbir', 'full'];

/** A prayer's alert: nothing, a notification, the takbir or the whole athan, each with its mark. */
export function AlertSheet({ prayer, onClose }: { prayer: PrayerId; onClose: () => void }) {
  const { state, setAlert, alertIssue } = usePrayers();
  const { palette: p } = useReadingPreferences();
  const [failed, setFailed] = useState(false);
  // No takbir or athan at sunrise (it only ends the time of Fajr), nor on iOS, which cannot play the clips.
  const kinds = prayer === 'sunrise' || !athanSoundsSupported ? ALERT_ORDER.slice(0, 2) : ALERT_ORDER;
  const current = effectiveAlert(state.alerts[prayer]);
  const choose = async (kind: AlertKind) => {
    setFailed(false);
    if (await setAlert(prayer, kind)) onClose(); else setFailed(true);
  };
  return <PrayerSheet title={t('prayers.alerts.sheetTitle', { prayer: t(`prayers.prayerOf.${prayer}`) })} onClose={onClose}>
    {!state.enabled && <Alert palette={p} icon="bell-off">{t('prayers.alerts.offNote')}</Alert>}
    <View accessibilityRole="radiogroup">
      {kinds.map((kind, i) => <SheetOption key={kind} title={t(`prayers.alerts.kinds.${kind}`)} checked={current === kind} first={i === 0}
        detail={kind === 'full' && !fullAthanSupported ? t('prayers.alerts.details.fullFallback') : t(`prayers.alerts.details.${kind}`)} onPress={() => void choose(kind)}
        trailing={<View style={s.kind}><ReaderIcon name={alertIcons[kind]} color={current === kind ? p.ornament : p.mutedForeground} size={19} /></View>} />)}
    </View>
    {failed && <Alert variant="destructive" palette={p}>{alertIssue === 'permission' ? t('prayers.alerts.permissionDenied') : t('prayers.alerts.unavailable')}</Alert>}
  </PrayerSheet>;
}

/** A button to listen to a choice, on a plate of gold while it plays. */
function ListenButton({ name, playing, onPress }: { name: string; playing: boolean; onPress: () => void }) {
  const { palette: p } = useReadingPreferences();
  return <Pressable accessibilityRole="button" accessibilityLabel={playing ? t('prayers.voices.stopLabel', { voice: name }) : t('prayers.voices.playLabel', { voice: name })}
    onPress={onPress} hitSlop={4} style={({ pressed }) => [s.play, { opacity: pressed ? 0.6 : 1 }]}>
    {playing && <Plate radius={20} line={false} />}
    <ReaderIcon name={playing ? 'stop' : 'play'} color={playing ? ON_GOLD : p.ornament} size={playing ? 17 : 22} />
  </Pressable>;
}

/** A group of sounds on one card, under its heading (none for a group that stands first alone). */
interface SoundGroup<Id extends string> { title?: string; ids: readonly Id[] }

/**
 * The sounds to choose from, in groups (the athans of the three mosques, then the muezzins'),
 * each a radio with a button to listen to it.
 */
function SoundChoices<Id extends VoiceId | TakbirId>({ groups, chosen, name, detail, previewKey, onChoose }: {
  groups: readonly SoundGroup<Id>[]; chosen: Id; name: (id: Id) => string; detail: (id: Id) => string;
  previewKey: (id: Id) => PreviewKey; onChoose: (id: Id) => void;
}) {
  const preview = usePreview();
  return <View accessibilityRole="radiogroup">
    {groups.map((group, g) => <View key={group.ids[0]} style={{ marginTop: g > 0 && !group.title ? 16 : 0 }}>
      {!!group.title && <SheetListHeading title={group.title} />}
      {group.ids.map((id, i) => {
        const title = name(id), key = previewKey(id), playing = preview.playing === key;
        return <SheetOption key={id} title={title} detail={detail(id)} checked={chosen === id} first={i === 0}
          onPress={() => onChoose(id)}
          trailing={<ListenButton name={title} playing={playing} onPress={() => { if (playing) stopPreview(); else void playPreview(key); }} />} />;
      })}
    </View>)}
  </View>;
}

const voiceGroups = (): SoundGroup<VoiceId>[] => [
  { title: t('prayers.voices.groups.mosques'), ids: MOSQUE_VOICES },
  { title: t('prayers.voices.groups.muezzins'), ids: MUEZZIN_VOICES },
];

export function VoiceSheet({ onClose }: { onClose: () => void }) {
  const { palette: p } = useReadingPreferences();
  const { state, update } = usePrayers();
  const preview = usePreview();
  const close = () => { stopPreview(); onClose(); };
  // A recording that does not come with the app is fetched when it is chosen (and again on a later choice, if that failed).
  const voiceStateOf = useVoiceStates();
  const fetching = voiceStateOf(state.voice);
  return <PrayerSheet title={t('prayers.voices.title')} subtitle={t('prayers.voices.subtitle')} onClose={close}>
    <SoundChoices<VoiceId> groups={voiceGroups()} chosen={state.voice} onChoose={(voice) => { update({ voice }); void ensureVoice(voice); }} previewKey={(voice) => `athan:${voice}`}
      name={(voice) => t(`prayers.voices.${voice}.name`)}
      detail={(voice) => { const has = voiceStateOf(voice); return has === 'ready' ? t(`prayers.voices.${voice}.source`) : `${t(`prayers.voices.${voice}.source`)} · ${t(`prayers.voices.download.${has}`)}`; }} />
    {fetching === 'downloading' && <Alert palette={p} icon="download">{t('prayers.voices.download.note')}</Alert>}
    {fetching === 'failed' && <Alert variant="destructive" palette={p}
      action={<Button size="sm" variant="outline" palette={p} icon="restore" onPress={() => { void ensureVoice(state.voice); }}>{t('common.retry')}</Button>}>{t('prayers.voices.download.failedNote')}</Alert>}
    {preview.error && <Alert variant="destructive" palette={p}>{t('prayers.voices.playFailed')}</Alert>}
  </PrayerSheet>;
}

export function TakbirSheet({ onClose }: { onClose: () => void }) {
  const { palette: p } = useReadingPreferences();
  const { state, update } = usePrayers();
  const preview = usePreview();
  const close = () => { stopPreview(); onClose(); };
  const groups: SoundGroup<TakbirId>[] = [{ ids: ['single'] }, ...voiceGroups()];
  return <PrayerSheet title={t('prayers.takbirs.title')} subtitle={t('prayers.takbirs.subtitle')} onClose={close}>
    <SoundChoices<TakbirId> groups={groups} chosen={state.takbir} onChoose={(takbir) => update({ takbir })} previewKey={(takbir) => `takbir:${takbir}`}
      name={(takbir) => t(`prayers.takbirs.${takbir}.name`)} detail={(takbir) => t(`prayers.takbirs.${takbir}.source`)} />
    {preview.error && <Alert variant="destructive" palette={p}>{t('prayers.voices.playFailed')}</Alert>}
  </PrayerSheet>;
}

export function MethodSheet({ onClose }: { onClose: () => void }) {
  const { state, update } = usePrayers();
  return <PrayerSheet tall title={t('prayers.calculation.methodsTitle')} onClose={onClose}>
    <View accessibilityRole="radiogroup">
      {METHOD_IDS.map((method, i) => <SheetOption key={method} title={t(`prayers.methods.${method}.name`)} detail={t(`prayers.methods.${method}.detail`)}
        checked={state.method === method} first={i === 0} onPress={() => { update({ method }); onClose(); }} />)}
    </View>
  </PrayerSheet>;
}

/** Each time a few minutes earlier or later, to match one's mosque: the prayers as rows with a stepper. */
export function AdjustmentsSheet({ onClose }: { onClose: () => void }) {
  const { palette: p } = useReadingPreferences();
  const { state, update } = usePrayers();
  const set = (prayer: PrayerId, minutes: number) => update({ adjustments: { ...state.adjustments, [prayer]: Math.max(-ADJUSTMENT_LIMIT, Math.min(ADJUSTMENT_LIMIT, minutes)) } });
  const changed = PRAYERS.some((prayer) => state.adjustments[prayer]);
  // The sun's place at each time, at the chosen place (or Mecca's, before one is chosen).
  const times = dayTimes(state.location ?? MECCA, dayOf(new Date()), state);
  return <PrayerSheet title={t('prayers.calculation.adjustmentsTitle')} subtitle={t('prayers.calculation.adjustmentsSubtitle')} onClose={onClose}>
    <View>
      {PRAYERS.map((prayer) => {
        const value = state.adjustments[prayer], name = t(`prayers.names.${prayer}`);
        return <View key={prayer} style={s.stepper}>
          <SunMark times={times} prayer={prayer} palette={p} tone={value ? p.ornament : p.mutedForeground} />
          <Text style={{ flex: 1, color: p.foreground, fontSize: 16, fontWeight: '600' }}>{name}</Text>
          <Button size="sm" variant="outline" palette={p} icon="minus" label={t('prayers.calculation.earlier', { prayer: name })} disabled={value <= -ADJUSTMENT_LIMIT} onPress={() => set(prayer, value - 1)} />
          <Text style={{ width: 58, color: value ? p.primary : p.mutedForeground, fontSize: 15, fontWeight: value ? '700' : '500', textAlign: 'center' }}>
            {t('prayers.calculation.minutes', { minutes: signedMinutes(value) })}
          </Text>
          <Button size="sm" variant="outline" palette={p} icon="plus" label={t('prayers.calculation.later', { prayer: name })} disabled={value >= ADJUSTMENT_LIMIT} onPress={() => set(prayer, value + 1)} />
        </View>;
      })}
    </View>
    {changed && <Button variant="ghost" palette={p} icon="restore" onPress={() => update({ adjustments: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } })}>{t('prayers.calculation.reset')}</Button>}
  </PrayerSheet>;
}

/** Where the sun's marks are drawn for before a place is chosen. */
export const MECCA = { latitude: 21.4225, longitude: 39.8262 };

const s = StyleSheet.create({
  play: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  kind: { width: 36, alignItems: 'center' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, minHeight: 58 },
  cities: { flexDirection: 'row', gap: 16, borderBottomWidth: 1 },
  city: { flex: 1, minWidth: 0, minHeight: 52, paddingVertical: 6, flexDirection: 'row', alignItems: 'center', gap: 8 },
  empty: { alignItems: 'center', gap: 10, paddingVertical: 32, paddingHorizontal: 24 },
});
