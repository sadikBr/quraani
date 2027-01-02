import { useCallback, useEffect, useState } from 'react';
import { RIWAYAT, type Riwayah } from '@/features/quran-reader/riwayat';
import { resolveReciter } from '@/features/recitation/reciter-source';
import { playSample, stopSample, useSample } from '@/features/recitation/sample';
import { ayahFileName } from '@/features/recitation/sources';

export interface Voice {
  /** The example heard now (or on its way), by name. */
  playing: string | null; loading: boolean;
  /** The one that could not be played. */
  failed: string | null;
  toggle: (name: string, ayahs: readonly (readonly [number, number])[]) => void;
  stop: () => void;
}
/** Ayahs heard to their end, each by a name. In the voice of Al-Husary unless another is asked for (`chosen`): the reciter for whom teaching was the aim, whoever is chosen for listening. */
export function useVoice(riwayah: Riwayah, chosen?: number): Voice {
  const { reciter, loading, failed, clip } = useSample();
  // While the list of reciters loads, before the sound itself is asked for.
  const [asked, setAsked] = useState<string | null>(null);
  const [missing, setMissing] = useState<string | null>(null);
  const playing = asked ?? (reciter !== null ? clip : null);
  const stop = useCallback(() => { setAsked(null); stopSample(); }, []);
  // Leaving the lesson ends what is heard.
  useEffect(() => stopSample, []);
  const toggle = useCallback<Voice['toggle']>((name, ayahs) => {
    setMissing(null);
    if (playing === name) { stop(); return; }
    setAsked(name);
    resolveReciter(RIWAYAT[riwayah].rawiId, chosen).then((voice) => {
      // Each ayah is a file of its own.
      if (voice?.mode !== 'ayah') throw new Error('No reciter');
      return playSample(voice, ayahs.map(([surah, ayah]) => ayahFileName(surah, ayah)), name);
    }).catch(() => setMissing(name)).finally(() => setAsked((now) => now === name ? null : now));
  }, [playing, riwayah, chosen, stop]);
  return { playing, loading: asked !== null || loading, failed: missing ?? (failed !== null ? clip : null), toggle, stop };
}
