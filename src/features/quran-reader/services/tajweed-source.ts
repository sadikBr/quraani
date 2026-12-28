/** Where the Hafs tajweed colours come from, asked for one surah or one page at a time. */
export type TajweedFormat = 'tajweed' | 'tajweed-uthmani';
/** Quranpedia's printed Hafs edition supplies colors for the Hafs Unicode text (mushaf 2). */
export const SOURCE_EDITION = 1;

async function ask<T>(url: string, timeoutMs: number, read: (response: Response) => Promise<T>, signal?: AbortSignal): Promise<T> {
  const controller = new AbortController(), stop = () => controller.abort();
  const timeout = setTimeout(stop, timeoutMs);
  signal?.addEventListener('abort', stop);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error(`Tajweed request failed (${response.status})`);
    return await read(response);
  } finally { clearTimeout(timeout); signal?.removeEventListener('abort', stop); }
}

export const fetchTajweed = (format: TajweedFormat, surah: number, signal?: AbortSignal) =>
  ask(`https://quranpedia.net/surah/${SOURCE_EDITION}/${surah}/${format}`, 20_000, (response) => response.text(), signal);

export const fetchTajweedFont = (page: number, signal?: AbortSignal) =>
  ask(`https://static-cdn.tarteel.ai/qul/fonts/quran_fonts/v4-tajweed/woff2/p${page}.woff2`, 15_000, async (response) => {
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (String.fromCharCode(...bytes.slice(0, 4)) !== 'wOF2' || bytes.length > 2000000) throw new Error('Invalid tajweed font');
    return bytes;
  }, signal);
