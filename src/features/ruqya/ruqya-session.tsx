import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { useKeepAwakeWhileShown } from '@/hooks/use-keep-awake-while-shown';
import { DhikrSession } from '@/features/adhkar/adhkar-session-screen';
import { dismissClipError, stopClip, toggleClip, useClip } from '@/features/adhkar/audio';
import type { Dhikr } from '@/features/adhkar/content';
import { resolveReading } from '@/features/adhkar/quran';
import { useReaderContent } from '@/features/quran-reader/hooks/use-reader-content';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { useVoice } from '@/features/tajweed/voice';
import { t } from '@/i18n';
import { isWho, ruqya, type Who } from './ruqya';

/** A ruqya being said: counted from the beginning each time it is opened, its ayahs in the riwayah read and the voice chosen for it. */
export function RuqyaSession() {
  useKeepAwakeWhileShown('ruqya');
  const { who } = useLocalSearchParams<{ who?: string }>();
  useEffect(() => { if (!isWho(who)) router.replace('/ruqya'); }, [who]);
  return isWho(who) ? <Session key={who} who={who} /> : null;
}

function Session({ who }: { who: Who }) {
  const { preferences: { riwayah, reciters } } = useReadingPreferences();
  const quran = useReaderContent().content?.data.quran;
  const [counts, setCounts] = useState<Record<string, number>>({});
  const clip = useClip(), voice = useVoice(riwayah, reciters[riwayah]);
  const items = ruqya[who], recorded = items.find((d) => d.audio !== undefined && d.audio === clip.id);
  const toggle = (dhikr: Dhikr) => {
    if (!dhikr.reading) { voice.stop(); toggleClip(dhikr.audio!); return; }
    const passages = quran && resolveReading(quran, dhikr.reading);
    if (passages) voice.toggle(dhikr.key, passages.flatMap(({ surah, ayahs }) => ayahs.map((a) => [surah.number, a.ayahNumber] as const)));
  };
  return <DhikrSession title={t(`ruqya.session.${who}`)} items={items} counts={counts} onStep={(key, by) => setCounts((now) => ({ ...now, [key]: Math.max(0, (now[key] ?? 0) + by) }))} onReset={() => setCounts({})}
    sound={{ playing: recorded?.key ?? voice.playing, loading: recorded ? clip.loading : voice.loading, failed: clip.error || voice.failed !== null, toggle, stop: () => { stopClip(); voice.stop(); }, dismiss: () => { dismissClipError(); voice.stop(); } }}
    words={{ back: t('ruqya.back'), done: t('ruqya.done'), finished: t('ruqya.finished') }} home="/ruqya" />;
}
